#!/bin/bash
set -euo pipefail

export PATH=/usr/bin:/bin:/usr/sbin:/sbin
export LC_ALL=C
export MACOSX_DEPLOYMENT_TARGET=13.0
identity='Developer ID Application: Pritunl, Inc. (U22BLATN63)'
runtime_prefix=/Library/PrivilegedHelperTools/pritunl-client
m4_src=m4-1.4.21
autoconf_src=autoconf-2.72
automake_src=automake-1.16.5
libtool_src=libtool-2.4.7
lz4_src=lz4-1.11.1
lzo_src=lzo-2.10
openssl_src=openssl-3.5.10
pkcs11_src=pkcs11-helper-1.31.0
vpn_src=openvpn-2.7.10
bash_src=bash-5.2
wg_go_src=wireguard-go-0.0.20250522
wg_tools_src=wireguard-tools-1.0.20260223
go_archive=go1.27.4.darwin-arm64.tar.gz
executables=(openvpn bash wg wireguard-go)

die() { printf 'Error: %s\n' "$*" >&2; exit 1; }
log() { printf '\n==> %s\n' "$*"; }

fetch() {
    local name=$1 expected=$2 url=$3
    log "Downloading $name"
    (
        cd "$downloads"
        curl --fail --location --show-error --silent --retry 3 \
            --proto '=https' --proto-redir '=https' -o "$name.part" "$url"
        printf '%s  %s\n' "$expected" "$name.part" | shasum -a 256 -c -
        mv "$name.part" "$name"
    )
}

download_sources() {
    local gnu=https://ftp.gnu.org/gnu github=https://github.com
    local codeload=https://codeload.github.com/WireGuard
    fetch "$m4_src.tar.xz" \
        f25c6ab51548a73a75558742fb031e0625d6485fe5f9155949d6486a2408ab66 \
        "$gnu/m4/$m4_src.tar.xz"
    fetch "$autoconf_src.tar.gz" \
        afb181a76e1ee72832f6581c0eddf8df032b83e2e0239ef79ebedc4467d92d6e \
        "$gnu/autoconf/$autoconf_src.tar.gz"
    fetch "$automake_src.tar.xz" \
        f01d58cd6d9d77fbdca9eb4bbd5ead1988228fdb73d6f7a201f5f8d6b118b469 \
        "$gnu/automake/$automake_src.tar.xz"
    fetch "$libtool_src.tar.xz" \
        4f7f217f057ce655ff22559ad221a0fd8ef84ad1fc5fcb6990cecc333aa1635d \
        "$gnu/libtool/$libtool_src.tar.xz"
    fetch "$lz4_src.tar.gz" \
        683fed08a844ad012196381e40badf80c0bbe4962959761416d41c9e67d77ec7 \
        "$github/lz4/lz4/archive/refs/tags/v${lz4_src#lz4-}.tar.gz"
    fetch "$lzo_src.tar.gz" \
        c0f892943208266f9b6543b3ae308fab6284c5c90e627931446fb49b4221a072 \
        "https://www.oberhumer.com/opensource/lzo/download/$lzo_src.tar.gz"
    fetch "$openssl_src.tar.gz" \
        809c73022dfbda5dc7c6c6908cb838d59cbbace61c02f4e6b5cbf0b3c456ca03 \
        "$github/openssl/openssl/releases/download/$openssl_src/$openssl_src.tar.gz"
    fetch "$pkcs11_src.tar.bz2" \
        46f0067bccd7be2c28f88b8bca775172b9e52fb6fc1280b44ca8bb831433fef9 \
        "$github/OpenSC/pkcs11-helper/releases/download/$pkcs11_src/$pkcs11_src.tar.bz2"
    fetch "$vpn_src.tar.gz" \
        0584613ade97a5ab67bf3e7b99feaaf6a70d50f8a2600a66cc32ed2458d64d63 \
        "$github/OpenVPN/openvpn/releases/download/v${vpn_src#openvpn-}/$vpn_src.tar.gz"
    fetch "$bash_src.tar.gz" \
        a139c166df7ff4471c5e0733051642ee5556c1cc8a4a78f145583c5c81ab32fb \
        "$gnu/bash/$bash_src.tar.gz"
    fetch "$wg_go_src.tar.gz" \
        70d0448d289a691978920f615c687864c3d7b0379d6f974e4f3590487dff35f7 \
        "$codeload/wireguard-go/tar.gz/refs/tags/${wg_go_src#wireguard-go-}"
    fetch "$wg_tools_src.tar.gz" \
        859f8af03702db5e5c43f8ece77f5ebef40a2f4627c3e03997a031d4940ea9bc \
        "$codeload/wireguard-tools/tar.gz/refs/tags/v${wg_tools_src#wireguard-tools-}"
    fetch "$go_archive" \
        91a44a2b8a716600ad94a4f143e156116620db8828086a6e3602291be9bd0bb4 \
        "https://go.dev/dl/$go_archive"
}

