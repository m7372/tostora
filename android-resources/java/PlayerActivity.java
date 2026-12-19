package com.ostora.tv;

import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.TextView;
import androidx.appcompat.app.AppCompatActivity;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.datasource.DefaultDataSource;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.drm.DefaultDrmSessionManager;
import androidx.media3.exoplayer.drm.FrameworkMediaDrm;
import androidx.media3.exoplayer.drm.LocalMediaDrmCallback;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.ui.PlayerView;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

@UnstableApi
public class PlayerActivity extends AppCompatActivity {
    private ExoPlayer player;
    private PlayerView view;
    private TextView message;
    private int retries = 0;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        view = new PlayerView(this);
        view.setShowBuffering(PlayerView.SHOW_BUFFERING_ALWAYS);
        view.setKeepScreenOn(true);
        root.addView(view, new FrameLayout.LayoutParams(-1, -1));
        message = new TextView(this);
        message.setTextColor(Color.parseColor("#F5C542"));
        message.setTextSize(18);
        message.setGravity(Gravity.CENTER);
        message.setPadding(40, 40, 40, 40);
        message.setVisibility(View.GONE);
        root.addView(message, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        start();
    }

    private static String hexToB64Url(String hex) {
        byte[] b = new byte[hex.length() / 2];
        for (int i = 0; i < b.length; i++) b[i] = (byte) Integer.parseInt(hex.substring(i * 2, i * 2 + 2), 16);
        return Base64.encodeToString(b, Base64.URL_SAFE | Base64.NO_PADDING | Base64.NO_WRAP);
    }

    private void start() {
        release();
        message.setVisibility(View.GONE);
        String url = getIntent().getStringExtra("url");
        String agent = getIntent().getStringExtra("agent");
        String referer = getIntent().getStringExtra("referer");
        String kind = getIntent().getStringExtra("kind");
        String kid = getIntent().getStringExtra("kid");
        String key = getIntent().getStringExtra("key");
        if (url == null) url = "";
        int bar = url.indexOf('|');
        if (bar > 0) url = url.substring(0, bar);

        DefaultHttpDataSource.Factory http = new DefaultHttpDataSource.Factory()
                .setAllowCrossProtocolRedirects(true)
                .setConnectTimeoutMs(15000)
                .setReadTimeoutMs(20000)
                .setUserAgent(agent != null && !agent.isEmpty() ? agent : "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36");
        Map<String, String> headers = new HashMap<>();
        if (referer != null && !referer.isEmpty()) {
            headers.put("Referer", referer);
            try { Uri r = Uri.parse(referer); headers.put("Origin", r.getScheme() + "://" + r.getHost()); } catch (Exception ignored) {}
        }
        http.setDefaultRequestProperties(headers);

        DefaultMediaSourceFactory sources = new DefaultMediaSourceFactory(new DefaultDataSource.Factory(this, http));
        if (kid != null && key != null && kid.length() == 32 && key.length() == 32) {
            String json = "{\"keys\":[{\"kty\":\"oct\",\"k\":\"" + hexToB64Url(key) + "\",\"kid\":\"" + hexToB64Url(kid) + "\"}],\"type\":\"temporary\"}";
            DefaultDrmSessionManager drm = new DefaultDrmSessionManager.Builder()
                    .setUuidAndExoMediaDrmProvider(C.CLEARKEY_UUID, FrameworkMediaDrm.DEFAULT_PROVIDER)
                    .setMultiSession(false)
                    .build(new LocalMediaDrmCallback(json.getBytes(StandardCharsets.UTF_8)));
            sources.setDrmSessionManagerProvider(item -> drm);
        }

        MediaItem.Builder item = new MediaItem.Builder().setUri(Uri.parse(url));
        String lower = url.toLowerCase();
        if ("m3u8".equals(kind) || lower.contains(".m3u8")) item.setMimeType(MimeTypes.APPLICATION_M3U8);
        else if ("mpd".equals(kind) || lower.contains(".mpd")) item.setMimeType(MimeTypes.APPLICATION_MPD);
        else if (lower.contains(".isml/manifest") || lower.contains(".ism/manifest")) item.setMimeType(MimeTypes.APPLICATION_SS);

        player = new ExoPlayer.Builder(this).setMediaSourceFactory(sources).build();
        view.setPlayer(player);
        player.addListener(new Player.Listener() {
            @Override
            public void onPlayerError(PlaybackException error) {
                if (retries < 1) { retries++; start(); return; }
                message.setText("تعذّر تشغيل القناة\n" + error.getErrorCodeName() + "\n\nغالبًا الرابط متوقف أو منتهي من المصدر.\nاضغط OK لإعادة المحاولة أو رجوع للخروج.");
                message.setVisibility(View.VISIBLE);
            }
            @Override
            public void onPlaybackStateChanged(int s) {
                if (s == Player.STATE_READY) { retries = 0; message.setVisibility(View.GONE); }
            }
        });
        player.setMediaItem(item.build());
        player.setPlayWhenReady(true);
        player.prepare();
        view.requestFocus();
    }

    @Override
    public boolean onKeyDown(int code, KeyEvent e) {
        if (message.getVisibility() == View.VISIBLE && (code == KeyEvent.KEYCODE_DPAD_CENTER || code == KeyEvent.KEYCODE_ENTER)) {
            retries = 0; start(); return true;
        }
        return super.onKeyDown(code, e);
    }

    private void release() {
        if (player != null) { player.release(); player = null; }
    }

    @Override
    protected void onStop() { super.onStop(); if (player != null) player.pause(); }

    @Override
    protected void onStart() { super.onStart(); if (player != null) player.play(); }

    @Override
    protected void onDestroy() { release(); super.onDestroy(); }
}
