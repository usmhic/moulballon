#!/usr/bin/env bash
# For .github/workflows/mobile-native.yml: walks through the app on the simulator that is running and keeps
# the pictures in walkthrough/. All walks run, so one problem does not hide another.
set -uo pipefail
cd "$(dirname "$0")/.."
curl --silent --show-error --fail --location --output "$RUNNER_TEMP/maestro.zip" \
  "https://github.com/mobile-dev-inc/maestro/releases/download/cli-$MAESTRO_VERSION/maestro.zip"
unzip -q "$RUNNER_TEMP/maestro.zip" -d "$RUNNER_TEMP"
mkdir -p walkthrough && cd walkthrough
if [ "$(uname)" = Linux ]; then
  # A busy emulator reports its own home screen as frozen, over the app. That is not about the app.
  adb shell settings put global hide_error_dialogs 1
  # The payment opens in Chrome, which would first ask a new phone's owner a few questions.
  adb shell 'echo "chrome --disable-fre --no-default-browser-check --no-first-run" > /data/local/tmp/chrome-command-line'
  adb shell am set-debug-app --persistent com.android.chrome
fi

walk() { # name, file, extra options of maestro
  # A busy emulator can drop its connection for a moment.
  [ "$(uname)" = Linux ] && timeout 60 adb wait-for-device
  [ "$(uname)" = Linux ] && adb shell am force-stop com.google.android.apps.nexuslauncher
  "$RUNNER_TEMP/maestro/bin/maestro" ${DEVICE:+--device "$DEVICE"} test --debug-output "$PWD/debug-$1" --flatten-debug-output \
    "${@:3}" "$2" && return
  tail -n 30 "$PWD/debug-$1/maestro.log" | cut -c 1-400
  # The connection to the emulator broke, which says nothing about the app: again from the start, twice at most.
  if [ "${again:-0}" -lt 2 ] && grep -q 'device offline' "$PWD/debug-$1/maestro.log"; then
    sleep 5
    again=$((${again:-0} + 1)) walk "$@"
    return
  fi
  return 1
}

# A simulator that has just started keeps the Mac busy for minutes, and then no app answers a tap in time.
settle() {
  [ "$(uname)" = Linux ] && return
  for _ in $(seq 20); do
    load=$(sysctl -n vm.loadavg | awk '{ print int($2) }')
    [ "$load" -lt 8 ] && break
    sleep 15
  done
  echo "The Mac's load is $load."
}
# Maestro can miss its first launch while a phone that just started is still busy, so it warms up first.
printf 'appId: ma.moulballon.app\n---\n- launchApp\n' > warm-up.yaml
settle
for try in 1 2 3; do
  walk "warm-up-$try" warm-up.yaml && break
  sleep 15
done
failed=0
# Asked for the website's pictures only, it skips the rest.
if [ "${WEBSITE_ONLY:-}" != true ]; then
  for name in play arabic; do
    walk "$name" "../mobile/walkthrough/$name.yaml" || failed=1
  done