prepare_wg_quick() (
    log "Patching Darwin wg-quick"
    cd "$work"
    tar -xOf "$downloads/$wg_tools_src.tar.gz" \
        "$wg_tools_src/src/wg-quick/darwin.bash" > wg-quick
    patch -f -F 0 wg-quick <<'WG_QUICK_PATCH'
--- wg-quick
+++ wg-quick
@@ -41,7 +41,7 @@

 [[ ${BASH_VERSINFO[0]} -ge 4 ]] || die "Version mismatch: bash ${BASH_VERSINFO[0]} detected, when bash 4+ required"

-CONFIG_SEARCH_PATHS=( /etc/wireguard /usr/local/etc/wireguard )
+CONFIG_SEARCH_PATHS=( /etc/wireguard )

 parse_options() {
 	local interface_section=0 line key value stripped path v
@@ -62,7 +62,6 @@
 		stripped="${line%%\#*}"
 		key="${stripped%%=*}"; key="${key##*([[:space:]])}"; key="${key%%*([[:space:]])}"
 		value="${stripped#*=}"; value="${value##*([[:space:]])}"; value="${value%%*([[:space:]])}"
-		unstripped_value="${line#*=}"; unstripped_value="${unstripped_value##*([[:space:]])}"; unstripped_value="${unstripped_value%%*([[:space:]])}"
 		[[ $key == "["* ]] && interface_section=0
 		[[ $key == "[Interface]" ]] && interface_section=1
 		if [[ $interface_section -eq 1 ]]; then
@@ -73,10 +72,10 @@
 				[[ $v =~ (^[0-9.]+$)|(^.*:.*$) ]] && DNS+=( $v ) || DNS_SEARCH+=( $v )
 			done; continue ;;
 			Table) TABLE="$value"; continue ;;
-			PreUp) PRE_UP+=( "$unstripped_value" ); continue ;;
-			PreDown) PRE_DOWN+=( "$unstripped_value" ); continue ;;
-			PostUp) POST_UP+=( "$unstripped_value" ); continue ;;
-			PostDown) POST_DOWN+=( "$unstripped_value" ); continue ;;
+			PreUp) PRE_UP+=( "$value" ); continue ;;
+			PreDown) PRE_DOWN+=( "$value" ); continue ;;
+			PostUp) POST_UP+=( "$value" ); continue ;;
+			PostDown) POST_DOWN+=( "$value" ); continue ;;
 			SaveConfig) read_bool SAVE_CONFIG "$value"; continue ;;
 			esac
 		fi
@@ -370,7 +369,7 @@
 }

 set_config() {
-	cmd wg addconf "$REAL_INTERFACE" <(echo "$WG_CONFIG")
+	cmd wg setconf "$REAL_INTERFACE" <(echo "$WG_CONFIG")
 }

 save_config() {
@@ -453,8 +452,8 @@
 	local i
 	get_real_interface && die "\`$INTERFACE' already exists as \`$REAL_INTERFACE'"
 	trap 'del_if; del_routes; exit' INT TERM EXIT
-	add_if
 	execute_hooks "${PRE_UP[@]}"
+	add_if
 	set_config
 	for i in "${ADDRESSES[@]}"; do
 		add_addr "$i"
WG_QUICK_PATCH
    printf '%s  wg-quick\n' \
        04d707472a214045a9dd6f302695c005b8315fa4c49007ad39aa4afe2a8c6160 \
        | shasum -a 256 -c -
)

