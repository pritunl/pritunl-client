package connection

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io/ioutil"
	"math/rand"
	"net"
	"net/netip"
	"os"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/dropbox/godropbox/errors"
	"github.com/pritunl/pritunl-client/service/config"
	"github.com/pritunl/pritunl-client/service/constants"
	"github.com/pritunl/pritunl-client/service/errortypes"
	"github.com/pritunl/pritunl-client/service/network"
	"github.com/pritunl/pritunl-client/service/platform"
	"github.com/pritunl/pritunl-client/service/utils"
	"github.com/sirupsen/logrus"
)

var (
	lastRetryLogged = time.Time{}
)

type Wg struct {
	conn          *Connection
	lock          sync.Mutex
	wgPath        string
	wgQuickPath   string
	wgUtilPath    string
	wgConfPath    string
	wgConfPath2   string
	wgConf        *WgConf
	wgTemplData   WgConfData
	allowedIps    []string
	nmName        string
	nmUuid        string
	nmConnPath    string
	nmActivePath  string
	nmVolatile    bool
	connected     bool
	lastHandshake int
	bashPath      string
	publicKey     string
	privateKey    string
	pskNonce      string
	presharedKey  string
	serverPubKey  string
	ssoToken      string
	ssoStart      time.Time
}

type WgConf struct {
	Address       string   `json:"address"`
	Address6      string   `json:"address6"`
	Hostname      string   `json:"hostname"`
	Hostname6     string   `json:"hostname6"`
	Gateway       string   `json:"gateway"`
	Gateway6      string   `json:"gateway6"`
	PingInterval  int      `json:"ping_interval"`
	PingTimeout   int      `json:"ping_timeout"`
	Port          int      `json:"port"`
	Mtu           int      `json:"mtu"`
	WebPort       int      `json:"web_port"`
	WebNoSsl      bool     `json:"web_no_ssl"`
	PublicKey     string   `json:"public_key"`
	PskNonce      string   `json:"psk_nonce"`
	Routes        []*Route `json:"routes"`
	Routes6       []*Route `json:"routes6"`
	DnsServers    []string `json:"dns_servers"`
	SearchDomains []string `json:"search_domains"`
}

func parseWgIp(addr string) (netip.Addr, bool) {
	ip, err := netip.ParseAddr(addr)
	if err != nil || ip.Zone() != "" || ip.Is4In6() {
		return netip.Addr{}, false
	}

	return ip, true
}

func parseWgNetwork(network string) (netip.Prefix, bool) {
	prefix, err := netip.ParsePrefix(network)
	if err != nil {
		ip, ok := parseWgIp(network)
		if !ok {
			return netip.Prefix{}, false
		}
		prefix = netip.PrefixFrom(ip, ip.BitLen())
	}

	if prefix.Addr().Is4In6() {
		return netip.Prefix{}, false
	}

	return prefix, true
}

func validWgKey(key string) bool {
	data, err := base64.StdEncoding.DecodeString(key)
	return err == nil && len(data) == 32
}

func filterSearchDomain(domain string) string {
	domain = utils.FilterDomain(domain)
	if strings.Contains(domain, ":") {
		return ""
	}
	if _, err := netip.ParseAddr(domain); err == nil {
		return ""
	}

	return domain
}

