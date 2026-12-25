package metric

import (
	"net"
	"syscall"
	"unsafe"

	"github.com/dropbox/godropbox/errors"
	"github.com/pritunl/pritunl-client/service/errortypes"
	"golang.org/x/sys/windows"
)

var (
	iphlpapi        = windows.NewLazySystemDLL("iphlpapi.dll")
	procGetIfEntry2 = iphlpapi.NewProc("GetIfEntry2")
)

func getIfEntry(index int) (row *windows.MibIfRow2, err error) {
	err = procGetIfEntry2.Find()
	if err != nil {
		err = &errortypes.ReadError{
			errors.Wrap(err, "metric: Failed to find interface entry proc"),
		}
		return
	}

	row = &windows.MibIfRow2{
		InterfaceIndex: uint32(index),
	}

	ret, _, _ := procGetIfEntry2.Call(uintptr(unsafe.Pointer(row)))
	if uint32(ret) != 0 {
		row = nil
		err = &errortypes.ReadError{
			errors.Wrap(syscall.Errno(uint32(ret)),
				"metric: Failed to get interface entry"),
		}
		return
	}

	return
}

type iface struct {
	name  string
	index int
}

func (i *iface) read() (recv, sent uint64, err error) {
	var row *windows.MibIfRow2

	if i.index != 0 {
		row, err = getIfEntry(i.index)
		if err != nil || windows.UTF16ToString(row.Alias[:]) != i.name {
			i.index = 0
		}
	}

	if i.index == 0 {
		netIface, e := net.InterfaceByName(i.name)
		if e != nil {
			err = &errortypes.ReadError{
				errors.Wrap(e, "metric: Failed to find interface"),
			}
			return
		}

		row, err = getIfEntry(netIface.Index)
		if err != nil {
			return
		}
		i.index = netIface.Index
	}

	recv = row.InOctets
	sent = row.OutOctets

	return
}
