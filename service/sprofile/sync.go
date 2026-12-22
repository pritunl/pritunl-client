package sprofile

import (
	"crypto/mlkem"
	"crypto/x509"
	"encoding/base64"
	"encoding/pem"
	"regexp"
	"strings"

	"github.com/dropbox/godropbox/container/set"
	"github.com/dropbox/godropbox/errors"
	"github.com/pritunl/pritunl-client/service/errortypes"
	"github.com/pritunl/pritunl-client/service/parser"
	"github.com/pritunl/pritunl-client/service/types"
	"github.com/pritunl/pritunl-client/service/utils"
)

const (
	SyncBodyLimit = 8388608
	syncConfLimit = 4194304
	syncNameLimit = 256
	syncTextLimit = 16384
)

var (
	syncBlocks = set.NewSet(
		"ca",
		"tls-auth",
		"tls-crypt",
		"cert",
		"key",
	)
	syncBlockReg = regexp.MustCompile(`^[ \t]*<([a-zA-Z-]+)>([ \t]|$)`)
	syncHostReg  = regexp.MustCompile(
		`^https://([a-zA-Z0-9._-]{1,253}|\[[a-fA-F0-9:.]{2,45}\])` +
			`(:[0-9]{1,5})?$`)
)

type syncConf struct {
	header string
	lines  []string
	blocks map[string][]string
}

func syncBlockStart(line string) string {
	match := syncBlockReg.FindStringSubmatch(line)
	if match == nil {
		return ""
	}

	name := strings.ToLower(match[1])
	if !syncBlocks.Contains(name) {
		return ""
	}

	return name
}

func syncBlockEnd(line, name string) bool {
	return strings.HasPrefix(strings.TrimLeft(line, " \t"), "</"+name+">")
}

func parseSyncConf(data string) (conf *syncConf, err error) {
	if len(data) > syncConfLimit {
		err = &errortypes.ParseError{
			errors.New("sprofile: Sync configuration exceeds size limit"),
		}
		return
	}

	conf = &syncConf{
		lines:  []string{},
		blocks: map[string][]string{},
	}

	data = utils.FilterText(data, syncConfLimit)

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

			conf.blocks[block] = append(
				conf.blocks[block], utils.FilterPem(line))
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
		if strings.HasPrefix(line, "setenv UV_ID ") {
			line = uvId
		} else if strings.HasPrefix(line, "setenv UV_NAME ") {
			line = uvName
		} else if strings.HasPrefix(line, "remote ") {
			hasRemote = true
		} else if strings.HasPrefix(line, "key-direction") {
			keyDirection = false
		}

		if line == "" {
			continue
		}

		output.WriteString(line + "\n")
	}

	ca := newConf.block("ca")

	if !hasRemote || ca == "" {
		err = &errortypes.ParseError{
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

func filterSyncName(name string) string {
	name = utils.FilterText(name, syncNameLimit)
	name = strings.ReplaceAll(name, "\n", " ")
	name = strings.ReplaceAll(name, "\t", " ")
	return strings.Trim(name, " ")
}

func (s *Sprofile) filterSync() (err error) {
	s.Name = filterSyncName(s.Name)
	s.OrganizationId = utils.FilterId(s.OrganizationId)
	s.Organization = filterSyncName(s.Organization)
	s.ServerId = utils.FilterId(s.ServerId)
	s.Server = filterSyncName(s.Server)
	s.UserId = utils.FilterId(s.UserId)
	s.User = filterSyncName(s.User)
	s.PreConnectMsg = utils.FilterText(s.PreConnectMsg, syncTextLimit)
	s.GeoSort = utils.FilterStr(s.GeoSort, syncNameLimit)
	s.PasswordMode = utils.FilterId(s.PasswordMode)
	s.SyncHash = utils.FilterId(s.SyncHash)

	if s.RemotesData != nil {
		remotesData := map[string]types.RemoteData{}
		for host, remoteData := range s.RemotesData {
			if host == "" ||
				parser.FilterHostStr(host, syncNameLimit) != host {

				continue
			}
			remotesData[host] = remoteData
		}
		s.RemotesData = remotesData
	}

	syncHosts := []string{}
	for _, syncHost := range s.SyncHosts {
		if !syncHostReg.MatchString(syncHost) {
			continue
		}
		syncHosts = append(syncHosts, syncHost)
	}
	s.SyncHosts = syncHosts

	publicKey := []string{}
	for _, line := range s.ServerPublicKey {
		line = strings.ReplaceAll(utils.FilterPem(line), "\n", "")
		if line == "" {
			continue
		}
		publicKey = append(publicKey, line)
	}
	s.ServerPublicKey = publicKey

	if len(publicKey) > 0 {
		block, _ := pem.Decode([]byte(strings.Join(publicKey, "\n")))
		if block == nil {
			err = &errortypes.ParseError{
				errors.New("sprofile: Invalid sync server public key"),
			}
			return
		}

		_, e := x509.ParsePKCS1PublicKey(block.Bytes)
		if e != nil {
			err = &errortypes.ParseError{
				errors.Wrap(e, "sprofile: Invalid sync server public key"),
			}
			return
		}
	}

	s.ServerBoxPublicKey = utils.FilterBase64(s.ServerBoxPublicKey)
	if s.ServerBoxPublicKey != "" {
		boxKey, e := base64.StdEncoding.DecodeString(s.ServerBoxPublicKey)
		if e != nil || len(boxKey) != 32 {
			err = &errortypes.ParseError{
				errors.New("sprofile: Invalid sync server box public key"),
			}
			return
		}
	}

	kemPublicKey := []string{}
	for _, line := range s.ServerKemPublicKey {
		line = utils.FilterBase64(line)
		if line == "" {
			continue
		}
		kemPublicKey = append(kemPublicKey, line)
	}
	s.ServerKemPublicKey = kemPublicKey

	if len(kemPublicKey) > 0 {
		kemKey, e := base64.StdEncoding.DecodeString(
			strings.Join(kemPublicKey, ""))
		if e != nil {
			err = &errortypes.ParseError{
				errors.Wrap(e, "sprofile: Invalid sync server kem public key"),
			}
			return
		}

		_, e = mlkem.NewEncapsulationKey1024(kemKey)
		if e != nil {
			err = &errortypes.ParseError{
				errors.Wrap(e, "sprofile: Invalid sync server kem public key"),
			}
			return
		}
	}

	return
}