func (w *WgConf) Validate() (err error) {
	addr, ok := parseWgNetwork(w.Address)
	if !ok || !addr.Addr().Is4() {
		err = &errortypes.ParseError{
			errors.New("connection: Invalid wg address"),
		}
		return
	}
	w.Address = addr.String()

	if w.Address6 != "" {
		addr6, ok := parseWgNetwork(w.Address6)
		if !ok || !addr6.Addr().Is6() {
			err = &errortypes.ParseError{
				errors.New("connection: Invalid wg address6"),
			}
			return
		}
		w.Address6 = addr6.String()
	}

	w.Hostname = utils.FilterDomain(w.Hostname)
	if w.Hostname == "" {
		err = &errortypes.ParseError{
			errors.New("connection: Invalid wg hostname"),
		}
		return
	}
	w.Hostname6 = utils.FilterDomain(w.Hostname6)

	gateway, ok := parseWgIp(w.Gateway)
	if !ok || !gateway.Is4() {
		err = &errortypes.ParseError{
			errors.New("connection: Invalid wg gateway"),
		}
		return
	}
	w.Gateway = gateway.String()

	if w.Gateway6 != "" {
		gateway6, ok := parseWgIp(w.Gateway6)
		if !ok || !gateway6.Is6() {
			err = &errortypes.ParseError{
				errors.New("connection: Invalid wg gateway6"),
			}
			return
		}
		w.Gateway6 = gateway6.String()
	}

	if w.PingInterval < 0 {
		w.PingInterval = 0
	}
	if w.PingTimeout < 0 {
		w.PingTimeout = 0
	}

	if w.Port < 1 || w.Port > 65535 {
		err = &errortypes.ParseError{
			errors.New("connection: Invalid wg port"),
		}
		return
	}

	if w.Mtu < 0 || w.Mtu > 65535 {
		err = &errortypes.ParseError{
			errors.New("connection: Invalid wg mtu"),
		}
		return
	}

	if w.WebPort < 1 || w.WebPort > 65535 {
		err = &errortypes.ParseError{
			errors.New("connection: Invalid wg web port"),
		}
		return
	}

	w.PublicKey = utils.FilterBase64(w.PublicKey)
	if !validWgKey(w.PublicKey) {
		err = &errortypes.ParseError{
			errors.New("connection: Invalid wg public key"),
		}
		return
	}

	w.PskNonce = utils.FilterBase64(w.PskNonce)
	if w.PskNonce != "" && !validWgKey(w.PskNonce) {
		err = &errortypes.ParseError{
			errors.New("connection: Invalid wg preshared key nonce"),
		}
		return
	}

	if w.Routes != nil {
		routes := []*Route{}
		for _, route := range w.Routes {
			if route == nil {
				continue
			}

			err = route.Validate(false)
			if err != nil {
				return
			}

			routes = append(routes, route)
		}
		w.Routes = routes
	}

	if w.Routes6 != nil {
		routes6 := []*Route{}
		for _, route := range w.Routes6 {
			if route == nil {
				continue
			}

			err = route.Validate(true)
			if err != nil {
				return
			}

			routes6 = append(routes6, route)
		}
		w.Routes6 = routes6
	}

	if w.DnsServers != nil {
		dnsServers := []string{}
		for _, server := range w.DnsServers {
			ip, ok := parseWgIp(server)
			if !ok {
				err = &errortypes.ParseError{
					errors.New("connection: Invalid wg dns server"),
				}
				return
			}
			dnsServers = append(dnsServers, ip.String())
		}
		w.DnsServers = dnsServers
	}

	if w.SearchDomains != nil {
		searchDomains := []string{}
		for _, domain := range w.SearchDomains {
			domain = filterSearchDomain(domain)
			if domain == "" {
				continue
			}
			searchDomains = append(searchDomains, domain)
		}
		w.SearchDomains = searchDomains
	}

	return
}

func (w *Wg) Fields() logrus.Fields {
	return logrus.Fields{
		"wg_path":           w.wgPath,
		"wg_quick_path":     w.wgQuickPath,
		"wg_util_path":      w.wgUtilPath,
		"wg_bash_path":      w.bashPath,
		"wg_conf_path":      w.wgConfPath,
		"wg_conf_path2":     w.wgConfPath2,
		"wg_nm_name":        w.nmName,
		"wg_nm_uuid":        w.nmUuid,
		"wg_nm_path":        w.nmConnPath,
		"wg_nm_active_path": w.nmActivePath,
		"wg_nm_volatile":    w.nmVolatile,
		"wg_connected":      w.connected,
		"wg_last_handshake": w.lastHandshake,
		"wg_pub_key":        w.publicKey != "",
		"wg_priv_key":       w.privateKey != "",
		"wg_preshared_key":  w.presharedKey != "",
		"wg_server_pub_key": w.serverPubKey != "",
		"wg_sso_token":      w.ssoToken != "",
		"wg_sso_start":      w.ssoStart,
	}
}

func (w *Wg) Init() {
	w.wgPath = GetWgPath()
	w.wgQuickPath = GetWgQuickPath()
	w.wgUtilPath = GetWgUtilPath()
	w.bashPath = GetBashPath()
}

func (w *Wg) isNm() bool {
	return utils.IsFlatpak()
}

func (w *Wg) GetPublicKey() string {
	return w.publicKey
}

func (w *Wg) GetPskNonce() string {
	return w.pskNonce
}

func (w *Wg) GetReqPrefix() string {
	return "wg"
}

func (w *Wg) generateKey() (err error) {
	if w.isNm() {
		w.privateKey, w.publicKey, err = generateWgKey()
		if err != nil {
			return
		}

		return
	}

	privateKey, err := utils.ExecOutput(w.wgPath, "genkey")
	if err != nil {
		err = &errortypes.ExecError{
			errors.Wrap(err, "wg: Failed to generate private key"),
		}
		return
	}

	publicKey, err := utils.ExecInputOutput(privateKey, w.wgPath, "pubkey")
	if err != nil {
		err = &errortypes.ExecError{
			errors.Wrap(err, "wg: Failed to get public key"),
		}
		return
	}

	w.publicKey = strings.TrimSpace(publicKey)
	w.privateKey = strings.TrimSpace(privateKey)

	return
}

