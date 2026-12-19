#!/usr/bin/env bash
# تجهيز مشروع أندرويد: أيقونات، دعم التلفزيون، روابط http، والمشغل الأصلي ExoPlayer
set -e
RES=android/app/src/main/res
for d in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  n=${d%%:*}; s=${d##*:}
  mkdir -p $RES/mipmap-$n
  python3 -c "from PIL import Image;i=Image.open('public/icon-512.png').convert('RGBA').resize(($s,$s));i.save('$RES/mipmap-$n/ic_launcher.png');i.save('$RES/mipmap-$n/ic_launcher_round.png');i.save('$RES/mipmap-$n/ic_launcher_foreground.png')"
done
rm -rf $RES/mipmap-anydpi-v26
mkdir -p $RES/drawable && cp android-resources/tv-banner.png $RES/drawable/tv_banner.png
python3 android-resources/patch_android.py
JAVA=android/app/src/main/java/com/ostora/tv
mkdir -p $JAVA && cp android-resources/java/*.java $JAVA/
grep -q minSdkVersion android/variables.gradle && sed -i 's/minSdkVersion = [0-9]*/minSdkVersion = 23/' android/variables.gradle
echo "android ready"
