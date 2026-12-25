#!/usr/bin/env bash
# Drives the real APK on an Android emulator (GitHub Actions). Screenshots and logs land in shots/.
APP=lk.orderpotha.app; mkdir -p shots; status=0
export MAESTRO_DRIVER_STARTUP_TIMEOUT=180000 MAESTRO_CLI_NO_ANALYTICS=1
adb root; sleep 3; adb wait-for-device
adb shell settings put global hide_error_dialogs 1   # a slow emulator launcher must not cover the app
adb shell input keyevent HOME; sleep 20
adb shell cmd alarm set-timezone Asia/Colombo
adb push assets/icon.png /sdcard/Pictures/cake.png; adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/cake.png >/dev/null
adb install -r out/test.apk || exit 1
adb logcat -c
flow() { echo "=== $1" | tee -a shots/result.txt; if maestro test "$1" 2>&1 | tee -a shots/maestro.txt | grep -E "COMPLETED|FAILED|Element|Assertion|not visible" | tail -4 | tee -a shots/result.txt; [ "${PIPESTATUS[0]}" = 0 ]; then echo PASS | tee -a shots/result.txt; else echo "FAIL $1" | tee -a shots/result.txt; adb exec-out screencap -p > "shots/fail-$(basename "$1" .yaml).png"; status=1; fi; }

flow e2e/1-start.yaml
adb shell "am start -a android.intent.action.SEND -t text/plain -n $APP/.MainActivity --es android.intent.extra.TEXT 'Name: Kasun Perera
Phone: 077 123 4567
Item: Candle x 2
Date: tomorrow'"
flow e2e/2-order.yaml
flow e2e/3-typed.yaml
flow e2e/3b-photo.yaml
flow e2e/3c-camera.yaml
adb shell mkdir -p /sdcard/Documents/Shop
flow e2e/3d-files.yaml
{ echo "=== saved on phone / csv"; adb shell "ls -l /sdcard/Documents/Shop /sdcard/Documents"; adb shell "cat /data/data/$APP/cache/orders-*.csv"; } | tee -a shots/result.txt
adb shell "rm -f /data/data/$APP/cache/order-potha-*.zip"

# Reminders: are they queued, and does one really arrive? Move the clock to just before tomorrow's 07:30 summary.
echo "=== alarms: $(adb shell dumpsys alarm | grep -c "$APP")" | tee -a shots/result.txt
adb shell am force-stop com.google.android.apps.messaging 2>/dev/null
adb shell input keyevent HOME; adb shell settings put global auto_time 0
NEXT=$(date -d "$(adb shell date +%Y-%m-%d | tr -d '\r') +1 day" +%m%d); YEAR=$(date -d "$(adb shell date +%Y-%m-%d | tr -d '\r') +1 day" +%Y)
adb shell "date ${NEXT}0729${YEAR}.40"; adb shell date | tee -a shots/result.txt
for i in $(seq 1 24); do sleep 10; if adb shell dumpsys notification --noredact | grep -A40 "pkg=$APP" | grep -E "android.title|android.text" | tee /tmp/n.txt | grep -q .; then break; fi; done
{ echo "=== notification after $((i*10))s"; cat /tmp/n.txt; } | tee -a shots/result.txt
adb shell cmd statusbar expand-notifications; sleep 2; adb exec-out screencap -p > shots/notification.png; adb shell cmd statusbar collapse

flow e2e/4-backup.yaml
f=$(adb shell "ls /data/data/$APP/cache/order-potha-*.zip" | tr -d '\r' | head -1); [ -n "$f" ] && adb exec-out "cat $f" > /tmp/backup.zip; adb shell input keyevent HOME
{ echo "=== backup zip"; unzip -l /tmp/backup.zip; unzip -p /tmp/backup.zip data.json | head -c 600; echo; } | tee -a shots/result.txt
adb shell "am force-stop com.google.android.documentsui; pm clear com.google.android.documentsui" >/dev/null; adb push /tmp/backup.zip /sdcard/Download/backup.zip; adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Download/backup.zip >/dev/null
flow e2e/5-restore.yaml
adb shell locksettings set-pin 1234; adb shell input keyevent 82
flow e2e/6-lock.yaml
find "$HOME/.maestro" . -name '*.png' -path '*shots*' ! -path './shots/*.png' -exec cp -n {} shots/ \; 2>/dev/null; find "$HOME/.maestro" -name '[0-9][0-9]-*.png' -exec cp -n {} shots/ \; 2>/dev/null
for i in shots/*.png; do convert "$i" -resize 540x "${i%.png}.jpg" 2>/dev/null && rm "$i"; done
adb logcat -d | grep -E "ReactNativeJS|AndroidRuntime|FATAL| E Expo" | tail -200 > shots/logcat.txt
exit $status
