package sprofile

import (
	"crypto/mlkem"
	"crypto/x509"
	"encoding/base64"
	"encoding/pem"
	"regexp"
	"strings"

	"github.com/dropbox/godropbox/errors"
	"github.com/pritunl/pritunl-client/cli/errortypes"
)

const (
	syncBodyLimit = 8388608
	syncConfLimit = 4194304
	syncNameLimit = 256
	syncTextLimit = 16384
	syncIdLimit   = 256
	syncKeyLimit  = 32768
)

var (
	syncBlocks = map[string]bool{
		"ca":        true,
		"tls-auth":  true,
		"tls-crypt": true,
		"cert":      true,
		"key":       true,
	}
	syncBlockReg = regexp.MustCompile(`^[ \t]*<([a-zA-Z-]+)>([ \t]|$)`)
	syncHostReg  = regexp.MustCompile(
		`^https://([a-zA-Z0-9._-]{1,253}|\[[a-fA-F0-9:.]{2,45}\])` +
			`(:[0-9]{1,5})?$`)
	syncTextReg = regexp.MustCompile(
		`[\x00-\x08\x0b-\x1f\x7f-\x{9f}\x{fffd}]`)
	syncPemReg    = regexp.MustCompile(`[^a-zA-Z0-9+/=\- ]`)
	syncBase64Reg = regexp.MustCompile(`[^a-zA-Z0-9+/=\-_]`)
	syncIdReg     = regexp.MustCompile(`[^a-zA-Z0-9:\-_]`)
	syncHostChReg = regexp.MustCompile(`[^a-zA-Z0-9\-.:_]`)
	syncTokenReg  = regexp.MustCompile(`[^a-zA-Z0-9\-=_@.:/#*+?^~]`)
)

type syncConf struct {
	header string
	lines  []string
	blocks map[string][]string
}

func filterSyncChars(str string, limit int, reg *regexp.Regexp) string {
	if len(str) > limit {
		str = str[:limit]
	}

	return reg.ReplaceAllString(str, "")
}

func filterSyncText(str string, limit int) string {
	if len(str) > limit {
		str = str[:limit]
	}

	str = strings.ReplaceAll(str, "\r\n", "\n")
	str = strings.ReplaceAll(str, "\r", "\n")

	return syncTextReg.ReplaceAllString(str, "")
}

func filterSyncName(name string) string {
	name = filterSyncText(name, syncNameLimit)
	name = strings.ReplaceAll(name, "\n", " ")
	name = strings.ReplaceAll(name, "\t", " ")
	return strings.Trim(name, " ")
}

func syncBlockStart(line string) string {
	match := syncBlockReg.FindStringSubmatch(line)
	if match == nil {
		return ""
	}

	name := strings.ToLower(match[1])
	if !syncBlocks[name] {
		return ""
	}

	return name
}

func syncBlockEnd(line, name string) bool {
	return strings.HasPrefix(strings.TrimLeft(line, " \t"), "</"+name+">")
}

func parseSyncConf(data string) (conf *syncConf, err error) {
	if len(data) > syncConfLimit {
		err = errortypes.ParseError{
			errors.New("sprofile: Sync configuration exceeds size limit"),
		}
		return
	}

	conf = &syncConf{
		lines:  []string{},
		blocks: map[string][]string{},
	}

	data = filterSyncText(data, syncConfLimit)

	block := ""
	header := strings.Builder{}
	headerFound := false
	headerOpen := false

	for _, line := range strings.Split(data, "\n") {
		if block != "" {
			if syncBlockEnd(line, block) {
				block = ""
				continue
			}

			conf.blocks[block] = append(conf.blocks[block],
				filterSyncChars(line, syncKeyLimit, syncPemReg))
			continue
		}

		if !headerFound && line == "#{" {
			headerFound = true
			headerOpen = true
		}

		if headerOpen {
			if strings.HasPrefix(line, "#") {
				if line == "#}" {
					headerOpen = false
				}
				header.WriteString(line[1:])
				continue
			}
			headerOpen = false
		}

		block = syncBlockStart(line)
		if block != "" {
			continue
		}

		if strings.ContainsAny(line, "<>") || strings.Trim(line, " \t") == "" {
			continue
		}

		conf.lines = append(conf.lines, line)
	}

	conf.header = header.String()

	return
}

func (c *syncConf) block(name string) string {
	lines := c.blocks[name]

	empty := true
	for _, line := range lines {
		if strings.Trim(line, " ") != "" {
			empty = false
			break
		}
	}
	if empty {
		return ""
	}

	return "<" + name + ">\n" + strings.Join(lines, "\n") +
		"\n</" + name + ">\n"
}

