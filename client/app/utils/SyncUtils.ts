/// <reference path="../References.d.ts"/>

export const bodyLimit = 8388608
const confLimit = 4194304
const nameLimit = 256
const textLimit = 16384
const idLimit = 256
const keyLimit = 32768

const blockNames = ["ca", "tls-auth", "tls-crypt", "cert", "key"]
const blockReg = /^[ \t]*<([a-zA-Z-]+)>([ \t]|$)/
const hostReg = new RegExp("^https://" +
	"([a-zA-Z0-9._-]{1,253}|\\[[a-fA-F0-9:.]{2,45}\\])(:[0-9]{1,5})?$")
const pemHeadReg = /^-----BEGIN ([A-Z0-9 ]+)-----$/
const pemFootReg = /^-----END ([A-Z0-9 ]+)-----$/
const base64Reg = /^[a-zA-Z0-9+\/]+={0,2}$/
const boxKeyReg = /^[a-zA-Z0-9+\/]{43}=$/
const kemKeyReg = /^[a-zA-Z0-9+\/]{2091}=$/

export interface Conf {
	header: string
	lines: string[]
	blocks: {[key: string]: string[]}
}

export interface SyncData {
	conf: any
	data: string
}

function filterChars(str: string, limit: number, reg: RegExp): string {
	if (str.length > limit) {
		str = str.substring(0, limit)
	}

	return str.replace(reg, "")
}

export function filterText(str: string, limit: number): string {
	if (str.length > limit) {
		str = str.substring(0, limit)
	}

	return str.replace(/\r\n?/g, "\n").replace(
		/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\ufffd]/g, "")
}

export function filterPem(str: string): string {
	return filterChars(str, keyLimit, /[^a-zA-Z0-9+\/=\- ]/g)
}

function filterBase64(str: string): string {
	return filterChars(str, keyLimit, /[^a-zA-Z0-9+\/=\-_]/g)
}

function filterId(str: string): string {
	return filterChars(str, idLimit, /[^a-zA-Z0-9:\-_]/g)
}

function filterHost(str: string): string {
	return filterChars(str, nameLimit, /[^a-zA-Z0-9\-.:_]/g)
}