func (w *Wg) Start() (err error) {
	err = w.conn.Client.Start(w)
	if err != nil {
		return
	}

	return
}

func (w *Wg) PreConnect() (err error) {
	err = w.generateKey()
	if err != nil {
		return
	}

	w.presharedKey = ""
	w.pskNonce, err = generateWgPskNonce()
	if err != nil {
		return
	}

	return
}

func (w *Wg) initPresharedKey(data *WgConf) (err error) {
	w.presharedKey = ""

	if data.PskNonce == "" {
		return
	}

	w.presharedKey, err = deriveWgPresharedKey(
		w.conn.Profile.SyncSecret,
		w.pskNonce,
		data.PskNonce,
		w.publicKey,
		data.PublicKey,
	)
	if err != nil {
		return
	}

	return
}

func (w *Wg) Connect(data *ConnData) (err error) {
	if data.Configuration == nil {
		err = &errortypes.ParseError{
			errors.Wrap(
				err,
				"profile: Authorize returned empty configuration",
			),
		}
		return
	}

	err = data.Configuration.Validate()
	if err != nil {
		w.conn.Data.SendProfileEvent("configuration_error")

		logrus.WithFields(w.conn.Fields(logrus.Fields{
			"error": err,
		})).Error("profile: Invalid wg configuration")

		w.conn.State.Close()
		return
	}

	err = w.initPresharedKey(data.Configuration)
	if err != nil {
		w.conn.Data.SendProfileEvent("configuration_error")

		logrus.WithFields(w.conn.Fields(logrus.Fields{
			"error": err,
		})).Error("profile: Failed to derive wg preshared key")

		w.conn.State.Close()
		return
	}

	iface := network.InterfaceAcquire()
	if iface == "" {
		err = &errortypes.ReadError{
			errors.New("profile: Failed to acquire interface"),
		}
		return
	}
	w.conn.Data.Iface = iface

	if w.conn.State.IsStop() {
		w.conn.State.Close()
		return
	}

	if w.conn.Profile.DisableGateway {
		routes := []*Route{}
		for _, route := range data.Configuration.Routes {
			if route.Network == "0.0.0.0/0" {
				continue
			}
			routes = append(routes, route)
		}
		data.Configuration.Routes = routes

		routes6 := []*Route{}
		for _, route := range data.Configuration.Routes6 {
			if route.Network == "::/0" {
				continue
			}
			routes6 = append(routes6, route)
		}
		data.Configuration.Routes6 = routes6
	}

	err = w.writeWgConf(data.Configuration)
	if err != nil {
		return
	}

	if w.conn.State.IsStop() {
		w.conn.State.Close()
		return
	}

	err = w.confWg(data.Configuration)
	if err != nil {
		w.conn.Data.SendProfileEvent("configuration_error")

		logrus.WithFields(w.conn.Fields(logrus.Fields{
			"error": err,
		})).Error("profile: Failed to configure wg")

		w.conn.State.Close()
		return
	}

	if w.conn.State.IsStop() {
		w.conn.State.Close()
		return
	}

	w.conn.Data.ValidateAuthToken()

	logrus.WithFields(w.conn.Fields(logrus.Fields{
		"ping_interval":  data.Configuration.PingInterval,
		"ping_timeout":   data.Configuration.PingTimeout,
		"port":           data.Configuration.Port,
		"mtu":            data.Configuration.Mtu,
		"web_port":       data.Configuration.WebPort,
		"web_no_ssl":     data.Configuration.WebNoSsl,
		"preshared_key":  w.presharedKey != "",
		"dns_servers":    data.Configuration.DnsServers,
		"search_domains": data.Configuration.SearchDomains,
	})).Info("connection: WireGuard configure")

	return
}

