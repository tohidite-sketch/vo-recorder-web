package com.tohid.depthcut2;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.os.SystemClock;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Depth Cut for Android: the same editor as the web, iPad and Windows versions, shown in a WebView.
 * The page and its files are inside the app (no internet needed). The page is served from
 * https://appassets.androidplatform.net so it counts as a secure page (needed for video encoding).
 * window.DCAndroid lets the page save files into Movies / Pictures / Download › Depth Cut and share them.
 */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final int PICK = 7;
    static final int MIC = 8;
    PermissionRequest micAsk;
    WebView web;
    ValueCallback<Uri[]> fileCb;
    long lastBack = 0;
    final Map<String, OutputStream> outs = new HashMap<>();
    final Map<String, Uri> uris = new HashMap<>();
    final Map<String, String> mimes = new HashMap<>();
    final Map<String, String> wheres = new HashMap<>();

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        WebView.setWebContentsDebuggingEnabled(true);
        web = new WebView(this);
        web.setBackgroundColor(0xff1c1d1f);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        s.setOffscreenPreRaster(true);
        web.addJavascriptInterface(new Bridge(), "DCAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                String p = u.getPath();
                if (p == null || p.isEmpty() || p.equals("/")) p = "/index.html";
                String m = mime(p);
                try {
                    InputStream in = getAssets().open("www" + p);
                    return new WebResourceResponse(m, m.startsWith("text/") || m.contains("javascript") || m.contains("json") ? "utf-8" : null, in);
                } catch (IOException e) {
                    WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
                    r.setStatusCodeAndReasonPhrase(404, "Not Found");
                    return r;
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (HOST.equals(u.getHost())) return false;
                String sc = u.getScheme();
                if ("blob".equals(sc) || "data".equals(sc)) return true;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* nothing opens it */ }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest q) {
                runOnUiThread(() -> {
                    boolean mic = false;
                    for (String k : q.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(k)) mic = true;
                    if (!mic || !HOST.equals(q.getOrigin().getHost())) { q.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        q.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                        return;
                    }
                    if (micAsk != null) micAsk.deny();
                    micAsk = q;
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MIC);
                });
            }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams fp) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                List<String> types = new ArrayList<>();
                for (String a : fp.getAcceptTypes()) {
                    if (a == null) continue;
                    for (String t : a.split(",")) {
                        t = t.trim();
                        if (t.contains("/")) types.add(t);
                        else if (t.startsWith(".")) {
                            String m = mime(t);
                            if (!m.equals("application/octet-stream")) types.add(m); else types.add("*/*");
                        }
                    }
                }
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                if (types.isEmpty() || types.contains("*/*")) i.setType("*/*");
                else if (types.size() == 1) i.setType(types.get(0));
                else { i.setType("*/*"); i.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0])); }
                if (fp.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { startActivityForResult(i, PICK); } catch (Exception e) { fileCb = null; return false; }
                return true;
            }
        });
        if (saved != null) web.restoreState(saved);
        else web.loadUrl("https://" + HOST + "/index.html");
    }

    static String mime(String p) {
        String q = p.toLowerCase();
        if (q.endsWith(".html")) return "text/html";
        if (q.endsWith(".js") || q.endsWith(".mjs")) return "application/javascript";
        if (q.endsWith(".css")) return "text/css";
        if (q.endsWith(".wasm")) return "application/wasm";
        if (q.endsWith(".json")) return "application/json";
        if (q.endsWith(".webmanifest")) return "application/manifest+json";
        if (q.endsWith(".woff2")) return "font/woff2";
        if (q.endsWith(".woff")) return "font/woff";
        if (q.endsWith(".ttf")) return "font/ttf";
        if (q.endsWith(".otf")) return "font/otf";
        if (q.endsWith(".png")) return "image/png";
        if (q.endsWith(".jpg") || q.endsWith(".jpeg")) return "image/jpeg";
        if (q.endsWith(".webp")) return "image/webp";
        if (q.endsWith(".gif")) return "image/gif";
        if (q.endsWith(".svg")) return "image/svg+xml";
        if (q.endsWith(".mp4")) return "video/mp4";
        if (q.endsWith(".mov")) return "video/quicktime";
        if (q.endsWith(".webm")) return "video/webm";
        if (q.endsWith(".mp3")) return "audio/mpeg";
        if (q.endsWith(".wav")) return "audio/wav";
        if (q.endsWith(".m4a")) return "audio/mp4";
        if (q.endsWith(".zip") || q.endsWith(".dcut")) return "application/zip";
        if (q.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] names, int[] got) {
        super.onRequestPermissionsResult(req, names, got);
        if (req != MIC || micAsk == null) return;
        if (got.length > 0 && got[0] == PackageManager.PERMISSION_GRANTED) micAsk.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        else micAsk.deny();
        micAsk = null;
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != PICK || fileCb == null) return;
        Uri[] r = null;
        if (res == RESULT_OK && data != null) {
            ClipData c = data.getClipData();
            if (c != null && c.getItemCount() > 0) {
                r = new Uri[c.getItemCount()];
                for (int k = 0; k < r.length; k++) r[k] = c.getItemAt(k).getUri();
            } else if (data.getData() != null) r = new Uri[]{data.getData()};
        }
        fileCb.onReceiveValue(r);
        fileCb = null;
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.dcBack&&dcBack())?1:0", v -> {
            if ("1".equals(v)) return;
            long now = SystemClock.uptimeMillis();
            if (now - lastBack < 2000) finish();
            else { lastBack = now; Toast.makeText(this, "Press back again to close Depth Cut", Toast.LENGTH_SHORT).show(); }
        });
    }

    @Override
    protected void onDestroy() {
        if (web != null) web.destroy();
        super.onDestroy();
    }

    class Bridge {
        @JavascriptInterface
        public String begin(String name, String mime) {
            try {
                Uri coll; String dir;
                if (mime.startsWith("video/")) { coll = MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY); dir = Environment.DIRECTORY_MOVIES; }
                else if (mime.startsWith("image/")) { coll = MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY); dir = Environment.DIRECTORY_PICTURES; }
                else if (mime.startsWith("audio/")) { coll = MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY); dir = Environment.DIRECTORY_MUSIC; }
                else { coll = MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY); dir = Environment.DIRECTORY_DOWNLOADS; }
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                cv.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                cv.put(MediaStore.MediaColumns.RELATIVE_PATH, dir + "/Depth Cut");
                cv.put(MediaStore.MediaColumns.IS_PENDING, 1);
                Uri u = getContentResolver().insert(coll, cv);
                if (u == null) return "";
                OutputStream o = getContentResolver().openOutputStream(u);
                if (o == null) return "";
                String id = UUID.randomUUID().toString();
                synchronized (outs) { outs.put(id, o); uris.put(id, u); mimes.put(id, mime); wheres.put(id, dir + " › Depth Cut"); }
                return id;
            } catch (Exception e) { return ""; }
        }

        /** write into the project file this app made earlier with the same name; empty when there is none */
        @JavascriptInterface
        public String beginOver(String name) {
            Uri coll = MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
            String dir = Environment.DIRECTORY_DOWNLOADS;
            try (Cursor c = getContentResolver().query(coll, new String[]{MediaStore.MediaColumns._ID},
                    MediaStore.MediaColumns.DISPLAY_NAME + "=? AND " + MediaStore.MediaColumns.RELATIVE_PATH + "=? AND " + MediaStore.MediaColumns.OWNER_PACKAGE_NAME + "=?",
                    new String[]{name, dir + "/Depth Cut/", getPackageName()}, MediaStore.MediaColumns.DATE_MODIFIED + " DESC")) {
                if (c == null || !c.moveToFirst()) return "";
                Uri u = ContentUris.withAppendedId(coll, c.getLong(0));
                OutputStream o = getContentResolver().openOutputStream(u, "wt");
                if (o == null) return "";
                String id = UUID.randomUUID().toString();
                synchronized (outs) { outs.put(id, o); uris.put(id, u); mimes.put(id, "application/octet-stream"); wheres.put(id, dir + " › Depth Cut"); }
                return id;
            } catch (Exception e) { return ""; }
        }

        @JavascriptInterface
        public boolean chunk(String id, String b64) {
            OutputStream o;
            synchronized (outs) { o = outs.get(id); }
            if (o == null) return false;
            try { o.write(Base64.decode(b64, Base64.DEFAULT)); return true; } catch (Exception e) { return false; }
        }

        @JavascriptInterface
        public String end(String id, boolean share) {
            OutputStream o; Uri u;
            synchronized (outs) { o = outs.remove(id); u = uris.get(id); }
            if (o == null || u == null) return "";
            try {
                o.close();
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.MediaColumns.IS_PENDING, 0);
                getContentResolver().update(u, cv, null, null);
            } catch (Exception e) { return ""; }
            if (share) share(u.toString(), mimes.get(id));
            return wheres.get(id);
        }

        @JavascriptInterface
        public String uriOf(String id) {
            Uri u = uris.get(id);
            return u == null ? "" : u.toString();
        }

        @JavascriptInterface
        public void share(String uri, String mime) {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType(mime == null || mime.isEmpty() ? "*/*" : mime);
                    i.putExtra(Intent.EXTRA_STREAM, Uri.parse(uri));
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(i, "Share"));
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Nothing on this device can share that file.", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public void keepOn(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
        }
    }
}
