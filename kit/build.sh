#!/bin/bash
set -euo pipefail
umask 077
v=$1
kit=$2
root=$PWD
export ORCA_BACKGROUND_LAUNCH=1 CSC_IDENTITY_AUTO_DISCOVERY=false GIT_TERMINAL_PROMPT=0 GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
# Compiled tools would otherwise carry this account's folder names.
export RUSTFLAGS="--remap-path-prefix=$HOME=/home --remap-path-prefix=$root=/build"
export ORCA_LOCAL_BUILD_VERSION="$v-local.zoom.35" CI=1
unset NODE_OPTIONS GH_TOKEN GITHUB_TOKEN
step(){ echo "== $* $(date +%T)"; }
# The official app supplies the remote-server parts, so its version has to match. Known before the long build.
official="${ORCA_OFFICIAL_APP:-/Applications/Orca.app}"
test "$(plutil -extract CFBundleShortVersionString raw "$official/Contents/Info.plist")" = "$v"
step source
git -c advice.detachedHead=false clone --quiet --depth=1 --single-branch --branch "v$v" https://github.com/stablyai/orca.git source
cd source
export ORCA_BUILD_COMMIT="$(git rev-parse HEAD)"
test "$(git rev-parse "refs/tags/v$v^{commit}")" = "$ORCA_BUILD_COMMIT"
test "$(node -p 'require("./package.json").version')" = "$v"
echo "$ORCA_BUILD_COMMIT" > ../source.sha
git remote remove origin
git switch -qc feat/local-widths
# The patches fit this version as they are; on another one git merges them against it.
base=1.4.324 base_commit=d785a30f152398afcc3be6f59f7c3c41b3a38d4c
for name in layout-zoom plus-control finished-glow question-text windows-keys own-updates windows-id question-width question-scrollback dock-window expand-width blank-click instant-width new-pane-zoom; do
  step "$name"
  if git apply --check "$kit/$name.patch"; then
    git apply --index "$kit/$name.patch"
  else
    git fetch --quiet --no-tags --depth=1 https://github.com/stablyai/orca.git "refs/tags/v$base"
    test "$(git rev-parse 'FETCH_HEAD^{commit}')" = "$base_commit"
    git apply --3way --index "$kit/$name.patch"
  fi
done
git diff --cached --check
step electron
bash "$kit/electron.sh"
# Orca names the Rust it needs; an older one stops at the packaging, after every test.
if command -v rustup >/dev/null; then
  RUSTUP_TOOLCHAIN=$(sed -n 's/^channel = "\(.*\)"$/\1/p' native/rust-toolchain.toml)
  test -n "$RUSTUP_TOOLCHAIN"
  export RUSTUP_TOOLCHAIN
  step "rust $RUSTUP_TOOLCHAIN"
  rustup toolchain install "$RUSTUP_TOOLCHAIN" --profile minimal --no-self-update
fi
cp "$kit/PretendardVariable.woff2" src/renderer/src/assets/fonts/
export ORCA_COMPUTER_MACOS_BUNDLE_ID=com.visionhub.orca-widths.computer-use
swift test -j 3 --package-path native/computer-use-macos --filter 'OrcaPlusHostTests|AgentPeerSigningPolicyTests'

