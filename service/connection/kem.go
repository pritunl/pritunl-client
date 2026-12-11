package connection

import (
	"crypto/hkdf"
	"crypto/mlkem"
	"crypto/sha512"
	"encoding/base64"

	"github.com/dropbox/godropbox/errors"
	"github.com/pritunl/pritunl-client/service/errortypes"
	"golang.org/x/crypto/nacl/box"
)

const (
	kemBoxInfo = "pritunl-kem-box-v1"
)

func (c *Cipher) initKem(serverKemPubKey string) (err error) {
	kemPubKey, err := base64.StdEncoding.DecodeString(serverKemPubKey)
	if err != nil {
		err = &errortypes.ParseError{
			errors.Wrap(err, "profile: Failed to decode server kem key"),
		}
		return
	}

	encapKey, err := mlkem.NewEncapsulationKey1024(kemPubKey)
	if err != nil {
		err = &errortypes.ParseError{
			errors.Wrap(err, "profile: Failed to parse server kem key"),
		}
		return
	}

	kemSharedKey, kemCiphertext := encapKey.Encapsulate()

	var boxSharedKey [32]byte
	box.Precompute(&boxSharedKey, c.serverPubKey, c.senderPrivKey)

	secret := make([]byte, 0, len(kemSharedKey)+len(boxSharedKey))
	secret = append(secret, kemSharedKey...)
	secret = append(secret, boxSharedKey[:]...)

	info := kemBoxInfo + string(kemCiphertext) +
		string(c.senderPubKey[:]) + string(c.serverPubKey[:])

	keys, err := hkdf.Key(sha512.New, secret, nil, info, 64)
	if err != nil {
		err = &errortypes.ParseError{
			errors.Wrap(err, "profile: Failed to derive kem box keys"),
		}
		return
	}

	c.kemCiphertext = kemCiphertext
	c.kemReqKey = (*[32]byte)(keys[:32])
	c.kemRespKey = (*[32]byte)(keys[32:])

	return
}
