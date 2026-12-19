m = 'android/app/src/main/AndroidManifest.xml'
s = open(m).read()
s = s.replace('<application', '<uses-feature android:name="android.software.leanback" android:required="false" />\n    <uses-feature android:name="android.hardware.touchscreen" android:required="false" />\n    <application android:banner="@drawable/tv_banner" android:usesCleartextTraffic="true"', 1)
s = s.replace('<category android:name="android.intent.category.LAUNCHER" />', '<category android:name="android.intent.category.LAUNCHER" />\n                <category android:name="android.intent.category.LEANBACK_LAUNCHER" />', 1)
s = s.replace('<application', '<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n    <application', 1)
s = s.replace('</application>', '    <activity android:name=".PlayerActivity" android:exported="false" android:configChanges="orientation|screenSize|screenLayout|keyboardHidden|keyboard|navigation|smallestScreenSize|uiMode" android:theme="@style/AppTheme.NoActionBar" />\n    </application>', 1)
open(m, 'w').write(s)

g = 'android/app/build.gradle'
s = open(g).read()
deps = ''.join('\n    implementation "androidx.media3:media3-%s:1.4.1"' % x for x in ['exoplayer', 'exoplayer-hls', 'exoplayer-dash', 'exoplayer-smoothstreaming', 'ui'])
i = s.rindex('dependencies {') + len('dependencies {')
s = s[:i] + deps + s[i:]
open(g, 'w').write(s)
print('patched')

import os
n = os.environ.get('GITHUB_RUN_NUMBER', '1')
s = open(g).read()
import re
s = re.sub(r'versionCode \d+', 'versionCode ' + n, s, 1)
s = re.sub(r'versionName "[^"]*"', 'versionName "1.0.' + n + '"', s, 1)
s += """
android {
    signingConfigs {
        tvkey {
            storeFile file(System.getenv("TV_KEYSTORE") ?: "tv.p12")
            storePassword System.getenv("TV_KEYSTORE_PASS")
            keyAlias "tv"
            keyPassword System.getenv("TV_KEYSTORE_PASS")
            storeType "pkcs12"
        }
    }
    buildTypes { debug { signingConfig signingConfigs.tvkey } }
}
"""
open(g, 'w').write(s)

fp = 'android/app/src/main/res/xml/file_paths.xml'
if os.path.exists(fp):
    x = open(fp).read()
    if 'external-files-path' not in x:
        x = x.replace('</paths>', '    <external-files-path name="tv_updates" path="." />\n</paths>')
    open(fp, 'w').write(x)
else:
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    open(fp, 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<paths xmlns:android="http://schemas.android.com/apk/res/android">\n    <external-files-path name="tv_updates" path="." />\n    <cache-path name="my_cache_images" path="." />\n</paths>\n')
print('versioned', n)
