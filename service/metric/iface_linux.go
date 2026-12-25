package metric

import (
	"os"
	"path/filepath"
	"strconv"
	"strings"

	"github.com/dropbox/godropbox/errors"
	"github.com/pritunl/pritunl-client/service/errortypes"
)

type iface struct {
	name string
}

func (i *iface) readStat(name string) (val uint64, err error) {
	data, err := os.ReadFile(filepath.Join(
		"/sys/class/net", i.name, "statistics", name))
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

func (i *iface) read() (recv, sent uint64, err error) {
	recv, err = i.readStat("rx_bytes")
	if err != nil {
		return
	}

	sent, err = i.readStat("tx_bytes")
	if err != nil {
		return
	}

	return
}
