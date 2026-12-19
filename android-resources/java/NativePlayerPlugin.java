package com.ostora.tv;

import android.content.Intent;
import android.net.Uri;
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
}
