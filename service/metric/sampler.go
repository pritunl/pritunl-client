package metric

import (
	"runtime/debug"
	"strings"
	"sync"
	"time"

	"github.com/pritunl/pritunl-client/service/utils"
	"github.com/sirupsen/logrus"
)

const (
	sampleInterval = 1 * time.Minute
	sampleRefresh  = 5 * time.Second
	sampleFailures = 3
)

var GlobalSampler = &Sampler{
	counters: map[string]*counter{},
}

type counter struct {
	iface     iface
	recv      uint64
	sent      uint64
	timestamp time.Time
	checked   time.Time
	active    bool
	failures  int
	err       error
}

func (c *counter) sample(prflId string) (ok bool) {
	defer func() {
		panc := recover()
		if panc != nil {
			logrus.WithFields(logrus.Fields{
				"profile_id": prflId,
				"iface":      c.iface.name,
				"trace":      string(debug.Stack()),
				"panic":      panc,
			}).Error("metric: Sample panic")
			c.failures = sampleFailures
			ok = false
		}
	}()

	now := time.Now().Round(0)
	c.checked = now

	recv, sent, err := c.iface.read()
	if err != nil {
		c.err = err
		return
	}

	if c.active && recv >= c.recv && sent >= c.sent &&
		(recv != c.recv || sent != c.sent) {

		timestamp := now
		elapsed := now.Sub(c.timestamp)
		if elapsed > 0 && elapsed <= 3*sampleInterval {
			timestamp = c.timestamp.Add(elapsed / 2)
		}

		add(prflId, timestamp.Unix()/60, sent-c.sent, recv-c.recv)
	}

	c.recv = recv
	c.sent = sent
	c.timestamp = now
	c.active = true
	ok = true

	return
}

type Sampler struct {
	lock     sync.Mutex
	sampling bool
	counters map[string]*counter
}

func (s *Sampler) sample(prflId string) {
	s.lock.Lock()
	defer s.lock.Unlock()

	cntr := s.counters[prflId]
	if cntr == nil || utils.SinceAbs(cntr.checked) < sampleRefresh {
		return
	}

	if cntr.sample(prflId) {
		cntr.failures = 0
	}
}

func (s *Sampler) sampleAll() (active bool) {
	s.lock.Lock()
	defer s.lock.Unlock()

	for prflId, cntr := range s.counters {
		if cntr.sample(prflId) {
			cntr.failures = 0
		} else {
			cntr.failures += 1
		}

		if cntr.failures >= sampleFailures {
			delete(s.counters, prflId)

			logrus.WithFields(logrus.Fields{
				"profile_id": prflId,
				"iface":      cntr.iface.name,
				"error":      cntr.err,
			}).Warn("metric: Failed to read interface, stopping sampler")
		}
	}

	active = len(s.counters) > 0
	s.sampling = active

	return
}

func (s *Sampler) sampleLoop() {
	defer func() {
		panc := recover()
		if panc != nil {
			logrus.WithFields(logrus.Fields{
				"trace": string(debug.Stack()),
				"panic": panc,
			}).Error("metric: Sample loop panic")

			s.lock.Lock()
			s.sampling = false
			s.lock.Unlock()
		}
	}()

	for {
		now := time.Now()
		time.Sleep(now.Truncate(sampleInterval).Add(sampleInterval).Sub(now))

		active := s.sampleAll()
		saveExpired(!active)

		if !active {
			return
		}
	}
}

func (s *Sampler) Track(prflId, ifaceName string) (active bool) {
	if prflId == "" || ifaceName == "" || ifaceName == "." ||
		ifaceName == ".." || len(ifaceName) > 255 ||
		strings.ContainsAny(ifaceName, "/\\\x00") {

		return
	}

	s.lock.Lock()
	defer s.lock.Unlock()

	cntr := s.counters[prflId]
	if cntr == nil || cntr.iface.name != ifaceName {
		cntr = &counter{
			iface: iface{
				name: ifaceName,
			},
		}
		s.counters[prflId] = cntr

		logrus.WithFields(logrus.Fields{
			"profile_id": prflId,
			"iface":      ifaceName,
		}).Info("metric: Tracking interface")
	}
	cntr.failures = 0
	active = cntr.sample(prflId)

	if !s.sampling {
		s.sampling = true
		go s.sampleLoop()
	}

	return
}

func (s *Sampler) Untrack(prflId string) {
	s.lock.Lock()
	defer s.lock.Unlock()

	cntr := s.counters[prflId]
	if cntr == nil {
		return
	}

	cntr.sample(prflId)
	delete(s.counters, prflId)
}
