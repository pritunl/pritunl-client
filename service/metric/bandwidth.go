package metric

import (
	"time"
)

func GetBandwidthChart(prflId string, start, end time.Time,
	interval time.Duration) (chartData ChartData, err error) {

	chart := NewChart(start, end, interval)

	GlobalSampler.sample(prflId)

	if interval == time.Minute {
		end = end.Add(-time.Minute)
	}
	intvMin := max(int64(interval/time.Minute), 1)

	storeLock.Lock()
	defer storeLock.Unlock()

	srs := store[prflId]
	for ts := start; !ts.After(end); ts = ts.Add(interval) {
		sent := uint64(0)
		recv := uint64(0)
		if srs != nil {
			minute := ts.Unix() / 60
			sent, recv = srs.sum(minute, minute+intvMin)
		}

		timestamp := ts.UnixMilli()

		chart.Add("bs", timestamp, sent)
		chart.Add("br", timestamp, recv)
	}

	chartData = chart.Export()

	return
}
