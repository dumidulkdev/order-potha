#!/usr/bin/env bash
# Runs inside the CI emulator. Leaves screenshots and logs in shots/.
mkdir -p shots
adb install -r out/test.apk
adb logcat -c
status=0
for f in e2e/*.yaml; do
  [ -e "$f" ] || continue
  MAESTRO_DRIVER_STARTUP_TIMEOUT=120000 maestro test --test-output-dir shots/raw "$f" 2>&1 | tee -a shots/maestro.txt
  [ "${PIPESTATUS[0]}" = 0 ] || status=1
done
adb shell monkey -p lk.orderpotha.app -c android.intent.category.LAUNCHER 1 >/dev/null; sleep 6
adb exec-out screencap -p > shots/end.png
adb logcat -d | grep -E "ReactNativeJS|AndroidRuntime|FATAL" | tail -200 > shots/logcat.txt
exit $status
