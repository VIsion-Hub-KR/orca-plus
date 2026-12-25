#!/bin/bash
# Signs every Orca+ build with one fixed certificate, so macOS treats a new build as the same app.
#   sign.sh setup       create the certificate once
#   sign.sh <app>       sign an app; without a certificate it stays ad hoc
# The key lives in its own keychain. The login keychain, its search list and trust settings are not touched.
set -euo pipefail
umask 077
dir="${ORCA_PLUS_SIGNING:-$HOME/.local/share/orca-widths-updater/signing}"
keychain="$dir/orca-plus.keychain-db"
if [[ "${1:?setup or an app path}" = setup ]]; then
  if [[ -e "$dir" ]]; then echo "already exists: $dir"; exit 1; fi
  mkdir -p "$dir/home/Library/Preferences"
  work=$(mktemp -d "$dir/new.XXXXXXXX")
  trap '/bin/rm -rf "${work:?}"' EXIT
  /usr/bin/openssl rand -hex 32 > "$dir/password"
  /usr/bin/openssl rand -hex 32 > "$work/p12"
  printf '%s\n' '[req]' distinguished_name=dn x509_extensions=x prompt=no '[dn]' 'CN=Orca+ Local Signing' \
    '[x]' basicConstraints=critical,CA:FALSE keyUsage=critical,digitalSignature extendedKeyUsage=critical,codeSigning > "$work/cnf"
  /usr/bin/openssl req -new -newkey rsa:3072 -nodes -x509 -sha256 -days 7300 -config "$work/cnf" -keyout "$work/key" -out "$dir/certificate.pem" 2>/dev/null
  /usr/bin/openssl pkcs12 -export -inkey "$work/key" -in "$dir/certificate.pem" -name 'Orca+ Local Signing' -out "$work/id.p12" -passout "file:$work/p12"
  security create-keychain -p "$(cat "$dir/password")" "$keychain"
  security set-keychain-settings "$keychain"
  security import "$work/id.p12" -k "$keychain" -P "$(cat "$work/p12")" -T /usr/bin/codesign
  security set-key-partition-list -S apple-tool:,apple:,codesign: -s -k "$(cat "$dir/password")" "$keychain" > /dev/null
  # Only commands run with this home look in the separate keychain.
  HOME="$dir/home" security list-keychains -d user -s "$keychain"
  /usr/bin/openssl x509 -in "$dir/certificate.pem" -noout -fingerprint -sha1 | sed 's/.*=//;s/://g' | tr 'A-F' 'a-f' > "$dir/leaf"
  echo "created: $(cat "$dir/leaf")"
  exit
fi
app=$1
if [[ ! -e "$dir/leaf" ]]; then
  echo "no fixed certificate; signing ad hoc"
  codesign -f -s - --deep "$app"
  exit
fi
leaf=$(cat "$dir/leaf")
security unlock-keychain -p "$(cat "$dir/password")" "$keychain"
sign(){ HOME="$dir/home" codesign -f -s "$leaf" --timestamp=none "$@"; }
res="$app/Contents/Resources"
# --deep does not reach these. The tools get a fixed name; the default one changes with every build.
sign -i com.visionhub.orca-widths.terminal-host "$res/bin/orca-terminal-host"
sign -i com.visionhub.orca-widths.sidecar "$res/bin/orca-sidecar"
sign --deep --preserve-metadata=identifier,entitlements "$res/Orca Computer Use.app" "$res/Orca Menu Bar.app"
sign --deep "$app"
# From 1.4.322 the terminal host inside Orca Agents carries the app's own name, as in the official app. --deep names
# it after its file, so it is signed after that, and the two apps around it are sealed again.
agents="$app/Contents/Helpers/Orca Agents.app"
sign -i com.visionhub.orca-widths "$agents/Contents/MacOS/orca-terminal-host"
sign "$agents"
sign "$app"
