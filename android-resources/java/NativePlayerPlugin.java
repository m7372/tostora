package com.ostora.tv;

import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.JSObject;
import java.io.File;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "NativePlayer")
public class NativePlayerPlugin extends Plugin {
    @PluginMethod
    public void play(PluginCall call) {
        String url = call.getString("url", "");
        if (url.isEmpty()) { call.reject("no url"); return; }
        Intent i = new Intent(getContext(), PlayerActivity.class);
        i.putExtra("url", url);
        i.putExtra("title", call.getString("title", ""));
        i.putExtra("agent", call.getString("agent", ""));
        i.putExtra("referer", call.getString("referer", ""));
        i.putExtra("kind", call.getString("kind", ""));
        i.putExtra("kid", call.getString("kid", ""));
        i.putExtra("key", call.getString("key", ""));
        getActivity().startActivity(i);
        call.resolve();
    }

    @PluginMethod
    public void openExternal(PluginCall call) {
        String url = call.getString("url", "");
        String type = call.getString("type", "");
        try {
            Intent i = new Intent(Intent.ACTION_VIEW);
            if (type.isEmpty()) i.setData(Uri.parse(url)); else i.setDataAndType(Uri.parse(url), type);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(Intent.createChooser(i, "فتح باستخدام"));
            call.resolve();
        } catch (Exception e) { call.reject("no app"); }
    }

    @PluginMethod
    public void getVersion(PluginCall call) {
        try {
            PackageInfo pi = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            JSObject r = new JSObject();
            r.put("code", PackageInfoCompat.getLongVersionCode(pi));
            r.put("name", pi.versionName);
            call.resolve(r);
        } catch (Exception e) { call.reject("version"); }
    }

    @PluginMethod
    public void installUpdate(PluginCall call) {
        final Context ctx = getContext();
        String url = call.getString("url", "");
        if (Build.VERSION.SDK_INT >= 26 && !ctx.getPackageManager().canRequestPackageInstalls()) {
            Intent s = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + ctx.getPackageName()));
            s.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(s);
            call.reject("permission");
            return;
        }
        try {
            final File file = new File(ctx.getExternalFilesDir("updates"), "tv.apk");
            if (file.exists()) file.delete();
            final DownloadManager dm = (DownloadManager) ctx.getSystemService(Context.DOWNLOAD_SERVICE);
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url))
                    .setTitle("تحديث tv")
                    .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
                    .setDestinationInExternalFilesDir(ctx, "updates", "tv.apk");
            final long id = dm.enqueue(req);
            BroadcastReceiver done = new BroadcastReceiver() {
                @Override
                public void onReceive(Context c, Intent i) {
                    if (i.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1) != id) return;
                    try { c.unregisterReceiver(this); } catch (Exception ignored) {}
                    Cursor q = dm.query(new DownloadManager.Query().setFilterById(id));
                    boolean ok = q != null && q.moveToFirst() && q.getInt(q.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS)) == DownloadManager.STATUS_SUCCESSFUL;
                    if (q != null) q.close();
                    if (ok) install(c, file);
                }
            };
            ContextCompat.registerReceiver(ctx, done, new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE), ContextCompat.RECEIVER_EXPORTED);
            call.resolve();
        } catch (Exception e) { call.reject("download"); }
    }

    private static void install(Context c, File f) {
        Uri u = Build.VERSION.SDK_INT >= 24 ? FileProvider.getUriForFile(c, c.getPackageName() + ".fileprovider", f) : Uri.fromFile(f);
        Intent i = new Intent(Intent.ACTION_VIEW);
        i.setDataAndType(u, "application/vnd.android.package-archive");
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        c.startActivity(i);
    }
}
