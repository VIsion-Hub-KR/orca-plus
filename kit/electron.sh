#!/bin/bash
# Electron 45.8.1 and 45.8.2 end the window's page process when a style is read while part of the page
# is skipped (electron/electron#56405). 45.8.0 has the same parts without that fault. Run in the source folder.
set -euo pipefail
from=$(node -p 'require("./package.json").devDependencies.electron')
case $from in 45.8.1|45.8.2) ;; *) echo "electron $from stays"; exit 0;; esac
to=45.8.0
sum='sha512-gbNQuhxd9nqOG43MJyKs2AXjFuPlDcD3mVQAz/k6/fKuwV0xvKl8J4bikC/+b483WCcH/uy+RXtgw6BJ0k/mTQ=='
old=${from//./\\.}
sed -i '' "s/\"electron\": \"$old\"/\"electron\": \"$to\"/" package.json
sed -i '' "s/electron@$old/electron@$to/g;s/electron: $old(/electron: $to(/g;s/specifier: $old\$/specifier: $to/;s/version: $old(supports-color/version: $to(supports-color/" pnpm-lock.yaml
sed -i '' "/^  electron@$to:\$/{n;s#integrity: [^}, ]*#integrity: $sum#;}" pnpm-lock.yaml
sed -i '' "s/electron: '$old'/electron: '$to'/" src/shared/node-runtime/node-runtime-pin.ts
if grep -n "electron.*$old" package.json pnpm-lock.yaml src/shared/node-runtime/node-runtime-pin.ts; then exit 1; fi
grep -Fq "$sum" pnpm-lock.yaml
echo "electron $from -> $to"