fi
# The website's pictures, on Android only: site/<language>/*.png in the artifact.
# Before the venue owner and the other sizes, which start the app afresh and so sign the player out.
if [ "$(uname)" = Linux ]; then
  mkdir -p site/{en,fr,es,ar} && cd site
  # The tablet's screen on the same emulator, in the dark, and back.
  tablet() { # language
    adb shell wm size 2560x1600 && adb shell wm density 320 && adb shell cmd uimode night yes && sleep 5
    walk "tablet-$1" ../../mobile/walkthrough/site-tablet.yaml --env FOLDER="$1" || failed=1
    adb shell wm size reset && adb shell wm density reset && adb shell cmd uimode night no && sleep 5
  }
  api=http://localhost:8080/v1
  first() { python3 -c 'import json, sys; d = json.load(sys.stdin); print((d if isinstance(d, list) else d["items"])[0]["id"])'; }
  venue=$(curl --silent --fail "$api/venues?q=Five%20Arena&cityId=tangier" | first)
  # One that the player of these pictures has not joined, so they show the button.
  game=$(curl --silent --fail "$api/games?cityId=tangier" |
    python3 -c 'import json, sys; print(next(g["id"] for g in json.load(sys.stdin)["items"] if "Merkala" in g["title"]))')
  token=$(curl --silent --fail "$api/auth/login" --json \
    '{"email":"yassine@moulballon.test","password":"demo-password"}' |
    python3 -c 'import json, sys; print(json.load(sys.stdin)["accessToken"])')
  group=$(curl --silent --fail "$api/me/groups" --header "Authorization: Bearer $token" | first)
  languages='en:English fr:Français es:Español ar:العربية'
  for language in $languages; do
    walk "site-${language%%:*}" ../../mobile/walkthrough/site.yaml --env GAME="$game" \
      --env VENUE="$venue" --env GROUP="$group" --env FOLDER="${language%%:*}" \
      --env LANGUAGE="${language#*:}" || failed=1
    tablet "${language%%:*}"
    # Maestro keeps them deep inside its debug folder.
    find "debug-site-${language%%:*}" "debug-tablet-${language%%:*}" \( -name 'phone-*.png' -o -name 'tablet-*.png' \) \
      -exec mv {} "${language%%:*}/" \;
  done
  cd ..
fi
walk own ../mobile/walkthrough/own.yaml || failed=1
if [ "$(uname)" = Linux ]; then
  cd site
  for language in $languages; do
    walk "own-${language%%:*}" ../../mobile/walkthrough/site-own.yaml \
      --env FOLDER="${language%%:*}" --env LANGUAGE="${language#*:}" || failed=1
    find "debug-own-${language%%:*}" -name 'phone-*.png' -exec mv {} "${language%%:*}/" \;
  done
  cd ..
fi
# The same screens on other sizes: a small phone, and a tablet both ways up, in the dark.
if [ "${WEBSITE_ONLY:-}" = true ]; then
  echo "Only the website's pictures."
elif [ "$(uname)" = Linux ]; then
  size() { # name, pixels, density, night
    adb shell wm size "$2" && adb shell wm density "$3" && adb shell cmd uimode night "$4" && sleep 5
    walk "$1" ../mobile/walkthrough/sizes.yaml --env NAME="$1" --env ORIENTATION= || failed=1
  }
  size small 720x1280 320 no
  size tablet 1600x2560 320 yes
  size wide 2560x1600 320 yes
  adb shell wm size reset && adb shell wm density reset && adb shell cmd uimode night no && sleep 5
elif [ -n "${TABLET:-}" ]; then
  # One simulator at a time: two make the Mac crawl.
  xcrun simctl shutdown "$DEVICE"
  xcrun simctl boot "$TABLET" && xcrun simctl bootstatus "$TABLET" && xcrun simctl install "$TABLET" "$APP"
  settle
  xcrun simctl ui "$TABLET" appearance dark
  for way in portrait landscape; do
    DEVICE=$TABLET walk "ipad-$way" ../mobile/walkthrough/sizes.yaml \
      --env NAME="ipad-$way" --env ORIENTATION="$way" || failed=1
  done
fi
# Why the app closed, if it did.
if [ "$(uname)" = Linux ]; then
  adb logcat -b crash -d | tail -n 150
else
  find ~/Library/Logs/DiagnosticReports -name '*.ips' -exec head -c 6000 {} \; 2> /dev/null
fi
# What reached the server, to tell a lost tap from a problem in the app.
[ $failed = 0 ] || grep -v '"path":"/healthz"' "$RUNNER_TEMP/api.log" | tail -n 80 | cut -c 1-300
# A small contact sheet in the log, for those who cannot download the artifact.
python3 -m venv "$RUNNER_TEMP/py" && "$RUNNER_TEMP/py/bin/pip" install --quiet pillow
"$RUNNER_TEMP/py/bin/python" ../scripts/native-contact-sheet.py . || true
exit $failed