func (w *Wg) WatchConnection() (err error) {
	defer w.conn.State.Close()

	time.Sleep(1 * time.Second)

	interval := w.conn.Data.PingIntervalWg
	if interval == 0 {
		interval = 15
	} else if interval < 5 {
		interval = 5
	}
	interval = interval * 2

	// Server-configured keepalive timeout (ping_timeout_wg), mirrors
	// the ping-restart behavior pushed to OpenVPN clients. Falls back
	// to the server default of 120 when unset.
	timeout := w.conn.Data.PingTimeoutWg
	if timeout <= 0 {
		timeout = 120
	}
	pingTimeout := time.Duration(timeout) * time.Second

	if w.isNm() {
		w.nmWaitConnected()
	} else {
		for i := 0; i < 50; i++ {
			if w.conn.State.IsStop() {
				w.conn.State.Close()
				return
			}

			if i%interval == 0 {
				go w.ping()
			}

			err = w.updateHandshake()
			if err != nil {
				logrus.WithFields(w.conn.Fields(logrus.Fields{
					"error": err,
				})).Error("connection: Check handshake status failed")

				w.conn.State.Close()
				return
			}

			if w.conn.State.IsStop() {
				w.conn.State.Close()
				return
			}

			if w.lastHandshake != 0 {
				break
			}

			time.Sleep(500 * time.Millisecond)
		}
	}

	if w.conn.State.IsStop() {
		w.conn.State.Close()
		return
	}

	if w.lastHandshake == 0 {
		w.conn.Data.SendProfileEvent("handshake_timeout")

		logrus.WithFields(w.conn.Fields(logrus.Fields{
			"error": err,
		})).Error("connection: WireGuard handshake timeout")

		w.conn.State.Close()
		return
	}

	w.connected = true
	w.conn.Data.Status = Connected
	w.conn.Data.Timestamp = time.Now().Unix() - 3
	w.conn.Data.UpdateEvent()

	if !w.conn.Profile.DisableDns && w.conn.Data.DnsServers != nil &&
		len(w.conn.Data.DnsServers) > 0 && runtime.GOOS == "darwin" &&
		!config.Config.DisableWgDns {

		err := utils.SetScutilDns(w.conn.Id,
			w.conn.Data.DnsServers, w.conn.Data.SearchDomains)
		if err != nil {
			logrus.WithFields(w.conn.Fields(logrus.Fields{
				"error": err,
			})).Error("connection: Failed to set DNS servers")
		}
	}

	if w.conn.State.IsStop() {
		w.conn.State.Close()
		return
	}

	for {
		if w.conn.State.IsStop() {
			w.conn.State.Close()
			return
		}

		for i := 0; i < interval; i++ {
			time.Sleep(500 * time.Millisecond)
			if w.conn.State.IsStopFast() {
				w.conn.State.Close()
				return
			}
		}

		time.Sleep(time.Duration(rand.Intn(2000)) * time.Millisecond)
		if w.conn.State.IsStopFast() {
			w.conn.State.Close()
			return
		}

		start := time.Now()
		var data *PingData
		var final bool
		for {
			data, final, err = w.ping()
			if err == nil || final || time.Since(start) > pingTimeout {
				break
			}

			if time.Since(lastRetryLogged) > 30*time.Minute {
				lastRetryLogged = time.Now()
				logrus.WithFields(w.conn.Fields(logrus.Fields{
					"error": err,
				})).Error("connection: Retrying keep alive")
			}

			if w.conn.State.IsStop() {
				w.conn.State.Close()
				return
			}

			time.Sleep(1 * time.Second)
		}
		if err != nil {
			logrus.WithFields(w.conn.Fields(logrus.Fields{
				"error": err,
			})).Error("connection: Keepalive failed")

			w.conn.State.Close()
			return
		}

		if w.conn.State.IsStop() {
			w.conn.State.Close()
			return
		}

		if data == nil || !data.Status {
			logrus.WithFields(w.conn.Fields(nil)).Error(
				"profile: Keepalive missing status")

			w.conn.State.Close()
			return
		}
	}
}

func (w *Wg) updateHandshake() (err error) {
	iface := ""
	if runtime.GOOS == "darwin" {
		iface = w.conn.Data.WgTunIface
	} else {
		iface = w.conn.Data.Iface
	}

	output, err := utils.ExecCombinedOutputLogged(
		[]string{
			"No such device",
			"access interface",
		},
		w.wgPath, "show", iface,
		"latest-handshakes",
	)
	if err != nil {
		return
	}

	for _, line := range strings.Split(output, "\n") {
		fields := strings.Fields(line)
		if len(fields) < 2 {
			continue
		}

		if fields[0] == w.serverPubKey {
			lastHandshake, e := strconv.Atoi(fields[1])
			if e != nil {
				continue
			}

			w.lastHandshake = lastHandshake
			return
		}
	}

	w.lastHandshake = 0
	return
}

