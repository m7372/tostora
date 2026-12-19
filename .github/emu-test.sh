#!/usr/bin/env bash
set -x
mkdir -p out
adb root; sleep 3
adb install -r tv.apk > out/install.txt 2>&1
adb logcat -c
adb shell monkey -p com.ostora.tv -c android.intent.category.LAUNCHER 1
sleep 25
adb exec-out screencap -p > out/01-home.png
PID=$(adb shell pidof com.ostora.tv | tr -d '\r')
adb forward tcp:9222 localabstract:webview_devtools_remote_$PID
python3 .github/emu-cdp.py "الكويت الاولى" > out/cdp-kuwait.txt 2>&1
sleep 30
adb exec-out screencap -p > out/02-kuwait.png
adb shell dumpsys activity activities | grep -E "mResumedActivity|topResumedActivity" > out/activity-kuwait.txt
adb shell input keyevent 4; sleep 4
python3 .github/emu-cdp.py "Sky News Arabia" > out/cdp-sky.txt 2>&1
sleep 30
adb exec-out screencap -p > out/03-sky.png
adb shell input keyevent 4; sleep 4
adb shell am start -n com.ostora.tv/.PlayerActivity --es url "http://svs.itworkscdn.net/syriatvlive/syriatv.smil/playlist.m3u8" --es kind m3u8 --es agent "" --es referer "" --es kid "" --es key ""
sleep 30
adb exec-out screencap -p > out/04-syria-http.png
adb logcat -d > out/logcat-full.txt
grep -iE "ExoPlayer|PlaybackException|Capacitor|Console|chromium|AndroidRuntime|NativePlayer|MediaCodec" out/logcat-full.txt | tail -400 > out/logcat-filtered.txt
exit 0
