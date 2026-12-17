#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../ios"
device="$(xcrun simctl list devices available --json | python3 -c '
import json, sys
devices = [d for rows in json.load(sys.stdin)["devices"].values() for d in rows if d["name"] == "Veil iPhone 16 Pro Max" and d["deviceTypeIdentifier"].endswith(".iPhone-16-Pro-Max")]
if len(devices) != 1: sys.exit("Configure exactly one Veil iPhone 16 Pro Max simulator in Xcode.")
print(devices[0]["udid"])')"
mkdir -p build
result="build/VeilUITests.xcresult"
if [[ -e "$result" ]]; then result="build/VeilUITests-$(date +%s).xcresult"; fi
xcodebuild test -workspace Veil.xcworkspace -scheme Veil -configuration Release \
  -destination "platform=iOS Simulator,id=$device" -parallel-testing-enabled NO \
  -resultBundlePath "$result" CODE_SIGNING_ALLOWED=NO