func (w *Wg) ping() (data *PingData, final bool, err error) {
	scheme := "https"
	if w.conn.Data.WebNoSsl {
		scheme = "http"
	}
	host := fmt.Sprintf("%s:%d", w.conn.Data.GatewayAddr, w.conn.Data.WebPort)
	reqUrl := w.conn.Client.GetUrl(scheme, host, "wg")

	if w.conn.State.IsStop() {
		w.conn.State.Close()
		return
	}

	ciph, reqBx, err := w.conn.Client.InitBox()
	if err != nil {
		return
	}

	ctx := w.conn.Client.GetContext()
	defer ctx.Cancel()

	reqCtx, reqCancel := context.WithTimeout(ctx, 15*time.Second)
	defer reqCancel()

	res, err := w.conn.Client.EncRequest(reqCtx, "PUT", reqUrl, ciph, reqBx)
	if err != nil {
		return
	}
	defer res.Body.Close()

	if res.StatusCode != 200 {
		if res.StatusCode >= 400 && res.StatusCode < 500 {
			final = true
		}

		err = utils.LogRequestError(res,
			"connection: Keepalive failed")
		return
	}

	if w.conn.State.IsStop() {
		w.conn.State.Close()
		return
	}

	respBx := &RespBox{}
	err = json.NewDecoder(res.Body).Decode(respBx)
	if err != nil {
		err = &errortypes.ParseError{
			errors.Wrap(err, "profile: Failed to parse response body"),
		}
		return
	}

	if w.conn.State.IsStop() {
		w.conn.State.Close()
		return
	}

	data = &PingData{}
	err = w.conn.Client.DecryptRespBox(ciph, respBx, data)
	if err != nil {
		return
	}

	return
}

func (w *Wg) writeWgConf(data *WgConf) (err error) {
	routes := []*Route{}
	if data.Routes != nil {
		for _, route := range data.Routes {
			if w.conn.Profile.DisableGateway && route.Network == "0.0.0.0/0" {
				continue
			}

			if route.NetGateway {
				// TODO wireguard exclude
				//allowedIps = append(allowedIps, "!"+route.Network)
			} else {
				routes = append(routes, route)
			}
		}
	}
	routes6 := []*Route{}
	if data.Routes6 != nil {
		for _, route := range data.Routes6 {
			if w.conn.Profile.DisableGateway && route.Network == "::/0" {
				continue
			}

			if route.NetGateway {
				// TODO wireguard exclude
				//allowedIps = append(allowedIps, "!"+route.Network)
			} else {
				routes6 = append(routes6, route)
			}
		}
	}

	allowedIps := GlobalRoutes.Claim(w, routes, routes6)

	addr := data.Address
	if data.Address6 != "" {
		addr += "," + data.Address6
	}

	templData := WgConfData{
		Address:    addr,
		PrivateKey: w.privateKey,
		PublicKey:  data.PublicKey,
		AllowedIps: strings.Join(allowedIps, ","),
		Endpoint: net.JoinHostPort(
			data.Hostname, strconv.Itoa(data.Port)),
	}

	if data.Mtu != 0 {
		templData.HasMtu = true
		templData.Mtu = data.Mtu
	}

	if w.presharedKey != "" {
		templData.HasPresharedKey = true
		templData.PresharedKey = w.presharedKey
	}

	if !w.conn.Profile.DisableDns && len(data.DnsServers) > 0 &&
		runtime.GOOS != "darwin" {

		templData.HasDns = true
		templData.DnsServers = strings.Join(data.DnsServers, ",")
	}

	if !w.conn.Profile.DisableDns && len(data.SearchDomains) > 0 &&
		runtime.GOOS != "darwin" {

		templData.HasDns = true
		if templData.DnsServers != "" {
			templData.DnsServers += ","
		}
		templData.DnsServers += strings.Join(data.SearchDomains, ",")
	}

	err = templData.Validate()
	if err != nil {
		return
	}

	w.wgTemplData = templData
	w.allowedIps = allowedIps

	if w.isNm() {
		return
	}

	err = w.writeWgConfFiles(templData)
	if err != nil {
		return
	}

	return
}

func (w *Wg) writeWgConfFiles(templData WgConfData) (err error) {
	output := &bytes.Buffer{}
	err = WgConfTempl.Execute(output, templData)
	if err != nil {
		err = &errortypes.ParseError{
			errors.Wrap(err, "profile: Failed to exec wg template"),
		}
		return
	}

	rootDir, rootDir2, err := GetWgConfDir()
	if err != nil {
		return
	}

	if rootDir != "" {
		err = platform.MkdirSecure(rootDir)
		if err != nil {
			return
		}
	}

	if rootDir2 != "" {
		err = platform.MkdirSecure(rootDir2)
		if err != nil {
			return
		}
	}

	w.wgConfPath = filepath.Join(rootDir, w.conn.Data.Iface+".conf")
	w.conn.State.AddPath(w.wgConfPath)

	_ = os.Remove(w.wgConfPath)
	err = ioutil.WriteFile(
		w.wgConfPath,
		[]byte(output.String()),
		os.FileMode(0600),
	)
	if err != nil {
		err = &errortypes.WriteError{
			errors.Wrap(err, "profile: Failed to write wg conf"),
		}
		return
	}

	if rootDir2 != "" {
		w.wgConfPath2 = filepath.Join(rootDir2, w.conn.Data.Iface+".conf")
		w.conn.State.AddPath(w.wgConfPath2)

		_ = os.Remove(w.wgConfPath2)
		err = ioutil.WriteFile(
			w.wgConfPath2,
			[]byte(output.String()),
			os.FileMode(0600),
		)
		if err != nil {
			err = &errortypes.WriteError{
				errors.Wrap(err, "profile: Failed to write wg conf"),
			}
			return
		}
	}

	return
}