compiler_flags() {
    local flags="-arch $1 -mmacosx-version-min=$MACOSX_DEPLOYMENT_TARGET"
    export PATH="$work/tools/bin:/usr/bin:/bin:/usr/sbin:/sbin"
    export CC=/usr/bin/clang CXX=/usr/bin/clang++
    export CFLAGS="-O2 $flags" CXXFLAGS="-O2 $flags"
    export CPPFLAGS="$flags" LDFLAGS="$flags"
    unset CPATH LIBRARY_PATH C_INCLUDE_PATH CPLUS_INCLUDE_PATH CONFIG_SITE
    unset MAKEFLAGS MFLAGS ARCHFLAGS OPENSSL_LOCAL_CONFIG_DIR
}

build_host_tools() (
    compiler_flags arm64
    mkdir -p "$work/host-src"
    cd "$work/host-src"
    local archive dir
    local opts=()
    for archive in "$m4_src.tar.xz" "$autoconf_src.tar.gz" \
            "$automake_src.tar.xz" "$libtool_src.tar.xz"; do
        dir=${archive%.tar.*}
        log "Building $dir for the build host"
        tar xf "$downloads/$archive"
        (
            cd "$dir"
            opts=(--prefix="$work/tools")
            if [[ $dir == "$libtool_src" ]]; then
                opts+=(--program-prefix=g)
            fi
            ./configure "${opts[@]}"
            make -j"$JOBS"
            make install
        )
    done
)

