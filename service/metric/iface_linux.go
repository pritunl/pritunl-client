package metric

import (
	"os"
	"path/filepath"
	"strconv"
	"strings"

	"github.com/dropbox/godropbox/errors"
	"github.com/pritunl/pritunl-client/service/errortypes"
)

func readStat(iface, name string) (val uint64, err error) {
	data, err := os.ReadFile(filepath.Join(
		"/sys/class/net", iface, "statistics", name))
	if err != nil {
		err = &errortypes.ReadError{
			errors.Wrap(err, "metric: Failed to read interface statistics"),
		}
		return
	}

	val, err = strconv.ParseUint(strings.TrimSpace(string(data)), 10, 64)
	if err != nil {
		err = &errortypes.ParseError{
			errors.Wrap(err, "metric: Failed to parse interface statistics"),
		}
		return
	}

	return
}

func (t *tracker) read() (recv, sent uint64, err error) {
	recv, err = readStat(t.iface, "rx_bytes")
	if err != nil {
		return
	}

	sent, err = readStat(t.iface, "tx_bytes")
	if err != nil {
		return
	}

	return
}
