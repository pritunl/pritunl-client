package metric

import (
	"encoding/json"
	"os"
	"path/filepath"
	"sort"
	"sync"
	"time"

	"github.com/dropbox/godropbox/errors"
	"github.com/pritunl/pritunl-client/service/config"
	"github.com/pritunl/pritunl-client/service/errortypes"
	"github.com/pritunl/pritunl-client/service/utils"
	"github.com/sirupsen/logrus"
)

const (
	PeriodLimit      = 4320
	retentionHours   = 74
	saveInterval     = 30 * time.Minute
	saveIdleInterval = 5 * time.Minute
	storeVersion     = 1
	storeLimit       = 8388608
	seriesLimit      = 128
)

var (
	store         = map[string]*series{}
	storeLock     = sync.Mutex{}
	storeModified = time.Time{}
	storeSaved    = time.Time{}
	saveLock      = sync.Mutex{}
)

type bucket struct {
	sent uint64
	recv uint64
}

type chunk struct {
	hour    int64
	buckets [60]bucket
}

type series struct {
	chunks [retentionHours]*chunk
}

type seriesData struct {
	Time []int64  `json:"time"`
	Sent []uint64 `json:"sent"`
	Recv []uint64 `json:"recv"`
}

type storeData struct {
	Version  int                    `json:"version"`
	Profiles map[string]*seriesData `json:"profiles"`
}

func (s *series) add(minute int64, sent, recv uint64) {
	if minute < 0 {
		return
	}

	hour := minute / 60
	index := hour % retentionHours

	chnk := s.chunks[index]
	if chnk == nil || chnk.hour != hour {
		chnk = &chunk{
			hour: hour,
		}
		s.chunks[index] = chnk
	}

	bckt := &chnk.buckets[minute%60]
	bckt.sent += sent
	bckt.recv += recv
}

func (s *series) sum(start, end int64) (sent, recv uint64) {
	for minute := max(start, 0); minute < end; minute++ {
		hour := minute / 60

		chnk := s.chunks[hour%retentionHours]
		if chnk == nil || chnk.hour != hour {
			minute = hour*60 + 59
			continue
		}

		bckt := chnk.buckets[minute%60]
		sent += bckt.sent
		recv += bckt.recv
	}

	return
}

func (s *series) prune(hour int64) (empty bool) {
	empty = true

	for i, chnk := range s.chunks {
		if chnk == nil {
			continue
		}

		if chnk.hour <= hour-retentionHours {
			s.chunks[i] = nil
			continue
		}

		empty = false
	}

	return
}

func (s *series) export() (data *seriesData) {
	data = &seriesData{
		Time: []int64{},
		Sent: []uint64{},
		Recv: []uint64{},
	}

	chunks := []*chunk{}
	for _, chnk := range s.chunks {
		if chnk != nil {
			chunks = append(chunks, chnk)
		}
	}

	sort.Slice(chunks, func(i, j int) bool {
		return chunks[i].hour < chunks[j].hour
	})

	for _, chnk := range chunks {
		for i, bckt := range chnk.buckets {
			if bckt.sent == 0 && bckt.recv == 0 {
				continue
			}

			data.Time = append(data.Time, chnk.hour*60+int64(i))
			data.Sent = append(data.Sent, bckt.sent)
			data.Recv = append(data.Recv, bckt.recv)
		}
	}

	return
}

func add(prflId string, minute int64, sent, recv uint64) {
	storeLock.Lock()
	defer storeLock.Unlock()

	srs := store[prflId]
	if srs == nil {
		srs = &series{}
		store[prflId] = srs
	}
	srs.add(minute, sent, recv)

	if storeModified.IsZero() {
		storeModified = time.Now()
	}
}

func getPath() string {
	return filepath.Join(filepath.Dir(config.GetPath()),
		"pritunl-client-metrics.json")
}

func Init() (err error) {
	file, err := os.Open(getPath())
	if err != nil {
		if os.IsNotExist(err) {
			err = nil
			return
		}

		err = &errortypes.ReadError{
			errors.Wrap(err, "metric: Failed to open metrics file"),
		}
		return
	}
	defer file.Close()

	fileData, err := utils.ReadLimit(file, storeLimit)
	if err != nil {
		return
	}

	data := &storeData{}
	err = json.Unmarshal(fileData, data)
	if err != nil {
		err = &errortypes.ParseError{
			errors.Wrap(err, "metric: Failed to parse metrics file"),
		}
		return
	}

	if data.Version != storeVersion {
		return
	}

	hour := time.Now().Unix() / 3600

	storeLock.Lock()
	defer storeLock.Unlock()

	for prflId, srsData := range data.Profiles {
		if len(store) >= seriesLimit {
			break
		}

		if prflId == "" || prflId != utils.FilterId(prflId) ||
			srsData == nil ||
			len(srsData.Time) > retentionHours*60 ||
			len(srsData.Time) != len(srsData.Sent) ||
			len(srsData.Time) != len(srsData.Recv) {

			continue
		}

		srs := &series{}
		for i, minute := range srsData.Time {
			srs.add(minute, srsData.Sent[i], srsData.Recv[i])
		}

		if !srs.prune(hour) {
			store[prflId] = srs
		}
	}

	return
}

func Save() (err error) {
	saveLock.Lock()
	defer saveLock.Unlock()

	storeLock.Lock()
	if storeModified.IsZero() {
		storeLock.Unlock()
		return
	}
	storeModified = time.Time{}
	storeSaved = time.Now()

	hour := time.Now().Unix() / 3600
	data := &storeData{
		Version:  storeVersion,
		Profiles: map[string]*seriesData{},
	}
	for prflId, srs := range store {
		if srs.prune(hour) {
			delete(store, prflId)
			continue
		}
		data.Profiles[prflId] = srs.export()
	}
	storeLock.Unlock()

	defer func() {
		if err != nil {
			storeLock.Lock()
			if storeModified.IsZero() {
				storeModified = time.Now()
			}
			storeLock.Unlock()
		}
	}()

	fileData, err := json.Marshal(data)
	if err != nil {
		err = &errortypes.WriteError{
			errors.Wrap(err, "metric: Failed to marshal metrics"),
		}
		return
	}

	pth := getPath()

	err = utils.ExistsMkdir(filepath.Dir(pth), 0755)
	if err != nil {
		return
	}

	err = utils.CreateWriteAtomic(pth, string(fileData), 0600)
	if err != nil {
		return
	}

	return
}

func saveExpired(idle bool) {
	storeLock.Lock()
	modified := storeModified
	saved := storeSaved
	storeLock.Unlock()

	if modified.IsZero() {
		return
	}

	if idle {
		if utils.SinceAbs(saved) < saveIdleInterval {
			return
		}
	} else if utils.SinceAbs(modified) < saveInterval {
		return
	}

	err := Save()
	if err != nil {
		logrus.WithFields(logrus.Fields{
			"error": err,
		}).Error("metric: Failed to save metrics")
	}
}
