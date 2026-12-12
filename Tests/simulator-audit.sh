#!/bin/bash
set -euo pipefail
REPORT="$PWD/SimulatorAudit.json"
python3 - "$REPORT" <<'PY'
import json,sys,subprocess
data=json.loads(subprocess.check_output(['xcrun','simctl','list','devices','available','-j']))
candidates=[(runtime,d) for runtime,ds in data['devices'].items() if 'iOS-' in runtime for d in ds if d.get('isAvailable') and d['name'].startswith('iPhone')]
if not candidates:
    json.dump({'success':None,'reason':'No available iPhone simulator on runner'},open(sys.argv[1],'w'))
else:
    d=max(candidates,key=lambda x:x[0])[1]
    open('/tmp/qs-audit-udid','w').write(d['udid'])
PY
if [ -f "$REPORT" ]; then cat "$REPORT"; exit 0; fi
UDID="$(cat /tmp/qs-audit-udid)"
xcrun simctl boot "$UDID" || true
xcrun simctl bootstatus "$UDID" -b
SDK="$(xcrun --sdk iphonesimulator --show-sdk-path)"
APP="/tmp/qs-audit/QuaseSentido.app"
mkdir -p "$APP"
ARCH="$(uname -m)"
xcrun --sdk iphonesimulator swiftc -swift-version 5 -D QS_AUDIT -parse-as-library -O -target "$ARCH-apple-ios17.0-simulator" -sdk "$SDK" Sources/*.swift -framework SwiftUI -framework UIKit -framework JavaScriptCore -framework NaturalLanguage -framework UniformTypeIdentifiers -o "$APP/QuaseSentido"
cp Info.plist "$APP/Info.plist"
cp Resources/engine-0.6.3.js Resources/engine-0.5.5.js Resources/glossary.json "$APP/"
cp -R Resources/LexicalLicenses "$APP/"
codesign --force --sign - "$APP"
xcrun simctl install "$UDID" "$APP"
xcrun simctl launch "$UDID" dev.quasesentido.ios --qs-audit
DATA="$(xcrun simctl get_app_container "$UDID" dev.quasesentido.ios data)"
for i in $(seq 1 60); do
    if [ -f "$DATA/Documents/qs-runtime-audit.json" ]; then break; fi
    sleep 2
done
test -f "$DATA/Documents/qs-runtime-audit.json"
cp "$DATA/Documents/qs-runtime-audit.json" "$REPORT"
cat "$REPORT"
python3 - "$REPORT" <<'PY'
import json,sys
d=json.load(open(sys.argv[1]));assert d['success'],d
PY
# Capture actual rendered native views; audit fixture is isolated to simulator.
sleep 2
xcrun simctl io "$UDID" screenshot SimulatorAudit.png
xcrun simctl ui "$UDID" appearance dark
sleep 1
xcrun simctl io "$UDID" screenshot VisualResultsDark.png
xcrun simctl terminate "$UDID" dev.quasesentido.ios || true
xcrun simctl ui "$UDID" appearance light
xcrun simctl launch "$UDID" dev.quasesentido.ios --qs-visual-form
sleep 2
xcrun simctl io "$UDID" screenshot VisualFormLight.png
xcrun simctl ui "$UDID" appearance dark
sleep 1
xcrun simctl io "$UDID" screenshot VisualFormDark.png
xcrun simctl ui "$UDID" appearance light
xcrun simctl terminate "$UDID" dev.quasesentido.ios || true
xcrun simctl launch "$UDID" dev.quasesentido.ios --qs-visual-evaluation
sleep 2
xcrun simctl io "$UDID" screenshot VisualEvaluationLight.png
xcrun simctl ui "$UDID" appearance dark
sleep 1
xcrun simctl io "$UDID" screenshot VisualEvaluationDark.png
xcrun simctl ui "$UDID" appearance light
xcrun simctl terminate "$UDID" dev.quasesentido.ios || true
xcrun simctl launch "$UDID" dev.quasesentido.ios --qs-visual-evaluation-rated
sleep 2
xcrun simctl io "$UDID" screenshot VisualEvaluationRatedLight.png
xcrun simctl ui "$UDID" appearance dark
sleep 3
xcrun simctl io "$UDID" screenshot VisualEvaluationRatedDark.png
xcrun simctl ui "$UDID" appearance light
xcrun simctl terminate "$UDID" dev.quasesentido.ios || true
xcrun simctl launch "$UDID" dev.quasesentido.ios --qs-visual-history
sleep 2
xcrun simctl io "$UDID" screenshot VisualHistoryLight.png
xcrun simctl ui "$UDID" appearance dark
sleep 3
xcrun simctl io "$UDID" screenshot VisualHistoryDark.png
xcrun simctl ui "$UDID" appearance light