func (c *syncConf) merge(newConf *syncConf) (data string, err error) {
	uvId := ""
	uvName := ""
	keyDirection := false
	for _, line := range c.lines {
		if strings.HasPrefix(line, "setenv UV_ID ") {
			uvId = line
		} else if strings.HasPrefix(line, "setenv UV_NAME ") {
			uvName = line
		} else if strings.HasPrefix(line, "key-direction") {
			keyDirection = true
		}
	}

	output := strings.Builder{}
	hasRemote := false
	for _, line := range newConf.lines {
		if strings.HasPrefix(line, "setenv UV_ID ") && uvId != "" {
			line = uvId
		} else if strings.HasPrefix(line, "setenv UV_NAME ") &&
			uvName != "" {

			line = uvName
		} else if strings.HasPrefix(line, "remote ") {
			hasRemote = true
		} else if strings.HasPrefix(line, "key-direction") {
			keyDirection = false
		}

		output.WriteString(line + "\n")
	}

	ca := newConf.block("ca")

	if !hasRemote || ca == "" {
		err = errortypes.ParseError{
			errors.New("sprofile: Sync configuration missing remote or ca"),
		}
		return
	}

	cert := newConf.block("cert")
	if cert == "" {
		cert = c.block("cert")
	}

	if keyDirection {
		output.WriteString("key-direction 1\n")
	}
	output.WriteString(ca)
	output.WriteString(c.block("tls-auth"))
	output.WriteString(c.block("tls-crypt"))
	output.WriteString(cert)
	output.WriteString(c.block("key"))

	data = output.String()

	return
}

func (c *userConf) filterSync() (err error) {
	c.Name = filterSyncName(c.Name)
	c.OrganizationId = filterSyncChars(
		c.OrganizationId, syncIdLimit, syncIdReg)
	c.Organization = filterSyncName(c.Organization)
	c.ServerId = filterSyncChars(c.ServerId, syncIdLimit, syncIdReg)
	c.Server = filterSyncName(c.Server)
	c.UserId = filterSyncChars(c.UserId, syncIdLimit, syncIdReg)
	c.User = filterSyncName(c.User)
	c.PreConnectMsg = filterSyncText(c.PreConnectMsg, syncTextLimit)
	c.GeoSort = filterSyncChars(c.GeoSort, syncNameLimit, syncTokenReg)
	c.PasswordMode = filterSyncChars(c.PasswordMode, syncIdLimit, syncIdReg)
	c.SyncHash = filterSyncChars(c.SyncHash, syncIdLimit, syncIdReg)

	if c.RemotesData != nil {
		remotesData := map[string]RemoteData{}
		for host, remoteData := range c.RemotesData {
			if host == "" || filterSyncChars(
				host, syncNameLimit, syncHostChReg) != host {

				continue
			}
			remotesData[host] = remoteData
		}
		c.RemotesData = remotesData
	}

	syncHosts := []string{}
	for _, syncHost := range c.SyncHosts {
		if !syncHostReg.MatchString(syncHost) {
			continue
		}
		syncHosts = append(syncHosts, syncHost)
	}
	c.SyncHosts = syncHosts

	publicKey := []string{}
	for _, line := range c.ServerPublicKey {
		line = filterSyncChars(line, syncKeyLimit, syncPemReg)
		if line == "" {
			continue
		}
		publicKey = append(publicKey, line)
	}
	c.ServerPublicKey = publicKey

	if len(publicKey) > 0 {
		block, _ := pem.Decode([]byte(strings.Join(publicKey, "\n")))
		if block == nil {
			err = errortypes.ParseError{
				errors.New("sprofile: Invalid sync server public key"),
			}
			return
		}

		_, e := x509.ParsePKCS1PublicKey(block.Bytes)
		if e != nil {
			err = errortypes.ParseError{
				errors.Wrap(e, "sprofile: Invalid sync server public key"),
			}
			return
		}
	}

	c.ServerBoxPublicKey = filterSyncChars(
		c.ServerBoxPublicKey, syncKeyLimit, syncBase64Reg)
	if c.ServerBoxPublicKey != "" {
		boxKey, e := base64.StdEncoding.DecodeString(c.ServerBoxPublicKey)
		if e != nil || len(boxKey) != 32 {
			err = errortypes.ParseError{
				errors.New("sprofile: Invalid sync server box public key"),
			}
			return
		}
	}

	kemPublicKey := []string{}
	for _, line := range c.ServerKemPublicKey {
		line = filterSyncChars(line, syncKeyLimit, syncBase64Reg)
		if line == "" {
			continue
		}
		kemPublicKey = append(kemPublicKey, line)
	}
	c.ServerKemPublicKey = kemPublicKey

	if len(kemPublicKey) > 0 {
		kemKey, e := base64.StdEncoding.DecodeString(
			strings.Join(kemPublicKey, ""))
		if e != nil {
			err = errortypes.ParseError{
				errors.Wrap(e, "sprofile: Invalid sync server kem public key"),
			}
			return
		}

		_, e = mlkem.NewEncapsulationKey1024(kemKey)
		if e != nil {
			err = errortypes.ParseError{
				errors.Wrap(e, "sprofile: Invalid sync server kem public key"),
			}
			return
		}
	}

	return
}
