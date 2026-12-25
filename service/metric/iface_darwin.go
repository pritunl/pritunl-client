package metric

import (
	"net"
	"syscall"
	"unsafe"

	"github.com/dropbox/godropbox/errors"
	"github.com/pritunl/pritunl-client/service/errortypes"
	"golang.org/x/sys/unix"
)

type iface struct {
	name string
}

func (i *iface) read() (recv, sent uint64, err error) {
	netIface, err := net.InterfaceByName(i.name)
	if err != nil {
		err = &errortypes.ReadError{
			errors.Wrap(err, "metric: Failed to find interface"),
		}
		return
	}

	data, err := syscall.RouteRIB(syscall.NET_RT_IFLIST2, netIface.Index)
	if err != nil {
		err = &errortypes.ReadError{
			errors.Wrap(err, "metric: Failed to read interface statistics"),
		}
		return
	}

	if len(data) < unix.SizeofIfMsghdr2 {
		err = &errortypes.ParseError{
			errors.New("metric: Invalid interface statistics length"),
		}
		return
	}

	msg := (*unix.IfMsghdr2)(unsafe.Pointer(&data[0]))
	if msg.Type != unix.RTM_IFINFO2 || int(msg.Index) != netIface.Index {
		err = &errortypes.ParseError{
			errors.New("metric: Invalid interface statistics message"),
		}
		return
	}

	recv = msg.Data.Ibytes
	sent = msg.Data.Obytes

	return
}