function filterToken(str: string): string {
	return filterChars(str, nameLimit, /[^a-zA-Z0-9\-=_@.:\/#*+?^~]/g)
}

function filterName(str: string): string {
	return filterText(str, nameLimit).replace(
		/[\n\t]/g, " ").replace(/^ +| +$/g, "")
}

export function parseConf(data: string): Conf {
	if (data.length > confLimit) {
		throw new Error("Sync configuration exceeds size limit")
	}

	let conf: Conf = {
		header: "",
		lines: [],
		blocks: {},
	}

	let block = ""
	let headerFound = false
	let headerOpen = false

	for (let line of filterText(data, confLimit).split("\n")) {
		if (block) {
			if (line.replace(/^[ \t]+/, "").startsWith("</" + block + ">")) {
				block = ""
				continue
			}

			conf.blocks[block].push(filterPem(line))
			continue
		}

		if (!headerFound && line === "#{") {
			headerFound = true
			headerOpen = true
		}

		if (headerOpen) {
			if (line.startsWith("#")) {
				if (line === "#}") {
					headerOpen = false
				}
				conf.header += line.substring(1)
				continue
			}
			headerOpen = false
		}

		let match = blockReg.exec(line)
		if (match && blockNames.indexOf(match[1].toLowerCase()) !== -1) {
			block = match[1].toLowerCase()
			if (!conf.blocks[block]) {
				conf.blocks[block] = []
			}
			continue
		}

		if (/[<>]/.test(line) || !line.replace(/[ \t]/g, "")) {
			continue
		}

		conf.lines.push(line)
	}

	return conf
}

function blockData(conf: Conf, name: string): string {
	let lines = conf.blocks[name] || []

	let empty = true
	for (let line of lines) {
		if (line.replace(/ /g, "")) {
			empty = false
			break
		}
	}
	if (empty) {
		return ""
	}

	return "<" + name + ">\n" + lines.join("\n") + "\n</" + name + ">\n"
}

export function mergeConf(curConf: Conf, newConf: Conf): string {
	let uvId = ""
	let uvName = ""
	let keyDirection = false
	for (let line of curConf.lines) {
		if (line.startsWith("setenv UV_ID ")) {
			uvId = line
		} else if (line.startsWith("setenv UV_NAME ")) {
			uvName = line
		} else if (line.startsWith("key-direction")) {
			keyDirection = true
		}
	}

	let output = ""
	let hasRemote = false
	for (let line of newConf.lines) {
		if (line.startsWith("setenv UV_ID ")) {
			line = uvId
		} else if (line.startsWith("setenv UV_NAME ")) {
			line = uvName
		} else if (line.startsWith("remote ")) {
			hasRemote = true
		} else if (line.startsWith("key-direction")) {
			keyDirection = false
		}

		if (!line) {
			continue
		}

		output += line + "\n"
	}

	let ca = blockData(newConf, "ca")

	if (!hasRemote || !ca) {
		throw new Error("Sync configuration missing remote or ca")
	}

	let cert = blockData(newConf, "cert")
	if (!cert) {
		cert = blockData(curConf, "cert")
	}

	if (keyDirection) {
		output += "key-direction 1\n"
	}
	output += ca
	output += blockData(curConf, "tls-auth")
	output += blockData(curConf, "tls-crypt")
	output += cert
	output += blockData(curConf, "key")

	return output
}

function fieldStr(data: any, key: string): string {
	let val = data[key]
	if (val === undefined || val === null) {
		return ""
	}
	if (typeof val !== "string") {
		throw new Error("Sync configuration invalid " + key)
	}

	return val
}

function fieldBool(data: any, key: string): boolean {
	let val = data[key]
	if (val === undefined || val === null) {
		return false
	}
	if (typeof val !== "boolean") {
		throw new Error("Sync configuration invalid " + key)
	}

	return val
}

function fieldInt(data: any, key: string): number {
	let val = data[key]
	if (val === undefined || val === null) {
		return 0
	}
	if (typeof val !== "number" || !Number.isSafeInteger(val)) {
		throw new Error("Sync configuration invalid " + key)
	}

	return val
}

function fieldStrs(data: any, key: string): string[] {
	let val = data[key]
	if (val === undefined || val === null) {
		return []
	}
	if (!Array.isArray(val)) {
		throw new Error("Sync configuration invalid " + key)
	}

	let strs: string[] = []
	for (let item of val) {
		if (item === undefined || item === null) {
			strs.push("")
		} else if (typeof item !== "string") {
			throw new Error("Sync configuration invalid " + key)
		} else {
			strs.push(item)
		}
	}

	return strs
}

function fieldObj(data: any, key: string): any {
	let val = data[key]
	if (val === undefined || val === null) {
		return null
	}
	if (typeof val !== "object" || Array.isArray(val)) {
		throw new Error("Sync configuration invalid " + key)
	}

	return val
}

export function filterConf(data: any): any {
	if (typeof data !== "object" || data === null || Array.isArray(data)) {
		throw new Error("Sync configuration header invalid")
	}

	let remotesData: {[key: string]: {priority: number}}
	let remotes = fieldObj(data, "remotes_data")
	if (remotes) {
		remotesData = {}
		for (let host of Object.keys(remotes)) {
			let remote = fieldObj(remotes, host)
			let priority = 0
			if (remote) {
				priority = fieldInt(remote, "priority")
			}

			if (!host || host === "__proto__" || filterHost(host) !== host) {
				continue
			}
			remotesData[host] = {
				priority: priority,
			}
		}
	}

	let syncHosts: string[] = []
	for (let syncHost of fieldStrs(data, "sync_hosts")) {
		if (hostReg.test(syncHost)) {
			syncHosts.push(syncHost)
		}
	}

	let publicKey: string[] = []
	for (let line of fieldStrs(data, "server_public_key")) {
		line = filterPem(line)
		if (line) {
			publicKey.push(line)
		}
	}

	if (publicKey.length) {
		let head = pemHeadReg.exec(publicKey[0].replace(/ +$/, ""))
		let foot = pemFootReg.exec(
			publicKey[publicKey.length - 1].replace(/ +$/, ""))
		let body = publicKey.slice(1, -1).join("").replace(/ /g, "")

		if (!head || !foot || head[1] !== foot[1] ||
			body.length % 4 !== 0 || !base64Reg.test(body)) {

			throw new Error("Sync configuration invalid server_public_key")
		}
	}

	let boxPublicKey = filterBase64(fieldStr(data, "server_box_public_key"))
	if (boxPublicKey && !boxKeyReg.test(boxPublicKey)) {
		throw new Error("Sync configuration invalid server_box_public_key")
	}

	let kemPublicKey: string[] = []
	for (let line of fieldStrs(data, "server_kem_public_key")) {
		line = filterBase64(line)
		if (line) {
			kemPublicKey.push(line)
		}
	}

	if (kemPublicKey.length && !kemKeyReg.test(kemPublicKey.join(""))) {
		throw new Error("Sync configuration invalid server_kem_public_key")
	}

	return {
		name: filterName(fieldStr(data, "name")),
		wg: fieldBool(data, "wg"),
		organization_id: filterId(fieldStr(data, "organization_id")),
		organization: filterName(fieldStr(data, "organization")),
		server_id: filterId(fieldStr(data, "server_id")),
		server: filterName(fieldStr(data, "server")),
		user_id: filterId(fieldStr(data, "user_id")),
		user: filterName(fieldStr(data, "user")),
		pre_connect_msg: filterText(
			fieldStr(data, "pre_connect_msg"), textLimit),
		remotes_data: remotesData,
		hide_ovpn: fieldBool(data, "hide_ovpn"),
		dynamic_firewall: fieldBool(data, "dynamic_firewall"),
		geo_sort: filterToken(fieldStr(data, "geo_sort")),
		force_connect: fieldBool(data, "force_connect"),
		device_auth: fieldBool(data, "device_auth"),
		sso_auth: fieldBool(data, "sso_auth"),
		password_mode: filterId(fieldStr(data, "password_mode")),
		token: fieldBool(data, "token"),
		token_ttl: fieldInt(data, "token_ttl"),
		disable_reconnect: fieldBool(data, "disable_reconnect"),
		restrict_client: fieldBool(data, "restrict_client"),
		sync_hosts: syncHosts.length ? syncHosts : undefined,
		sync_hash: filterId(fieldStr(data, "sync_hash")) || undefined,
		server_public_key: publicKey.length ? publicKey : undefined,
		server_box_public_key: boxPublicKey || undefined,
		server_kem_public_key: kemPublicKey.length ? kemPublicKey : undefined,
	}
}

export function merge(curData: string, data: string): SyncData {
	let curConf = parseConf(curData)
	let newConf = parseConf(data)

	let conf: any = null
	if (newConf.header) {
		let header: any
		try {
			header = JSON.parse(newConf.header)
		} catch (err) {
			throw new Error("Sync configuration header invalid")
		}

		conf = filterConf(header)
	}

	return {
		conf: conf,
		data: mergeConf(curConf, newConf),
	}
}
