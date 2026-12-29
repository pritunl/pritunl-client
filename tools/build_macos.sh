#!/bin/bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
if [[ ! -f client/package.json || ! -f service_macos/device_auth.swift ||
      ! -f wireguard_macos/wg-quick || ! -f resources_macos/distribution.xml ]]; then
    echo "Run this script from the tools directory of a pritunl-client checkout." >&2
    exit 1
fi

APP_IDENTITY='Developer ID Application: Pritunl, Inc. (U22BLATN63)'
INSTALLER_IDENTITY='Developer ID Installer: Pritunl, Inc. (U22BLATN63)'
NOTARY_PROFILE='Pritunl'

sign_binary() {
    codesign --force --timestamp --options=runtime -s "$APP_IDENTITY" "$1"
    codesign --verify --strict --all-architectures "$1"
}

rm -rf build
mkdir -p build/resources
go clean -cache

node -e "fs=require('fs');f='client/package.json';c=fs.readFileSync(f,'utf8');fs.writeFileSync(f,c.replace(/,\s*\"scripts\": \{[^}]*\}/,''))"
APP_VER=$(node -p "require('./client/package.json').version")
export APP_VER

# Service
cd service
go get
GOOS=darwin GOARCH=amd64 go build -v -o service_x86_64
GOOS=darwin GOARCH=arm64 go build -v -o service_arm64
lipo -create -output service service_x86_64 service_arm64
rm -f service_x86_64 service_arm64
cd ..
cp service/service build/resources/pritunl-service
sign_binary build/resources/pritunl-service

# CLI
cd cli
go get
GOOS=darwin GOARCH=amd64 go build -v -o cli_x86_64
GOOS=darwin GOARCH=arm64 go build -v -o cli_arm64
lipo -create -output cli cli_x86_64 cli_arm64
rm -f cli_x86_64 cli_arm64
cd ..
cp cli/cli build/resources/pritunl-client
sign_binary build/resources/pritunl-client

# Device Authentication
cd service_macos
rm -f "Pritunl Device Authentication"
SDK=$(xcrun --show-sdk-path --sdk macosx)
for arch in arm64 x86_64; do
    swiftc -sdk "$SDK" -target "$arch-apple-macos13" \
        -framework CryptoKit -framework LocalAuthentication \
        -framework Security -framework Foundation device_auth.swift \
        -o "Pritunl Device Authentication_$arch"
done
lipo -create -output "Pritunl Device Authentication" \
    "Pritunl Device Authentication_arm64" "Pritunl Device Authentication_x86_64"
rm -f "Pritunl Device Authentication_arm64" "Pritunl Device Authentication_x86_64"
cp "Pritunl Device Authentication" "../build/resources/Pritunl Device Authentication"
sign_binary "../build/resources/Pritunl Device Authentication"

# Service helper
rm -f pritunl-service-helper
for arch in arm64 x86_64; do
    swiftc -sdk "$SDK" -target "$arch-apple-macos13" \
        -framework ServiceManagement -framework Foundation service_helper.swift \
        -o "pritunl-service-helper_$arch"
done
lipo -create -output pritunl-service-helper \
    pritunl-service-helper_arm64 pritunl-service-helper_x86_64
rm -f pritunl-service-helper_arm64 pritunl-service-helper_x86_64
cp pritunl-service-helper ../build/resources/pritunl-service-helper
sign_binary ../build/resources/pritunl-service-helper
cd ..

# OpenVPN and WireGuard
cp openvpn_macos/openvpn build/resources/pritunl-openvpn
sign_binary build/resources/pritunl-openvpn
for f in bash wg wireguard-go; do
    cp "wireguard_macos/$f" "build/resources/$f"
    sign_binary "build/resources/$f"
done
# The signed installer covers the script. Standalone script signatures use xattrs.
cp wireguard_macos/wg-quick build/resources/wg-quick

# Pritunl
mkdir -p build/macos/Applications
cd client
npm install
./node_modules/.bin/electron-rebuild
node package.js