func (w *Wg) confWg(data *WgConf) (err error) {
	w.conn.Data.ClientAddr = data.Address
	w.conn.Data.ServerAddr = data.Hostname
	w.conn.Data.GatewayAddr = data.Gateway
	w.conn.Data.GatewayAddr6 = data.Gateway6
	w.conn.Data.PingIntervalWg = data.PingInterval
	w.conn.Data.PingTimeoutWg = data.PingTimeout
	w.conn.Data.WebPort = data.WebPort
	w.conn.Data.WebNoSsl = data.WebNoSsl
	w.conn.Data.DnsServers = data.DnsServers
	w.conn.Data.SearchDomains = data.SearchDomains
	w.conn.Data.Routes = data.Routes
	w.conn.Data.Routes6 = data.Routes6

	w.serverPubKey = data.PublicKey
	w.wgConf = data

	switch runtime.GOOS {
	case "darwin":
		err = w.confWgMac()
		break
	case "windows":
		err = w.confWgWin()
		break
	case "linux":
		if w.isNm() {
			err = w.confWgNm()
		} else {
			err = w.confWgLinux()
		}
		break
	default:
		panic("profile: Not implemented")
	}
	if err != nil {
		return
	}

	w.applyRouteMetrics(data)

	return
}

func (w *Wg) confWgLinux() (err error) {
	w.lock.Lock()
	defer w.lock.Unlock()

	for i := 0; i < 3; i++ {
		_, _ = utils.ExecCombinedOutput(
			w.wgQuickPath, "down", w.conn.Data.Iface,
		)

		if i == 0 {
			time.Sleep(100 * time.Millisecond)
		} else {
			time.Sleep(500 * time.Millisecond)
		}

		_, err = utils.ExecCombinedOutputLogged(
			nil,
			w.wgQuickPath,
			"up", w.conn.Data.Iface,
		)
		if err == nil {
			break
		}
	}

	if err != nil {
		return
	}

	return
}

func wgQuickMacEnv() []string {
	return []string{
		"PATH=" + constants.MacosHelperDir +
			":/usr/bin:/bin:/usr/sbin:/sbin",
		"HOME=/var/root",
	}
}

func (w *Wg) wgQuickMacConfPath() string {
	if w.wgConfPath != "" {
		return w.wgConfPath
	}

	confDir, _, _ := GetWgConfDir()
	return filepath.Join(confDir, w.conn.Data.Iface+".conf")
}

func (w *Wg) confWgMac() (err error) {
	w.lock.Lock()
	defer w.lock.Unlock()

	confPath := w.wgQuickMacConfPath()

	output := ""
	for i := 0; i < 3; i++ {
		_, _ = utils.ExecCombinedOutputEnv(
			wgQuickMacEnv(),
			w.bashPath, w.wgQuickPath, "down", confPath,
		)

		if i == 0 {
			time.Sleep(100 * time.Millisecond)
		} else {
			time.Sleep(500 * time.Millisecond)
		}

		output, err = utils.ExecCombinedOutputLoggedEnv(
			nil,
			wgQuickMacEnv(),
			w.bashPath,
			w.wgQuickPath,
			"up", confPath,
		)
		if err == nil {
			break
		}
	}

	if err != nil {
		return
	}

	tunIface := ""
	for _, line := range strings.Split(output, "\n") {
		if strings.Contains(line, "INFO") {
			match := wgIfaceMacReg.FindStringSubmatch(line)
			if match != nil && len(match) >= 2 {
				tunIface = match[1]
			}
		}
	}

	if tunIface == "" {
		for _, line := range strings.Split(output, "\n") {
			if strings.Contains(line, "Interface for") {
				lines := strings.Fields(line)
				tunIface = lines[len(lines)-1]
			}
		}
	}

	if tunIface == "" {
		err = &errortypes.ParseError{
			errors.New("profile: Failed to parse wg interface output"),
		}
		return
	}
	w.conn.Data.WgTunIface = tunIface

	return
}

