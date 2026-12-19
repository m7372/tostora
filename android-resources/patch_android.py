m = 'android/app/src/main/AndroidManifest.xml'
s = open(m).read()
s = s.replace('<application', '<uses-feature android:name="android.software.leanback" android:required="false" />\n    <uses-feature android:name="android.hardware.touchscreen" android:required="false" />\n    <application android:banner="@drawable/tv_banner" android:usesCleartextTraffic="true"', 1)
s = s.replace('<category android:name="android.intent.category.LAUNCHER" />', '<category android:name="android.intent.category.LAUNCHER" />\n                <category android:name="android.intent.category.LEANBACK_LAUNCHER" />', 1)
s = s.replace('</application>', '    <activity android:name=".PlayerActivity" android:exported="false" android:configChanges="orientation|screenSize|screenLayout|keyboardHidden|keyboard|navigation|smallestScreenSize|uiMode" android:theme="@style/AppTheme.NoActionBar" />\n    </application>', 1)
open(m, 'w').write(s)

g = 'android/app/build.gradle'
s = open(g).read()
deps = ''.join('\n    implementation "androidx.media3:media3-%s:1.4.1"' % x for x in ['exoplayer', 'exoplayer-hls', 'exoplayer-dash', 'exoplayer-smoothstreaming', 'ui'])
i = s.rindex('dependencies {') + len('dependencies {')
s = s[:i] + deps + s[i:]
open(g, 'w').write(s)
print('patched')