cd ..
mv build/macos/Applications/Pritunl-darwin-universal/Pritunl.app build/macos/Applications/
rm -rf build/macos/Applications/Pritunl-darwin-universal
sleep 3
npx @electron/fuses read --app build/macos/Applications/Pritunl.app

# Service daemon
mkdir -p build/macos/Library/LaunchDaemons
cp service_macos/com.pritunl.service.plist build/macos/Library/LaunchDaemons

HELPER_DIR=build/macos/Library/PrivilegedHelperTools/pritunl-client
HELPERS=(pritunl-service pritunl-openvpn bash wg wg-quick wireguard-go)
mkdir -p "$HELPER_DIR"
for f in "${HELPERS[@]}"; do
    cp "build/resources/$f" "$HELPER_DIR/$f"
    chmod 0755 "$HELPER_DIR/$f"
done
chmod 0755 build/macos/Library/PrivilegedHelperTools "$HELPER_DIR"

# Package
find build/macos -type f -exec xattr -c {} +
for f in resources_macos/scripts/postinstall resources_macos/scripts/preinstall; do
    xattr -c "$f"
    chmod +x "$f"
done

# Check the actual payload after copying and clearing extended attributes.
cd build
pkgbuild --analyze --root macos component.plist
plutil -convert xml1 component.plist
perl -0777 -pi -e 's#(<key>BundleIsRelocatable</key>\s*)<true/>#${1}<false/>#g' component.plist
if grep -A1 BundleIsRelocatable component.plist | grep '<true/>' >/dev/null; then
    echo "component.plist still has relocatable bundles" >&2
    exit 1
fi
pkgbuild --root macos --component-plist component.plist \
    --scripts ../resources_macos/scripts --sign "$INSTALLER_IDENTITY" \
    --identifier com.pritunl.pkg.Pritunl --version "$APP_VER" \
    --ownership recommended --install-location / Build.pkg

# Verify the helper directories and every expected file in the package BOM.
mkdir pkg_check
xar -xf Build.pkg -C pkg_check
lsbom -p fMUG pkg_check/Bom > pkg_check/bom.txt
helper_root=./Library/PrivilegedHelperTools
helper_dir="$helper_root/pritunl-client"
awk -F '\t' -v OFS='\t' -v root="$helper_root" '$1 == root || index($1, root "/") == 1 { sub(/ +$/, "", $2); print }' \
    pkg_check/bom.txt > pkg_check/helpers.txt
cat pkg_check/helpers.txt
{
    printf '%s\tdrwxr-xr-x\troot\twheel\n' "$helper_root" "$helper_dir"
    for f in "${HELPERS[@]}"; do
        printf '%s\t-rwxr-xr-x\troot\twheel\n' "$helper_dir/$f"
    done
} | LC_ALL=C sort > pkg_check/expected.txt
LC_ALL=C sort pkg_check/helpers.txt > pkg_check/actual.txt
if ! diff -u pkg_check/expected.txt pkg_check/actual.txt; then
    echo "Unexpected helper files, permissions or ownership in Build.pkg" >&2
    exit 1
fi
rm -rf pkg_check

productbuild --resources ../resources_macos --distribution ../resources_macos/distribution.xml \
    --sign "$INSTALLER_IDENTITY" --version "$APP_VER" Pritunl.pkg
rm -f Build.pkg

# Wait for this submission. Keep the response for troubleshooting.
if ! xcrun notarytool submit Pritunl.pkg --keychain-profile "$NOTARY_PROFILE" \
        --wait --output-format json > notary-result.json; then
    cat notary-result.json >&2
    echo "Notarization failed. See build/notary-result.json." >&2
    exit 1
fi
cat notary-result.json
status=$(plutil -extract status raw -expect string -o - notary-result.json)
if [[ "$status" != Accepted ]]; then
    echo "Notarization returned '$status'. No distribution ZIP was created." >&2
    exit 1
fi

xcrun stapler staple Pritunl.pkg
xcrun stapler validate Pritunl.pkg
pkgutil --check-signature Pritunl.pkg
zip Pritunl.pkg.zip Pritunl.pkg
