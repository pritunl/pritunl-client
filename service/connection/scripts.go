package connection

const (
	blockScript        = "#!/bin/bash\n"
	blockScriptWindows = "@echo off\n"

	scriptValidators = `
valid_ipv4() {
  local re='^([0-9]{1,3})[.]([0-9]{1,3})[.]([0-9]{1,3})[.]([0-9]{1,3})$'
  local octet

  [[ "$1" =~ $re ]] || return 1
  for octet in "${BASH_REMATCH[@]:1:4}"; do
    (( 10#$octet <= 255 )) || return 1
  done
  return 0
}

valid_ipv6() {
  local address="$1" ending="${1##*:}"
  local group='[0-9A-Fa-f]{1,4}'
  local full="^(${group}:){7}${group}\$"
  local short="^(${group}(:${group})*)?::(${group}(:${group})*)?\$"

  if valid_ipv4 "$ending"; then
    address="${address/$ending/0:0}"
  fi

  [[ "$address" =~ $full ]] && return 0
  [[ "$address" =~ $short ]] || return 1

  set -- ${address//:/ }
  [ "$#" -le 7 ]
}

valid_address() {
  valid_ipv4 "$1" || valid_ipv6 "$1"
}

valid_domain() {
  case "$1" in
    .) return 0 ;;
    ""|.*|-*|*..*|*.-*|*[!0-9A-Za-z._-]*) return 1 ;;
  esac
  return 0
}
`

	upScriptDarwin = `#!/bin/bash -e

export PATH="/usr/bin:/bin:/usr/sbin:/sbin"
export LC_ALL=C

[ -n "${ifconfig_local}" ] && echo "ifconfig_local=${ifconfig_local}${ifconfig_netmask:+ ifconfig_netmask=${ifconfig_netmask}}"
[ -n "${ifconfig_remote}" ] && echo "ifconfig_remote=${ifconfig_remote}"

CONN_ID="%s"

set -f
` + scriptValidators + `
for _i in $(seq 1 64) ; do
  optionname="foreign_option_${_i}"
  [ -n "${!optionname+x}" ] || break
  option="${!optionname}"
  echo $option
  part1=$(echo "$option" | cut -d " " -f 1)
  if [ "$part1" == "dhcp-option" ] ; then
    part2=$(echo "$option" | cut -d " " -f 2)
    part3=$(echo "$option" | cut -d " " -f 3)
    if [ "$part2" == "DNS" ] ; then
      if valid_address "$part3" ; then
        DNS_SERVERS="$DNS_SERVERS $part3"
      else
        echo "Skipping invalid DNS server: $part3"
      fi
    fi
    if [[ "$part2" == "DOMAIN-SEARCH" ]] ; then
      if valid_domain "$part3" ; then
        DNS_SEARCH="$DNS_SEARCH $part3"
      else
        echo "Skipping invalid DNS domain: $part3"
      fi
    fi
  fi
done

if [ -z "$DNS_SERVERS" ] && [ -z "$DNS_SEARCH" ]; then
  exit 0
fi

if [ "$DNS_SERVERS" ] && [ "$DNS_SEARCH" ]; then
  /usr/sbin/scutil <<-EOF > /dev/null
open
d.init
d.add ServerAddresses * ${DNS_SERVERS}
d.add SearchDomains * ${DNS_SEARCH}
d.add SupplementalMatchDomains * ""
remove State:/Network/Service/Pritunl/DNS
remove Setup:/Network/Service/Pritunl/DNS
set State:/Network/Service/Pritunl/DNS
set State:/Network/Pritunl/Connection/${CONN_ID}
quit
EOF
elif [ "$DNS_SERVERS" ]; then
  /usr/sbin/scutil <<-EOF > /dev/null
open
d.init
d.add ServerAddresses * ${DNS_SERVERS}
d.add SupplementalMatchDomains * ""
remove State:/Network/Service/Pritunl/DNS
remove Setup:/Network/Service/Pritunl/DNS
set State:/Network/Service/Pritunl/DNS
set State:/Network/Pritunl/Connection/${CONN_ID}
quit
EOF
elif [ "$DNS_SEARCH" ]; then
  /usr/sbin/scutil <<-EOF > /dev/null
open
d.init
d.add SearchDomains * ${DNS_SEARCH}
d.add SupplementalMatchDomains * ""
remove State:/Network/Service/Pritunl/DNS
remove Setup:/Network/Service/Pritunl/DNS
set State:/Network/Service/Pritunl/DNS
set State:/Network/Pritunl/Connection/${CONN_ID}
quit
EOF
fi

if [ "$DNS_SEARCH" ]; then
SERVICE_ID="$(/usr/sbin/scutil <<-EOF |
open
show State:/Network/Global/IPv4
quit
EOF
grep PrimaryService | sed -e 's/.*PrimaryService : //'
)"
if [ -n "$SERVICE_ID" ]; then
/usr/sbin/scutil <<-EOF > /dev/null
open
get State:/Network/Service/${SERVICE_ID}/DNS
set State:/Network/Pritunl/Backup/${SERVICE_ID}/DNS
d.add SearchDomains * ${DNS_SEARCH}
set State:/Network/Service/${SERVICE_ID}/DNS
quit
EOF
fi
fi

/usr/bin/dscacheutil -flushcache || true
/usr/bin/killall -HUP mDNSResponder || true

exit 0
`
	upDnsScriptDarwin = `#!/bin/bash -e

export PATH="/usr/bin:/bin:/usr/sbin:/sbin"
export LC_ALL=C

[ -n "${ifconfig_local}" ] && echo "ifconfig_local=${ifconfig_local}${ifconfig_netmask:+ ifconfig_netmask=${ifconfig_netmask}}"
[ -n "${ifconfig_remote}" ] && echo "ifconfig_remote=${ifconfig_remote}"

CONN_ID="%s"

set -f
` + scriptValidators + `
for _i in $(seq 1 64) ; do
  optionname="foreign_option_${_i}"
  [ -n "${!optionname+x}" ] || break
  option="${!optionname}"
  echo $option
  part1=$(echo "$option" | cut -d " " -f 1)
  if [ "$part1" == "dhcp-option" ] ; then
    part2=$(echo "$option" | cut -d " " -f 2)
    part3=$(echo "$option" | cut -d " " -f 3)
    if [ "$part2" == "DNS" ] ; then
      if valid_address "$part3" ; then
        DNS_SERVERS="$DNS_SERVERS $part3"
      else
        echo "Skipping invalid DNS server: $part3"
      fi
    fi
    if [[ "$part2" == "DOMAIN-SEARCH" ]] ; then
      if valid_domain "$part3" ; then
        DNS_SEARCH="$DNS_SEARCH $part3"
      else
        echo "Skipping invalid DNS domain: $part3"
      fi
    fi
  fi
done

if [ -z "$DNS_SERVERS" ] && [ -z "$DNS_SEARCH" ]; then
  exit 0
fi

if [ "$DNS_SERVERS" ] && [ "$DNS_SEARCH" ]; then
  /usr/sbin/scutil <<-EOF > /dev/null
open
d.init
d.add ServerAddresses * ${DNS_SERVERS}
d.add SearchDomains * ${DNS_SEARCH}
d.add SupplementalMatchDomains * ""
remove State:/Network/Service/Pritunl/DNS
remove Setup:/Network/Service/Pritunl/DNS
set State:/Network/Service/Pritunl/DNS
set State:/Network/Pritunl/Connection/${CONN_ID}
quit
EOF
elif [ "$DNS_SERVERS" ]; then
  /usr/sbin/scutil <<-EOF > /dev/null
open
d.init
d.add ServerAddresses * ${DNS_SERVERS}
d.add SupplementalMatchDomains * ""
remove State:/Network/Service/Pritunl/DNS
remove Setup:/Network/Service/Pritunl/DNS
set State:/Network/Service/Pritunl/DNS
set State:/Network/Pritunl/Connection/${CONN_ID}
quit
EOF
elif [ "$DNS_SEARCH" ]; then
  /usr/sbin/scutil <<-EOF > /dev/null
open
d.init
d.add SearchDomains * ${DNS_SEARCH}
d.add SupplementalMatchDomains * ""
remove State:/Network/Service/Pritunl/DNS
remove Setup:/Network/Service/Pritunl/DNS
set State:/Network/Service/Pritunl/DNS
set State:/Network/Pritunl/Connection/${CONN_ID}
quit
EOF
fi

if [ "$DNS_SEARCH" ]; then
SERVICE_ID="$(/usr/sbin/scutil <<-EOF |
open
show State:/Network/Global/IPv4
quit
EOF
grep PrimaryService | sed -e 's/.*PrimaryService : //'
)"
if [ -n "$SERVICE_ID" ]; then
/usr/sbin/scutil <<-EOF > /dev/null
open
get State:/Network/Service/${SERVICE_ID}/DNS
set State:/Network/Pritunl/Backup/${SERVICE_ID}/DNS
d.add SearchDomains * ${DNS_SEARCH}
set State:/Network/Service/${SERVICE_ID}/DNS
quit
EOF
fi
fi

/usr/sbin/networksetup -listallnetworkservices | grep -v "*" | while read service; do
  echo "SET $DNS_SERVERS ON $service";
  /usr/sbin/networksetup -setdnsservers "$service" ${DNS_SERVERS} || true;
done

/usr/bin/dscacheutil -flushcache || true
/usr/bin/killall -HUP mDNSResponder || true

exit 0
`
	downScriptDarwin = `#!/bin/bash -e

export PATH="/usr/bin:/bin:/usr/sbin:/sbin"
export LC_ALL=C

CONN_ID="%s"

set -f

/usr/sbin/scutil <<-EOF > /dev/null
open
remove State:/Network/Service/Pritunl/DNS
remove Setup:/Network/Service/Pritunl/DNS
remove State:/Network/Pritunl/Connection/${CONN_ID}
quit
EOF

exit 0
`
	resolvScript = `#!/bin/bash
#
# Parses DHCP options from openvpn to update resolv.conf
# To use set as 'up' and 'down' script in your openvpn *.conf:
# up /etc/openvpn/update-resolv-conf
# down /etc/openvpn/update-resolv-conf
#
# Used snippets of resolvconf script by Thomas Hood <jdthood@yahoo.co.uk>
# and Chris Hanson
# Licensed under the GNU GPL.  See /usr/share/common-licenses/GPL.
# 07/2013 colin@daedrum.net Fixed intet name
# 05/2006 chlauber@bnc.ch
#
# Example envs set from openvpn:
# foreign_option_1='dhcp-option DNS 193.43.27.132'
# foreign_option_2='dhcp-option DNS 193.43.27.133'
# foreign_option_3='dhcp-option DOMAIN be.bnc.ch'
# foreign_option_4='dhcp-option DOMAIN-SEARCH bnc.local'

export PATH="/usr/sbin:/usr/bin:/sbin:/bin"
export LC_ALL=C

[ -n "${ifconfig_local}" ] && echo "ifconfig_local=${ifconfig_local}${ifconfig_netmask:+ ifconfig_netmask=${ifconfig_netmask}}"
[ -n "${ifconfig_remote}" ] && echo "ifconfig_remote=${ifconfig_remote}"

## You might need to set the path manually here, i.e.
RESOLVCONF=` + "`" + `which resolvconf` + "`" + `
if [[ -z "$RESOLVCONF" ]]; then
  if [ -x /usr/sbin/resolvconf ]; then
    RESOLVCONF=/sbin/resolvconf
  elif [ -x /usr/bin/resolvconf ]; then
    RESOLVCONF=/usr/bin/resolvconf
  elif [ -x /sbin/resolvconf ]; then
    RESOLVCONF=/sbin/resolvconf
  else
    RESOLVCONF=/bin/resolvconf
  fi
fi

[ -x "$RESOLVCONF" ] || exit 0

set -f
` + scriptValidators + `
case $script_type in

up)
  for _i in $(seq 1 64) ; do
    optionname="foreign_option_${_i}"
    [ -n "${!optionname+x}" ] || break
    option="${!optionname}"
    echo $option
    part1=$(echo "$option" | cut -d " " -f 1)
    if [ "$part1" == "dhcp-option" ] ; then
      part2=$(echo "$option" | cut -d " " -f 2)
      part3=$(echo "$option" | cut -d " " -f 3)
      if [ "$part2" == "DNS" ] ; then
        if valid_address "$part3" ; then
          IF_DNS_NAMESERVERS="$IF_DNS_NAMESERVERS $part3"
        else
          echo "Skipping invalid DNS server: $part3"
        fi
      fi
      if [[ "$part2" == "DOMAIN-SEARCH" ]] ; then
        if valid_domain "$part3" ; then
          IF_DNS_SEARCH="$IF_DNS_SEARCH $part3"
        else
          echo "Skipping invalid DNS domain: $part3"
        fi
      fi
    fi
  done
  R=""
  if [ "$IF_DNS_SEARCH" ]; then
    R="search "
    for DS in $IF_DNS_SEARCH ; do
      R="${R} $DS"
    done
  R="${R}
"
  fi

  for NS in $IF_DNS_NAMESERVERS ; do
    R="${R}nameserver $NS
"
  done
  echo -n "$R" | $RESOLVCONF -a "${dev}.vpn"
  $RESOLVCONF -u || true
  ;;
down)
  $RESOLVCONF -d "${dev}.vpn"
  $RESOLVCONF -u || true
  ;;
esac
`
	resolvedScript = `#!/bin/bash
#
# OpenVPN helper to add DHCP information into systemd-resolved via DBus.
# Copyright (C) 2016, Jonathan Wright <jon@than.io>
#
# This program is free software: you can redistribute it and/or modify
# it under the terms of the GNU General Public License as published by
# the Free Software Foundation, either version 3 of the License, or
# (at your option) any later version.
#
# This program is distributed in the hope that it will be useful,
# but WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
# GNU General Public License for more details.
#
# You should have received a copy of the GNU General Public License
# along with this program.  If not, see <http://www.gnu.org/licenses/>.

# This script will parse DHCP options set via OpenVPN (dhcp-option) to update
# systemd-resolved directly via DBus, instead of updating /etc/resolv.conf. To
# install, set as the 'up' and 'down' script in your OpenVPN configuration file
# or via the command-line arguments, alongside setting the 'down-pre' option to
# run the 'down' script before the device is closed. For example:
#   up /etc/openvpn/scripts/update-systemd-resolved
#   down /etc/openvpn/scripts/update-systemd-resolved
#   down-pre

export PATH="/usr/sbin:/usr/bin:/sbin:/bin"
export LC_ALL=C

# Define what needs to be called via DBus
DBUS_DEST="org.freedesktop.resolve1"
DBUS_NODE="/org/freedesktop/resolve1"

SCRIPT_NAME="${BASH_SOURCE[0]##*/}"

set -f
` + scriptValidators + `
[ -n "${ifconfig_local}" ] && echo "ifconfig_local=${ifconfig_local}${ifconfig_netmask:+ ifconfig_netmask=${ifconfig_netmask}}"
[ -n "${ifconfig_remote}" ] && echo "ifconfig_remote=${ifconfig_remote}"

log() {
  logger -s -t "$SCRIPT_NAME" "$@"
}

for level in emerg err warning info debug; do
  printf -v functext -- '%s() { log -p user.%s -- "$@" ; }' "$level" "$level"
  eval "$functext"
done

usage() {
  err "${1:?${1}. }. Usage: ${SCRIPT_NAME} up|down device_name."
}

busctl_call() {
  # Preserve busctl's exit status
  /usr/bin/busctl call "$DBUS_DEST" "$DBUS_NODE" "${DBUS_DEST}.Manager" -- "$@" || {
    local -i status=$?
    emerg "'busctl' exited with status $status"
    return $status
  }
}

get_link_info() {
  dev="$1"
  shift

  link=''
  link="$(/sbin/ip link show dev "$dev")" || return $?

  echo "$dev" "${link%%:*}"
}

dhcp_settings() {
  local _i
  for _i in $(seq 1 64); do
    foreign_option="foreign_option_${_i}"
    [ -n "${!foreign_option+x}" ] || break
    foreign_option_value="${!foreign_option}"

    [[ "$foreign_option_value" == *dhcp-option* ]] \
      && echo "${foreign_option_value#dhcp-option }"
  done
}

up() {
  local link="$1"
  shift
  local if_index="$1"
  shift

  info "Link '$link' coming up"

  # Preset values for processing -- will be altered in the various process_*
  # functions.
  local -a dns_servers=() dns_domain=() dns_search=() dns_routed=()
  local -i dns_server_count=0 dns_domain_count=0 dns_search_count=0 dns_routed_count=0
  local dns_sec=""

  while read -r setting; do
    setting_type="${setting%% *}"
    setting_type="${setting_type^^}"
    setting_value=""
    [[ "$setting" != *" "* ]] || setting_value="${setting#* }"

    case "${setting_type//-/_}" in
      DNS|DNS6)
        process_dns "$setting_value" ;;
      DOMAIN|ADAPTER_DOMAIN_SUFFIX)
        process_domain "$setting_value" ;;
      DOMAIN_SEARCH)
        process_domain_search "$setting_value" ;;
      DOMAIN_ROUTE)
        process_domain_route "$setting_value" ;;
      DNSSEC)
        process_dnssec "$setting_value" ;;
      *)
        warning "Not a recognized DHCP setting: '${setting}'" || true ;;
    esac || return $?
  done < <(dhcp_settings)

  if [[ "${#dns_servers[*]}" -gt 0 ]]; then
    busctl_params=("$if_index" "$dns_server_count" "${dns_servers[@]}")
    info "SetLinkDNS(${busctl_params[*]})"
    busctl_call SetLinkDNS 'ia(iay)' "${busctl_params[@]}" || return $?
  fi

  if [[ "${#dns_domain[*]}" -gt 0 \
     || "${#dns_search[*]}" -gt 0 \
     || "${#dns_routed[*]}" -gt 0 ]]; then
    dns_count=$((dns_domain_count+dns_search_count+dns_routed_count))
    busctl_params=("$if_index" "$dns_count")
    if [[ "${#dns_domain[*]}" -gt 0 ]]; then
      busctl_params+=("${dns_domain[@]}")
    fi
    if [[ "${#dns_search[*]}" -gt 0 ]]; then
      busctl_params+=("${dns_search[@]}")
    fi
    if [[ "${#dns_routed[*]}" -gt 0 ]]; then
      busctl_params+=("${dns_routed[@]}")
    fi
    info "SetLinkDomains(${busctl_params[*]})"
    busctl_call SetLinkDomains 'ia(sb)' "${busctl_params[@]}" || return $?
  fi

  if [[ -n "${dns_sec}" ]]; then
    if [[ "${dns_sec}" == "default" ]]; then
      # We need to provide an empty string to use the default settings
      info "SetLinkDNSSEC($if_index '')"
      busctl_call SetLinkDNSSEC 'is' "$if_index" "" || return $?
    else
      info "SetLinkDNSSEC($if_index ${dns_sec})"
      busctl_call SetLinkDNSSEC 'is' "$if_index" "${dns_sec}" || return $?
    fi
  fi
}

down() {
  local link="$1"
  shift
  local if_index="$1"
  shift

  info "Link '$link' going down"
  if [[ "$(whoami 2>/dev/null)" != "root" ]]; then
    # Cleanly handle the privilege dropped case by not calling RevertLink
    info "Privileges dropped in the client: Cannot call RevertLink."
  else
    busctl_call RevertLink i "$if_index"
  fi
}

process_dns() {
  if [[ "$1" == *:* ]]; then
    process_dns_ipv6 "$1"
  else
    process_dns_ipv4 "$1"
  fi
}

process_dns_ipv4() {
  local address="$1" octet=""
  local -a octets=()
  shift

  if ! valid_ipv4 "$address"; then
    warning "Skipping invalid DNS server: '$address'"
    return 0
  fi

  info "Adding IPv4 DNS Server ${address}"
  IFS=. read -r -a octets <<<"$address"

  dns_servers+=(2 4)
  for octet in "${octets[@]}"; do
    dns_servers+=("$((10#$octet))")
  done

  (( dns_server_count += 1 ))
}

# Enforces RFC 5952:
#   1. Don't shorten a single 0 field to '::'
#   2. Only longest run of zeros should be compressed
#   3. If there are multiple longest runs, the leftmost should be compressed
#   4. Address must be maximally compressed, so no all-zero runs next to '::'
#
# ...
#
# Thank goodness we don't have to handle port numbers, though :)
parse_ipv6() {
  local raw_address="$1"

  log_invalid_ipv6() {
    local message="'$raw_address' is not a valid IPv6 address"
    emerg "${message}: $*"
  }

  trap -- 'unset -f log_invalid_ipv6' RETURN

  if [[ "$raw_address" == *::*::* ]]; then
    log_invalid_ipv6 "address cannot contain more than one '::'"
    return 1
  elif [[ "$raw_address" =~ :0+:: ]] || [[ "$raw_address" =~ ::0+: ]]; then
    log_invalid_ipv6 "address contains a 0-group adjacent to '::' and is not maximally shortened"
    return 1
  fi

  local -i length=8
  local -a raw_segments=()

  IFS=$':' read -r -a raw_segments <<<"$raw_address"

  local -i raw_length="${#raw_segments[@]}"

  if (( raw_length > length )); then
    log_invalid_ipv6 "expected ${length} segments, got ${raw_length}"
    return 1
  fi

  # Store zero-runs keyed to their sizes, storing all non-zero segments prefixed
  # with a token marking them as such.
  local nonzero_prefix=$'!'
  local -i zero_run_i=0 compressed_i=0
  local -a tokenized_segments=()
  local decimal_segment='' next_decimal_segment=''

  for (( i = 0 ; i < raw_length ; i++ )); do
    raw_segment="${raw_segments[i]}"

    printf -v decimal_segment -- '%d' "0x${raw_segment:-0}"

    # We're in the compressed group.  The length of this run should be
    # enough to bring the total number of segments to 8.
    if [[ -z "$raw_segment" ]]; then
      (( compressed_i = zero_run_i ))

      # '+ 1' because the length of the current segment is counted in
      # 'raw_length'.
      (( tokenized_segments[zero_run_i] = ((length - raw_length) + 1) ))

      # If we have an address like '::1', skip processing the next group to
      # avoid double-counting the zero-run, and increment the number of
      # 0-groups to add since the second empty group is counted in
      # 'raw_length'.
      if (( i + 1 < raw_length )) && [[ -z "${raw_segments[i + 1]}" ]]; then
        (( i++ ))
        (( tokenized_segments[zero_run_i]++ ))
      fi

      (( zero_run_i++ ))
    elif (( decimal_segment == 0 )); then
      (( tokenized_segments[zero_run_i]++ ))

      # The run is over if the next segment is not 0, so increment the
      # tracking index.
      printf -v next_decimal_segment -- '%d' "0x${raw_segments[i + 1]:-0}"

      (( next_decimal_segment != 0 )) && (( zero_run_i++ ))
    else
      # Prefix the raw segment with 'nonzero_prefix' to mark this as a
      # non-zero field.
      tokenized_segments[zero_run_i]="${nonzero_prefix}${decimal_segment}"
      (( zero_run_i++ ))
    fi
  done

  if [[ "$raw_address" == *::* ]]; then
    if (( ${#tokenized_segments[*]} == length )); then
      log_invalid_ipv6 "single '0' fields should not be compressed"
      return 1
    else
      local -i largest_run_i=0 largest_run=0

      for (( i = 0 ; i < ${#tokenized_segments[@]}; i ++ )); do
        # Skip groups that aren't zero-runs
        [[ "${tokenized_segments[i]:0:1}" == "$nonzero_prefix" ]] && continue

        if (( tokenized_segments[i] > largest_run )); then
          (( largest_run_i = i ))
          largest_run="${tokenized_segments[i]}"
        fi
      done

      local -i compressed_run="${tokenized_segments[compressed_i]}"

      if (( largest_run > compressed_run )); then
        log_invalid_ipv6 "the compressed run of all-zero fields is smaller than the largest such run"
        return 1
      elif (( largest_run == compressed_run )) && (( largest_run_i < compressed_i )); then
        log_invalid_ipv6 "only the leftmost largest run of all-zero fields should be compressed"
        return 1
      fi
    fi
  fi

  for segment in "${tokenized_segments[@]}"; do
    if [[ "${segment:0:1}" == "$nonzero_prefix" ]]; then
      printf -- '%04x\n' "${segment#${nonzero_prefix}}"
    else
      for (( n = 0 ; n < segment ; n++ )); do
        echo 0000
      done
    fi
  done
}

process_dns_ipv6() {
  local address="$1" hex_address="$1"
  local -a octets=() segments=()
  shift

  if valid_ipv6 "$address"; then
    if [[ "$address" == *.* ]]; then
      IFS=. read -r -a octets <<<"${address##*:}"
      printf -v hex_address -- '%s:%x:%x' "${address%:*}" \
        "$((10#${octets[0]} * 256 + 10#${octets[1]}))" \
        "$((10#${octets[2]} * 256 + 10#${octets[3]}))"
    fi
    segments=($(parse_ipv6 "$hex_address")) || segments=()
  fi
  if (( ${#segments[@]} != 8 )); then
    warning "Skipping invalid DNS server: '$address'"
    return 0
  fi

  info "Adding IPv6 DNS Server ${address}"

  # Add AF_INET6 and byte count
  dns_servers+=(10 16)
  for segment in "${segments[@]}"; do
    dns_servers+=("$((16#${segment:0:2}))" "$((16#${segment:2:2}))")
  done

  (( dns_server_count += 1 ))
}

process_domain() {
  local domain="$1"
  shift

  if ! valid_domain "$domain"; then
    warning "Skipping invalid DNS domain: '$domain'"
    return 0
  fi

  info "Adding DNS Domain ${domain}"
  if [[ $dns_domain_count -eq 1 ]]; then
    (( dns_search_count += 1 ))
    dns_search+=("${domain}" false)
  else
    (( dns_domain_count = 1 ))
    dns_domain+=("${domain}" false)
  fi
}

process_domain_search() {
  local domain="$1"
  shift

  if ! valid_domain "$domain"; then
    warning "Skipping invalid DNS domain: '$domain'"
    return 0
  fi

  info "Adding DNS Search Domain ${domain}"
  (( dns_search_count += 1 ))
  dns_search+=("${domain}" false)
}

process_domain_route() {
  local domain="$1"
  shift

  if ! valid_domain "$domain"; then
    warning "Skipping invalid DNS domain: '$domain'"
    return 0
  fi

  info "Adding DNS Routed Domain ${domain}"
  (( dns_routed_count += 1 ))
  dns_routed+=("${domain}" true)
}

process_dnssec() {
  local option="$1" setting=""
  shift

  case "${option,,}" in
    yes|true)
      setting="yes" ;;
    no|false)
      setting="no" ;;
    default)
      setting="default" ;;
    allow-downgrade)
      setting="allow-downgrade" ;;
    *)
      warning "Skipping invalid DNSSEC option: '$option'"
      return 0 ;;
  esac

  info "Setting DNSSEC to ${setting}"
  dns_sec="${setting}"
}

main() {
  local script_type="${1}"
  shift
  local dev="${1:-$dev}"
  shift

  if [[ -z "$script_type" ]]; then
    usage 'No script type specified'
    return 1
  elif [[ -z "$dev" ]]; then
    usage 'No device name specified'
    return 1
  elif ! declare -f "${script_type}" &>/dev/null; then
    usage "Invalid script type: '${script_type}'"
    return 1
  else
    if ! read -r link if_index _ < <(get_link_info "$dev"); then
      usage "Invalid device name: '$dev'"
      return 1
    fi

    "$script_type" "$link" "$if_index" "$@" || return 1
    # Flush the DNS cache
    /bin/resolvectl flush-caches || true
  fi
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]] || [[ "$AUTOMATED_TESTING" == 1 ]]; then
  set -o nounset

  main "${script_type:-down}" "$@"
fi
`
	resolvedScript27 = `#!/bin/bash
#
# dns-updown - add/remove openvpn provided DNS information
#
# Copyright (C) 2024-2026 OpenVPN Inc <sales@openvpn.net>
#
# SPDX-License-Identifier: GPL-2.0
#
# Add/remove openvpn DNS settings from the env into/from
# the system. Supported backends in this order:
#
#   * systemd-resolved
#   * resolvconf
#   * /etc/resolv.conf file
#
# Example env from openvpn (not all are always applied):
#
#   dns_vars_file /tmp/openvpn_dvf_58b95c0c97b2db43afb5d745f986c53c.tmp
#
#      or
#
#   dev tun0
#   script_type dns-up
#   dns_search_domain_1 mycorp.in
#   dns_search_domain_2 eu.mycorp.com
#   dns_server_1_address_1 192.168.99.254
#   dns_server_1_address_2 fd00::99:53
#   dns_server_1_port_1 53
#   dns_server_1_port_2 53
#   dns_server_1_resolve_domain_1 mycorp.in
#   dns_server_1_resolve_domain_2 eu.mycorp.com
#   dns_server_1_dnssec true
#   dns_server_1_transport DoH
#   dns_server_1_sni dns.mycorp.in
#

export PATH="/usr/sbin:/usr/bin:/sbin:/bin"
export LC_ALL=C

[ -n "${ifconfig_local}" ] && echo "ifconfig_local=${ifconfig_local}${ifconfig_netmask:+ ifconfig_netmask=${ifconfig_netmask}}"
[ -n "${ifconfig_remote}" ] && echo "ifconfig_remote=${ifconfig_remote}"

set -f
` + scriptValidators + `
echo "dns-updown: script_type=${script_type} dev=${dev}"
echo "dns-updown: dns_vars_file=${dns_vars_file:-<not_set>}"

case "${script_type}" in
    dns-up|dns-down) ;;
    *) exit 0 ;;
esac

echo "dns-updown: --- begin dns environment ---"
for var in ${!dns_*}; do
    echo "dns-updown:   ${var}=${!var}"
done
echo "dns-updown: --- end dns environment ---"

function valid_device {
    local re='^[0-9A-Za-z_][0-9A-Za-z_.-]{0,14}$'
    [[ "$1" =~ $re ]]
}

function valid_port {
    local re='^[0-9]{1,5}$'
    [[ "$1" =~ $re ]] && (( 10#$1 >= 1 && 10#$1 <= 65535 ))
}

function filter_domains {
    local prefix="$1"
    local i=1
    local kept=0
    while :; do
        local var="${prefix}_${i}"
        local value="${!var}"
        [ -n "$value" ] || break
        unset "$var"
        if valid_domain "$value"; then
            kept=$((kept+1))
            export "${prefix}_${kept}=${value}"
        else
            echo "dns-updown: skipping invalid domain in ${var}"
        fi
        i=$((i+1))
    done
    [ "$i" -eq 1 ] || [ "$kept" -gt 0 ]
}

function filter_addresses {
    local n="$1"
    local addrs=()
    local ports=()
    local i=1
    while :; do
        local addr_var=dns_server_${n}_address_${i}
        local port_var=dns_server_${n}_port_${i}
        [ -n "${!addr_var}" ] || break
        if valid_address "${!addr_var}" \
            && { [ -z "${!port_var}" ] || valid_port "${!port_var}"; }; then
            addrs+=("${!addr_var}")
            ports+=("${!port_var}")
        else
            echo "dns-updown: skipping invalid address or port in ${addr_var}"
        fi
        i=$((i+1))
    done
    [ "${#addrs[@]}" -gt 0 ] || return 1

    while [ "$i" -gt 1 ]; do
        i=$((i-1))
        export "dns_server_${n}_address_${i}=${addrs[i-1]}"
        export "dns_server_${n}_port_${i}=${ports[i-1]}"
    done
}

function valid_server_profile {
    local n="$1"
    local sni_var=dns_server_${n}_sni
    filter_addresses "$n" || return 1
    [ -z "${!sni_var}" ] || valid_domain "${!sni_var}" || return 1
    filter_domains "dns_server_${n}_resolve_domain"
}

invalid_profiles=" "
function check_dns_env {
    local n=1
    while :; do
        local addr_var=dns_server_${n}_address_1
        [ -n "${!addr_var}" ] || break
        valid_server_profile "$n" || invalid_profiles+="${n} "
        n=$((n+1))
    done
    filter_domains dns_search_domain
}

if ! valid_device "$dev"; then
    echo "dns-updown: invalid device name"
    exit 1
fi
check_dns_env

function do_resolved_servers {
    local sni=""
    local transport_var=dns_server_${n}_transport
    local sni_var=dns_server_${n}_sni
    [ "${!transport_var}" = "DoT" ] && sni="#${!sni_var}"

    local i=1
    local addrs=""
    while :; do
        local addr_var=dns_server_${n}_address_${i}
        local addr="${!addr_var}"
        [ -n "$addr" ] || break

        local port_var=dns_server_${n}_port_${i}
        if [ -n "${!port_var}" ]; then
            if [[ "$addr" =~ : ]]; then
                addr="[$addr]"
            fi
            addrs+="${addr}:${!port_var}${sni} "
        else
            addrs+="${addr}${sni} "
        fi
        i=$((i+1))
    done

    echo "dns-updown: resolvectl dns ${dev} ${addrs}"
    resolvectl dns -- "$dev" $addrs
}

function do_resolved_domains {
    local list=""
    local i=1
    while :; do
        local domain_var=dns_search_domain_${i}
        [ -n "${!domain_var}" ] || break
        list+="${!domain_var} "
        i=$((i+1))
    done
    local domain_var=dns_server_${n}_resolve_domain_1
    if [ -z "${!domain_var}" ]; then
        resolvectl default-route -- "$dev" true
        list+="~."
    else
        resolvectl default-route -- "$dev" false
        local i=1
        while :; do
            domain_var=dns_server_${n}_resolve_domain_${i}
            [ -n "${!domain_var}" ] || break
            # Add as split domain (~ prefix), if it doesn't already exist
            [[ "$list" =~ (^| )"${!domain_var}"( |$) ]] \
                || list+="~${!domain_var} "
            i=$((i+1))
        done
    fi

    echo "dns-updown: resolvectl domain ${dev} ${list}"
    resolvectl domain -- "$dev" $list
}

function do_resolved_dnssec {
    local dnssec_var=dns_server_${n}_dnssec
    if [ "${!dnssec_var}" = "optional" ]; then
        echo "dns-updown: resolvectl dnssec ${dev} allow-downgrade"
        resolvectl dnssec -- "$dev" allow-downgrade
    elif [ "${!dnssec_var}" = "yes" ]; then
        echo "dns-updown: resolvectl dnssec ${dev} true"
        resolvectl dnssec -- "$dev" true
    else
        echo "dns-updown: resolvectl dnssec ${dev} false"
        resolvectl dnssec -- "$dev" false
    fi
}

function do_resolved_dnsovertls {
    local transport_var=dns_server_${n}_transport
    if [ "${!transport_var}" = "DoT" ]; then
        echo "dns-updown: resolvectl dnsovertls ${dev} true"
        resolvectl dnsovertls -- "$dev" true
    else
        echo "dns-updown: resolvectl dnsovertls ${dev} false"
        resolvectl dnsovertls -- "$dev" false
    fi
}

function do_resolved {
    local resolv_link
    resolv_link="$(readlink /etc/resolv.conf 2>/dev/null)"
    echo "dns-updown: do_resolved: /etc/resolv.conf symlink target: ${resolv_link:-<not a symlink>}"

    [[ "${resolv_link}" =~ systemd ]] || {
        echo "dns-updown: do_resolved: skipping, /etc/resolv.conf does not point to systemd-resolved"
        return 1
    }

    n=1
    while :; do
        local addr_var=dns_server_${n}_address_1
        local transport_var=dns_server_${n}_transport

        echo "dns-updown: do_resolved: checking server profile ${n}: address=${!addr_var:-<not set>} transport=${!transport_var:-<not set>}"

        [ -n "${!addr_var}" ] || {
            echo "dns-updown: do_resolved: no more server profiles, no compatible profile found (all require DoH or no addresses set)"
            echo "setting DNS failed, no compatible server profile"
            return 1
        }

        if [[ "$invalid_profiles" == *" ${n} "* ]]; then
            echo "dns-updown: do_resolved: skipping server profile ${n}: invalid values"
            n=$((n+1))
            continue
        fi

        # Skip server profiles which require DNS-over-HTTPS
        if [ -n "${!transport_var}" -a "${!transport_var}" = "DoH" ]; then
            echo "dns-updown: do_resolved: skipping server profile ${n}: requires DoH (not supported by systemd-resolved)"
            n=$((n+1))
            continue
        fi

        echo "dns-updown: do_resolved: using server profile ${n}"
        break
    done

    if [ "$script_type" = "dns-up" ]; then
        echo "setting DNS using resolvectl"
        do_resolved_servers
        do_resolved_domains
        do_resolved_dnssec
        do_resolved_dnsovertls
    else
        echo "unsetting DNS using resolvectl"
        resolvectl revert -- "$dev"
    fi

    return 0
}

function only_standard_server_ports {
    local i=1
    while :; do
        local addr_var=dns_server_${n}_address_${i}
        [ -n "${!addr_var}" ] || return 0

        local port_var=dns_server_${n}_port_${i}
        if [ -n "${!port_var}" -a "${!port_var}" != "53" ]; then
            echo "dns-updown: only_standard_server_ports: server ${n} address ${i} uses non-standard port ${!port_var}"
            return 1
        fi

        i=$((i+1))
    done
}

function resolv_conf_compat_profile {
    local n=1
    while :; do
        local server_addr_var=dns_server_${n}_address_1
        local dnssec_var=dns_server_${n}_dnssec
        local transport_var=dns_server_${n}_transport

        echo "dns-updown: resolv_conf_compat_profile: checking server profile ${n}: address=${!server_addr_var:-<not set>} transport=${!transport_var:-<not set>} dnssec=${!dnssec_var:-<not set>}"

        [ -n "${!server_addr_var}" ] || {
            echo "dns-updown: resolv_conf_compat_profile: no more server profiles, no compatible profile found"
            echo "setting DNS failed, no compatible server profile"
            exit 1
        }

        # Skip server profiles which require DNSSEC,
        # secure transport or use a custom port
        local skip_reason=""
        if [ -n "${!transport_var}" -a "${!transport_var}" != "plain" ]; then
            skip_reason="transport=${!transport_var} (requires plain or unset)"
        fi
        if [ -n "${!dnssec_var}" -a "${!dnssec_var}" != "no" ]; then
            skip_reason="${skip_reason:+${skip_reason}, }dnssec=${!dnssec_var} (requires no or unset)"
        fi
        if ! only_standard_server_ports; then
            skip_reason="${skip_reason:+${skip_reason}, }non-standard ports"
        fi
        if [[ "$invalid_profiles" == *" ${n} "* ]]; then
            skip_reason="${skip_reason:+${skip_reason}, }invalid values"
        fi

        if [ -n "${skip_reason}" ]; then
            echo "dns-updown: resolv_conf_compat_profile: skipping server profile ${n}: ${skip_reason}"
            n=$((n+1))
            continue
        fi

        echo "dns-updown: resolv_conf_compat_profile: using server profile ${n}"
        break
    done
    return $n
}

function do_resolvconf {
    echo "dns-updown: do_resolvconf: checking for /sbin/resolvconf"
    [ -x /sbin/resolvconf ] || {
        echo "dns-updown: do_resolvconf: skipping, /sbin/resolvconf not found or not executable"
        return 1
    }

    resolv_conf_compat_profile
    local n=$?
    echo "dns-updown: do_resolvconf: selected server profile ${n}"

    if [ "$script_type" = "dns-up" ]; then
        echo "setting DNS using resolvconf"
        local domains=""
        local i=1
        while :; do
            local domain_var=dns_search_domain_${i}
            [ -n "${!domain_var}" ] || break
            domains+="${!domain_var} "
            i=$((i+1))
        done
        {
            local i=1
            local maxns=3
            while [ "${i}" -le "${maxns}" ]; do
                local addr_var=dns_server_${n}_address_${i}
                [ -n "${!addr_var}" ] || break
                echo "nameserver ${!addr_var}"
                i=$((i+1))
            done
            [ -z "$domains" ] || echo "search $domains"
        } | /sbin/resolvconf -a "$dev"
    else
        echo "unsetting DNS using resolvconf"
        /sbin/resolvconf -d "$dev"
    fi

    return 0
}

function do_resolv_conf_file {
    conf=/etc/resolv.conf
    echo "dns-updown: do_resolv_conf_file: checking for ${conf}"
    test -e "$conf" || {
        echo "dns-updown: do_resolv_conf_file: skipping, ${conf} does not exist"
        exit 1
    }

    resolv_conf_compat_profile
    local n=$?
    echo "dns-updown: do_resolv_conf_file: selected server profile ${n}"

    if [ "$script_type" = "dns-up" ]; then
        echo "setting DNS using resolv.conf file"

        local addr1_var=dns_server_${n}_address_1
        local addr2_var=dns_server_${n}_address_2
        local addr3_var=dns_server_${n}_address_3
        local domains=""
        local i=1
        while :; do
            local domain_var=dns_search_domain_${i}
            [ -n "${!domain_var}" ] || break
            domains+="${!domain_var} "
            i=$((i+1))
        done

        local block
        block="$(
            echo "### openvpn ${dev} begin ###"
            echo "nameserver ${!addr1_var}"
            [ -z "${!addr2_var}" ] || echo "nameserver ${!addr2_var}"
            [ -z "${!addr3_var}" ] || echo "nameserver ${!addr3_var}"
            [ -z "$domains" ] || echo "search $domains"
            echo "### openvpn ${dev} end ###"
        )"

        echo "dns-updown: do_resolv_conf_file: inserting into ${conf}:"
        echo "$block"

        local tmp
        tmp="$(mktemp "${conf}.XXXXXX")" || return 1
        cp --attributes-only --preserve=all "$conf" "$tmp" \
            && { echo "$block"; cat "$conf"; } > "$tmp" \
            && mv -f "$tmp" "$conf" \
            || {
                rm -f "$tmp"
                return 1
            }
    else
        echo "unsetting DNS using resolv.conf file"
        sed -i "/### openvpn ${dev} begin ###/,/### openvpn ${dev} end ###/d" "$conf"
    fi

    return 0
}

echo "dns-updown: attempting DNS backends in order: systemd-resolved, resolvconf, resolv.conf file"
do_resolved || do_resolvconf || do_resolv_conf_file || {
    echo "setting DNS failed, no method succeeded"
    exit 1
}
echo "dns-updown: DNS configuration completed successfully"
`
)