func (w *Wg) confWgWin() (err error) {
	w.lock.Lock()
	defer w.lock.Unlock()

	for i := 0; i < 3; i++ {
		_, _ = utils.ExecCombinedOutput(
			"sc.exe", "stop", fmt.Sprintf(
				"WireGuardTunnel$%s", w.conn.Data.Iface),
		)
		time.Sleep(100 * time.Millisecond)
		_, _ = utils.ExecCombinedOutput(
			"sc.exe", "delete", fmt.Sprintf(
				"WireGuardTunnel$%s", w.conn.Data.Iface),
		)

		if i == 0 {
			time.Sleep(100 * time.Millisecond)
		} else {
			time.Sleep(500 * time.Millisecond)
		}

		_, err = utils.ExecCombinedOutputLogged(
			nil,
			GetWgUtilPath(),
			"/installtunnelservice", w.wgConfPath,
		)
		if err == nil {
			break
		}
	}

	if err != nil {
		return
	}

	return
}

func (w *Wg) applyRouteMetrics(data *WgConf) {
	switch runtime.GOOS {
	case "linux":
		if !w.isNm() {
			w.applyRouteMetricsLinux(data)
		}
		break
	case "windows":
		w.applyRouteMetricsWin(data)
		break
	}
}

func (w *Wg) applyRouteMetricsLinux(data *WgConf) {
	time.Sleep(200 * time.Millisecond)

	iface := w.conn.Data.Iface

	if data.Routes != nil {
		for _, route := range data.Routes {
			if route.Metric == 0 || route.NetGateway {
				continue
			}
			if route.Network == "0.0.0.0/0" {
				continue
			}

			utils.ExecCombinedOutput(
				"ip", "-4", "route", "del",
				route.Network, "dev", iface,
			)

			_, err := utils.ExecCombinedOutputLogged(
				nil,
				"ip", "-4", "route", "add",
				route.Network, "dev", iface,
				"metric", strconv.Itoa(route.Metric),
			)
			if err != nil {
				logrus.WithFields(w.conn.Fields(logrus.Fields{
					"network": route.Network,
					"metric":  route.Metric,
					"error":   err,
				})).Warn("connection: Failed to set IPv4 route metric")
			}
		}
	}

	if data.Routes6 != nil {
		for _, route := range data.Routes6 {
			if route.Metric == 0 || route.NetGateway {
				continue
			}
			if route.Network == "::/0" {
				continue
			}

			utils.ExecCombinedOutput(
				"ip", "-6", "route", "del",
				route.Network, "dev", iface,
			)

			_, err := utils.ExecCombinedOutputLogged(
				nil,
				"ip", "-6", "route", "add",
				route.Network, "dev", iface,
				"metric", strconv.Itoa(route.Metric),
			)
			if err != nil {
				logrus.WithFields(w.conn.Fields(logrus.Fields{
					"network": route.Network,
					"metric":  route.Metric,
					"error":   err,
				})).Warn("connection: Failed to set IPv6 route metric")
			}
		}
	}
}

func (w *Wg) applyRouteMetricsWin(data *WgConf) {
	time.Sleep(300 * time.Millisecond)

	iface := w.conn.Data.Iface

	if data.Routes != nil {
		for _, route := range data.Routes {
			if route.Metric == 0 || route.NetGateway {
				continue
			}
			if route.Network == "0.0.0.0/0" {
				continue
			}

			_, err := utils.ExecCombinedOutputLogged(
				nil,
				"netsh", "interface", "ipv4", "set", "route",
				route.Network, iface,
				fmt.Sprintf("metric=%d", route.Metric),
			)
			if err != nil {
				logrus.WithFields(w.conn.Fields(logrus.Fields{
					"network": route.Network,
					"metric":  route.Metric,
					"error":   err,
				})).Warn("connection: Failed to set IPv4 route metric")
			}
		}
	}

	if data.Routes6 != nil {
		for _, route := range data.Routes6 {
			if route.Metric == 0 || route.NetGateway {
				continue
			}
			if route.Network == "::/0" {
				continue
			}

			_, err := utils.ExecCombinedOutputLogged(
				nil,
				"netsh", "interface", "ipv6", "set", "route",
				route.Network, iface,
				fmt.Sprintf("metric=%d", route.Metric),
			)
			if err != nil {
				logrus.WithFields(w.conn.Fields(logrus.Fields{
					"network": route.Network,
					"metric":  route.Metric,
					"error":   err,
				})).Warn("connection: Failed to set IPv6 route metric")
			}
		}
	}
}

