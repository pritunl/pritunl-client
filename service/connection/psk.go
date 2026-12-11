package connection

import (
	"crypto/hkdf"
	"crypto/sha512"
	"encoding/base64"

	"github.com/dropbox/godropbox/errors"
	"github.com/pritunl/pritunl-client/service/errortypes"
	"github.com/pritunl/pritunl-client/service/utils"
)

const (
	wgKeyLen  = 32
	wgPskInfo = "pritunl-wg-psk-v1"
)

func generateWgPskNonce() (nonce string, err error) {
	nonceByt, err := utils.RandBytes(wgKeyLen)
	if err != nil {
		return
	}

	nonce = base64.StdEncoding.EncodeToString(nonceByt)

	return
}

func deriveWgPresharedKey(syncSecret, clientNonce, serverNonce,
	clientPubKey, serverPubKey string) (presharedKey string, err error) {

	if syncSecret == "" {
		err = &errortypes.ParseError{
			errors.New("wg: Missing sync secret for preshared key"),
		}
		return
	}

	inputs := [][]byte{}
	for _, input := range []string{
		clientNonce,
		serverNonce,
		clientPubKey,
		serverPubKey,
	} {
		data, e := base64.StdEncoding.DecodeString(input)
		if e != nil || len(data) != wgKeyLen {
			err = &errortypes.ParseError{
				errors.New("wg: Invalid preshared key input"),
			}
			return
		}
		inputs = append(inputs, data)
	}

	salt := make([]byte, 0, wgKeyLen*2)
	salt = append(salt, inputs[0]...)
	salt = append(salt, inputs[1]...)
	info := wgPskInfo + string(inputs[2]) + string(inputs[3])

	key, err := hkdf.Key(
		sha512.New, []byte(syncSecret), salt, info, wgKeyLen)
	if err != nil {
		err = &errortypes.ParseError{
			errors.Wrap(err, "wg: Failed to derive preshared key"),
		}
		return
	}

	presharedKey = base64.StdEncoding.EncodeToString(key)

	return
}