git diff --check
cp "$kit"/*.cjs "$kit"/*.ts "$root/"
# Give a loaded Mac time to create the hidden test windows.
sed -i '' 's/i<160/i<400/;s/55000/95000/;s/85000/125000/' "$root/overlap.cjs" "$root/multi-window.cjs" "$root/chords.cjs" "$root/cycle.cjs" "$root/finished.cjs" "$root/question.cjs" "$root/dock.cjs" "$root/expand.cjs" "$root/blank.cjs" "$root/newpane.cjs"
step dependencies
pnpm install --frozen-lockfile --ignore-scripts
if [[ "$(bun --version)" == "$(cat config/.bun-version)" ]]; then
  cp -c "$(command -v bun)" node_modules/bun/bin/pinned
  mv -f node_modules/bun/bin/pinned node_modules/bun/bin/bun.exe
else
  (cd node_modules/bun && node install.js)
fi
(cd mobile && pnpm install --frozen-lockfile --ignore-scripts && pnpm run postinstall)
step native
pnpm build:packages
pnpm build:native
pnpm ensure:electron-runtime
node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --use-mock-keychain "$root/electron-check.cjs"
pnpm build:wsl-guest
node config/scripts/cli-build/build-cli.mjs
node config/scripts/cli-build/verify-cli-bin.mjs --fix-executable --fix-package-json
pnpm build:mobile-web
step typecheck
# macOS checks a new binary on its first run; on a busy Mac that outlasts the typecheck's 2s probe.
for _ in 1 2 3; do node_modules/bun/bin/bun.exe --version; done
pnpm tc:web & web=$!
pnpm tc:node
wait "$web"
step fixture
node_modules/.bin/electron-vite build --mode e2e
mkdir ../fixture
cp -cR out ../fixture/out
cp package.json ../fixture/
for i in node_modules resources config src; do ln -s "$PWD/$i" "../fixture/$i"; done
(cd .. && bun parked.ts && bun layout.ts && bun keys.ts && bun narrow.ts && bun dock.ts && bun newpane.ts)
# Each test has its own copy of the app and its own home, so three run at a time; more would starve each other of time.
run_test(){
 local testname=$1 start code p fix="$root/fixture-$1"
 cp -cR ../fixture "$fix"
 printf '\nrequire("../../../%s.cjs");\n' "$testname" >> "$fix/out/main/index.js"
 for start in 1 2 3; do
 step "$testname"
 p=$(mktemp -d /tmp/ow-test.XXXXXXXX)
 mkdir -p "$p/home/sample"
 git -C "$p/home/sample" init -q
 git -C "$p/home/sample" -c user.name=Fixture -c user.email=fixture@example.invalid commit --allow-empty -qm fixture
 bun -e "import { getE2ECompletedOnboardingProfile } from './tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile';const p=getE2ECompletedOnboardingProfile();p.settings.telemetry.optedIn=false;console.log(JSON.stringify(p))" > "$p/orca-data.json"
 (cd "$fix" && env -i PATH="$PATH" SHELL=/bin/zsh TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 HOME="$p/home" USERPROFILE="$p/home" ORCA_E2E_USER_DATA_DIR="$p" ORCA_E2E_HOME_DIR="$p/home" ORCA_DISABLE_MACOS_LOGIN_SHELL=1 NODE_ENV=development ORCA_E2E_HEADLESS=1 ORCA_BACKGROUND_LAUNCH=1 node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --password-store=basic --use-mock-keychain "$PWD" -ApplePersistenceIgnoreState YES) > "../$testname.log" 2>&1 && code=0 || code=$?
 echo "$p" >> ../test-homes
 # On a busy Mac the first window may not open in time; nothing was tested then. Any other failure counts.
 if ! grep -q '^TEST_FAIL Error: window$' "../$testname.log"; then break; fi
 echo "$testname: window did not open ($start)"
 sleep 10
 done
 echo "$code" > "../$testname.code"
}
for group in "overlap multi-window chords" "cycle finished question" "dock expand blank" newpane; do
 for testname in $group; do run_test "$testname" & done
 wait
 # A test app's terminal helpers outlive it; left running they fill the Mac's terminal limit.
 pkill -f "$root/source/node_modules/.*lectron" || true
done
# A test app's last helper may still write in its home while it ends; then the folder is not empty for a moment.
while read -r p; do
 for try in 1 2 3 4 5 6 7 8 9 10; do
  if /bin/rm -rf "${p:?}"; then break; fi
  test "$try" -lt 10
  sleep 1
 done
done < ../test-homes
for testname in overlap multi-window chords cycle finished question dock expand blank newpane; do
 test "$(cat "../$testname.code")" = 0
 grep '^TEST_PASS ' "../$testname.log"
 if grep -q 'TEST_FAIL' "../$testname.log"; then exit 1; fi
done
step production
node_modules/.bin/electron-vite build
pnpm build:web-from-renderer:manifest
node_modules/.bin/electron-builder --config "$root/local-mac-builder.cjs" --mac --arm64 --dir --publish never -c.directories.output="$root/dist"
cd ..
node include-template.cjs --install
app="dist/mac-arm64/Orca+.app"
cp source/LICENSE "$app/Contents/Resources/LICENSE-Orca.txt"
cp "$kit/PretendardVariable-LICENSE.txt" "$app/Contents/Resources/LICENSE-Pretendard.txt"
/bin/bash "$kit/sign.sh" "$app"
codesign --verify --deep --strict "$app"
test "$(plutil -extract CFBundleIdentifier raw "$app/Contents/Resources/Orca Computer Use.app/Contents/Info.plist")" = "$ORCA_COMPUTER_MACOS_BUNDLE_ID"
grep -Fq 'ELECTRON="$CONTENTS/MacOS/Orca+"' "$app/Contents/Resources/bin/orca"
step verified