build_slice() (
    local arch=$1 host_cpu ssl_target name archive darwin
    darwin="apple-darwin$(uname -r)"
    local root="$work/$arch" dest="$work/$arch/stage"
    local deps="$dest$runtime_prefix" bin="$root/bin"
    case $arch in
        arm64)  host_cpu=aarch64; ssl_target=darwin64-arm64-cc; GOARCH=arm64 ;;
        x86_64) host_cpu=x86_64;  ssl_target=darwin64-x86_64-cc; GOARCH=amd64 ;;
        *) die "Unexpected architecture: $arch" ;;
    esac
    local config=(--build="aarch64-$darwin" --host="$host_cpu-$darwin"
                  --prefix="$runtime_prefix")

    compiler_flags "$arch"
    export PKG_CONFIG_PATH='' PKG_CONFIG_LIBDIR="$deps/lib/pkgconfig"
    mkdir -p "$root/src" "$bin"
    cd "$root/src"
    for archive in "$lz4_src.tar.gz" "$lzo_src.tar.gz" "$openssl_src.tar.gz" \
            "$pkcs11_src.tar.bz2" "$vpn_src.tar.gz" "$bash_src.tar.gz" \
            "$wg_tools_src.tar.gz" "$wg_go_src.tar.gz"; do
        tar xf "$downloads/$archive"
    done

    log "$arch: LZ4 and LZO"
    make -C "$lz4_src/lib" -j"$JOBS" liblz4.a
    (
        cd "$lzo_src"
        ./configure "${config[@]}" --disable-dependency-tracking \
            --enable-static --disable-shared
        make -j"$JOBS"
        if [[ $arch == arm64 ]]; then
            make check
        fi
        make DESTDIR="$dest" install
    )

    log "$arch: OpenSSL"
    (
        cd "$openssl_src"
        /usr/bin/perl ./Configure "$ssl_target" enable-ec_nistp_64_gcc_128 \
            no-ssl3 no-ssl3-method no-zlib no-shared --libdir=lib \
            --prefix="$runtime_prefix" --openssldir=etc/openssl@3
        if [[ $arch == arm64 ]]; then
            make -j"$JOBS"
            make test
        fi
        make -j"$JOBS" DESTDIR="$dest" install_dev
    )

    export OPENSSL_CFLAGS="-I$deps/include"
    export OPENSSL_LIBS="-L$deps/lib -lssl -lcrypto"
    log "$arch: pkcs11-helper"
    (
        cd "$pkcs11_src"
        ./configure "${config[@]}" --disable-debug --disable-dependency-tracking \
            --disable-threading --disable-slotevent --disable-crypto-engine-gnutls \
            --disable-crypto-engine-nss --disable-crypto-engine-mbedtls \
            --enable-static --disable-shared
        make -j"$JOBS"
        make DESTDIR="$dest" install
    )

    log "$arch: OpenVPN"
    (
        cd "$vpn_src"
        export OPENSSL_LIBS="$deps/lib/libssl.a $deps/lib/libcrypto.a"
        export PKCS11_HELPER_CFLAGS="-I$deps/include"
        export PKCS11_HELPER_LIBS="$deps/lib/libpkcs11-helper.a"
        export LZO_CFLAGS="-I$deps/include" LZO_LIBS="$deps/lib/liblzo2.a"
        ./configure "${config[@]}" --disable-debug --disable-dependency-tracking \
            --disable-silent-rules --disable-management --disable-plugins \
            --disable-plugin-auth-pam --disable-plugin-down-root --disable-lz4 \
            --enable-lzo --with-crypto-library=openssl --enable-pkcs11 \
            --enable-static --disable-shared
        make -j"$JOBS"
        install -m 755 src/openvpn/openvpn "$bin/openvpn"
    )

    log "$arch: Bash and WireGuard tools"
    (
        cd "$bash_src"
        if [[ $arch == x86_64 ]]; then
            export CC_FOR_BUILD=/usr/bin/clang CFLAGS_FOR_BUILD='-O2 -arch arm64'
            export CPPFLAGS_FOR_BUILD='-arch arm64' LDFLAGS_FOR_BUILD='-arch arm64'
            local probes='getcwd_malloc|printf_a_format|sys_named_pipes|wexitstatus_offset'
            grep -E "^bash_cv_($probes)=" "$work/arm64/src/$bash_src/config.log" \
                > darwin.site
            export CONFIG_SITE="$PWD/darwin.site"
        fi
        ./configure "${config[@]}"
        make -j"$JOBS"
        install -m 755 bash "$bin/bash"
    )
    make -C "$wg_tools_src/src" -j"$JOBS" WITH_WGQUICK=yes wg
    install -m 755 "$wg_tools_src/src/wg" "$bin/wg"

    log "$arch: wireguard-go"
    (
        cd "$wg_go_src"
        export GOOS=darwin GOARCH CGO_ENABLED=1 GOTOOLCHAIN=local
        export GOROOT="$work/go" GOPATH="$work/gopath" GOCACHE="$work/gocache"
        export GOENV=off GOWORK=off GOFLAGS=-modcacherw
        export CGO_CFLAGS="$CFLAGS" CGO_LDFLAGS="$LDFLAGS"
        "$GOROOT/bin/go" build -mod=readonly -trimpath -buildvcs=false \
            -ldflags=-linkmode=external -o "$bin/wireguard-go" .
    )

    for name in "${executables[@]}"; do
        [[ $(lipo -archs "$bin/$name") == "$arch" ]] ||
            die "$bin/$name does not contain the expected $arch slice"
        otool -L "$bin/$name" | awk '
            /^[[:space:]]/ && $1 !~ /^\/(usr\/lib|System\/Library)\// {
                print "Unexpected runtime dependency:", $0 > "/dev/stderr"
                bad = 1
            }
            END { exit bad }
        ' || die "Checking runtime dependencies of $arch $name failed"
        otool -l "$bin/$name" | awk '
            $1 == "cmd" { cmd = $2 }
            (cmd == "LC_BUILD_VERSION" && $1 == "minos") ||
            (cmd == "LC_VERSION_MIN_MACOSX" && $1 == "version") {
                print "Minimum macOS:", $2
                found = 1
                if ($2 !~ /^13\.0(\.0)?$/) bad = 1
            }
            END { exit (!found || bad) }
        ' || die "$arch $name does not target macOS 13.0"
    done
)

