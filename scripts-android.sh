#!/usr/bin/env bash
# تجهيز مشروع أندرويد: أيقونات، دعم التلفزيون، والسماح بروابط http
set -e
RES=android/app/src/main/res
for d in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  n=${d%%:*}; s=${d##*:}
  mkdir -p $RES/mipmap-$n
  python3 -c "from PIL import Image;i=Image.open('public/icon-512.png').convert('RGBA').resize(($s,$s));i.save('$RES/mipmap-$n/ic_launcher.png');i.save('$RES/mipmap-$n/ic_launcher_round.png');i.save('$RES/mipmap-$n/ic_launcher_foreground.png')"
done
rm -rf $RES/mipmap-anydpi-v26
mkdir -p $RES/drawable && cp android-resources/tv-banner.png $RES/drawable/tv_banner.png
M=android/app/src/main/AndroidManifest.xml
python3 - "$M" <<'P'
import sys,re
p=sys.argv[1]; s=open(p).read()
s=s.replace('<application','<uses-feature android:name="android.software.leanback" android:required="false" />\n    <uses-feature android:name="android.hardware.touchscreen" android:required="false" />\n    <application android:banner="@drawable/tv_banner" android:usesCleartextTraffic="true"',1)
s=s.replace('<category android:name="android.intent.category.LAUNCHER" />','<category android:name="android.intent.category.LAUNCHER" />\n                <category android:name="android.intent.category.LEANBACK_LAUNCHER" />',1)
open(p,'w').write(s)
P
grep -q minSdkVersion android/variables.gradle && sed -i 's/minSdkVersion = [0-9]*/minSdkVersion = 23/' android/variables.gradle
echo "android ready"