func (w *Wg) clearWgLinux() {
	w.lock.Lock()
	defer w.lock.Unlock()

	if w.conn.Data.Iface != "" {
		utils.ExecCombinedOutputLogged(
			[]string{
				"does not exist",
				"is not a",
			},
			w.wgQuickPath,
			"down", w.conn.Data.Iface,
		)
	}
}

func (w *Wg) clearWgMac() {
	w.lock.Lock()
	defer w.lock.Unlock()

	if w.conn.Data.Iface != "" {
		utils.ExecCombinedOutputLoggedEnv(
			[]string{
				"is not a",
			},
			wgQuickMacEnv(),
			w.bashPath,
			w.wgQuickPath,
			"down", w.wgQuickMacConfPath(),
		)
	}
}

func (w *Wg) clearWgWin() {
	w.lock.Lock()
	defer w.lock.Unlock()

	if w.conn.Data.Iface != "" {
		_, _ = utils.ExecCombinedOutput(
			"sc.exe", "stop",
			fmt.Sprintf("WireGuardTunnel$%s", w.conn.Data.Iface),
		)
		time.Sleep(100 * time.Millisecond)
		_, _ = utils.ExecCombinedOutput(
			"sc.exe", "delete",
			fmt.Sprintf("WireGuardTunnel$%s", w.conn.Data.Iface),
		)
	}
}

func (w *Wg) clearWg() {
	switch runtime.GOOS {
	case "linux":
		if w.isNm() {
			w.clearWgNm()
		} else {
			w.clearWgLinux()
		}
		break
	case "darwin":
		w.clearWgMac()
		break
	case "windows":
		w.clearWgWin()
		break
	}

	network.InterfaceRelease(w.conn.Data.Iface)
}

func (w *Wg) addAllowedIp(route *Route, ipv6 bool, allowedIps []string) {
	w.lock.Lock()
	defer w.lock.Unlock()

	iface := w.conn.Data.Iface
	if iface == "" || w.serverPubKey == "" {
		return
	}

	wgIface := iface
	if runtime.GOOS == "darwin" {
		wgIface = w.conn.Data.WgTunIface
		if wgIface == "" {
			return
		}
	}

	if w.isNm() {
		err := w.nmReapply(allowedIps)
		if err != nil {
			logrus.WithFields(w.conn.Fields(logrus.Fields{
				"network": route.Network,
				"error":   err,
			})).Warn("connection: Failed to update allowed ips")
			return
		}

		logrus.WithFields(w.conn.Fields(logrus.Fields{
			"network": route.Network,
		})).Info("connection: Added released route")
		return
	}

	_, err := utils.ExecCombinedOutputLogged(
		nil,
		w.wgPath, "set", wgIface,
		"peer", w.serverPubKey,
		"allowed-ips", strings.Join(allowedIps, ","),
	)
	if err != nil {
		logrus.WithFields(w.conn.Fields(logrus.Fields{
			"network": route.Network,
			"error":   err,
		})).Warn("connection: Failed to update allowed ips")
		return
	}

	switch runtime.GOOS {
	case "linux":
		family := "-4"
		if ipv6 {
			family = "-6"
		}

		args := []string{
			"ip", family, "route", "add",
			route.Network, "dev", iface,
		}
		if route.Metric != 0 {
			args = append(args, "metric", strconv.Itoa(route.Metric))
		}

		_, err = utils.ExecCombinedOutputLogged(
			[]string{"File exists"},
			args[0], args[1:]...,
		)
		break
	case "darwin":
		family := "-inet"
		if ipv6 {
			family = "-inet6"
		}

		_, err = utils.ExecCombinedOutputLogged(
			[]string{"File exists"},
			"route", "-q", "-n", "add", family,
			route.Network, "-interface", wgIface,
		)
		break
	case "windows":
		family := "ipv4"
		if ipv6 {
			family = "ipv6"
		}

		args := []string{
			"netsh", "interface", family, "add", "route",
			route.Network, iface,
		}
		if route.Metric != 0 {
			args = append(args, fmt.Sprintf("metric=%d", route.Metric))
		}

		_, err = utils.ExecCombinedOutputLogged(
			[]string{"already exists"},
			args[0], args[1:]...,
		)
		break
	}
	if err != nil {
		logrus.WithFields(w.conn.Fields(logrus.Fields{
			"network": route.Network,
			"error":   err,
		})).Warn("connection: Failed to add released route")
		return
	}

	logrus.WithFields(w.conn.Fields(logrus.Fields{
		"network": route.Network,
	})).Info("connection: Added released route")
}

func (w *Wg) Disconnect() {
	w.clearWg()
	GlobalRoutes.Release(w)

	return
}