sign_and_publish() {
    local name archs
    for name in "${executables[@]}"; do
        lipo -create "$work/arm64/bin/$name" "$work/x86_64/bin/$name" \
            -output "$stage/$name"
        archs=$(lipo -archs "$stage/$name" | awk '{$1 = $1; print}')
        case "$archs" in
            'arm64 x86_64'|'x86_64 arm64') ;;
            *) die "$name: expected arm64 and x86_64, found '$archs'" ;;
        esac
        codesign --force --timestamp --options=runtime --sign "$identity" \
            "$stage/$name"
        codesign --verify --strict --all-architectures --verbose=2 "$stage/$name"
    done
    install -m 755 "$work/wg-quick" "$stage/wg-quick"
    codesign --force --timestamp --sign "$identity" "$stage/wg-quick"
    codesign --verify --strict --verbose=2 "$stage/wg-quick"
    cmp "$work/wg-quick" "$stage/wg-quick"

    log "Testing the signed arm64 executables"
    for name in "${executables[@]}"; do
        /usr/bin/arch -arm64 "$stage/$name" --version
    done
    /usr/bin/arch -arm64 "$stage/bash" "$stage/wg-quick" --help \
        >/dev/null 2>&1 || die "arm64 wg-quick --help failed"
    for name in "${executables[@]}" wg-quick; do
        mv -f "$stage/$name" "$out/$name"
    done
    log "Signed outputs in $out"
    for name in "${executables[@]}"; do lipo -info "$out/$name"; done
    codesign --verify --strict --verbose=2 "$out/wg-quick"
}

cleanup() {
    local status=$?
    if [[ -n $stage ]]; then rm -rf "$stage"; fi
    if (( status == 0 )); then
        rm -rf "$work"
    else
        printf 'Build failed. Sources and logs retained in %s\n' "$work" >&2
    fi
}

main() {
    [[ $# -le 1 && ${1:-} != -* ]] || die "Usage: $0 [output-directory]"
    [[ $(uname -s) == Darwin ]] || die "Run on an Apple Silicon Mac."
    if [[ $(uname -m) != arm64 ]]; then
        /usr/bin/arch -arm64 /usr/bin/true 2>/dev/null ||
            die "This build requires an Apple Silicon Mac."
        exec /usr/bin/arch -arm64 /bin/bash "$0" "$@"
    fi
    xcrun --find clang >/dev/null || die "Install Xcode Command Line Tools."
    SDKROOT=$(xcrun --sdk macosx --show-sdk-path)
    JOBS=${JOBS:-$(sysctl -n hw.ncpu)}
    export SDKROOT JOBS
    [[ $JOBS =~ ^[1-9][0-9]*$ ]] || die "JOBS must be a positive integer."
    security find-identity -v -p codesigning | grep -F "\"$identity\"" >/dev/null ||
        die "Missing valid signing identity and private key: $identity"

    local name
    out=${1:-dist-macos}
    mkdir -p "$out"
    out=$(cd "$out" && pwd -P)
    for name in "${executables[@]}" wg-quick; do
        [[ ! -d $out/$name ]] || die "Output is a directory: $out/$name"
    done

    work=$(mktemp -d /tmp/pritunl-vpn.XXXXXXXX)
    stage=
    trap cleanup EXIT
    trap 'exit 130' INT
    trap 'exit 143' TERM
    stage=$(mktemp -d "$out/.pritunl-vpn.XXXXXXXX")
    downloads="$work/downloads"
    mkdir "$downloads"
    download_sources
    prepare_wg_quick
    tar xf "$downloads/$go_archive" -C "$work"
    build_host_tools

    build_slice arm64
    build_slice x86_64
    sign_and_publish
}

if [[ ${BASH_SOURCE[0]} == "$0" ]]; then main "$@"; fi
