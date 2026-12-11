package com.orbitgame.hideandseek;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends Activity {

    private static final String VIRTUAL_HOST = "appassets.local";
    private static final String ENTRY_URL = "https://" + VIRTUAL_HOST + "/index.html";
    private static final int VOID_BG_COLOR = 0xFF080F17;

    private WebView webView;
    private long lastBackPressMs = 0L;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        if (window != null) {
            window.setStatusBarColor(VOID_BG_COLOR);
            window.setNavigationBarColor(VOID_BG_COLOR);
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(VOID_BG_COLOR);
        root.setFitsSystemWindows(true);

        webView = new WebView(this);
        webView.setBackgroundColor(VOID_BG_COLOR);
        webView.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setTextZoom(100);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.setSafeBrowsingEnabled(false);
        }

        webView.addJavascriptInterface(new AndroidBridge(this), "AndroidBridge");
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new AssetWebViewClient(getAssets()));

        root.addView(
            webView,
            new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        );
        setContentView(root);

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(ENTRY_URL);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView != null) {
            webView.evaluateJavascript(
                "(function(){ return (window.__handleAndroidBack && window.__handleAndroidBack()) || 'exit'; })()",
                new BackEvalCallback(this)
            );
            return;
        }
        super.onBackPressed();
    }

    void handleJsBackResult(String value) {
        if (value != null && value.contains("handled")) {
            return;
        }
        long now = System.currentTimeMillis();
        if (now - lastBackPressMs < 2000L) {
            finish();
        } else {
            lastBackPressMs = now;
            Toast.makeText(
                this,
                "再按一次返回退出卫星躲猫猫",
                Toast.LENGTH_SHORT
            ).show();
        }
    }

    private static final class BackEvalCallback implements ValueCallback<String> {
        private final MainActivity host;

        BackEvalCallback(MainActivity host) {
            this.host = host;
        }

        @Override
        public void onReceiveValue(String value) {
            host.handleJsBackResult(value);
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            ViewGroup parent = (ViewGroup) webView.getParent();
            if (parent != null) {
                parent.removeView(webView);
            }
            webView.stopLoading();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private static final class AssetWebViewClient extends WebViewClient {
        private final AssetManager assetManager;

        AssetWebViewClient(AssetManager assetManager) {
            this.assetManager = assetManager;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            if (request == null || request.getUrl() == null) {
                return null;
            }
            Uri uri = request.getUrl();
            if (!VIRTUAL_HOST.equalsIgnoreCase(uri.getHost())) {
                return null;
            }
            String rawPath = uri.getPath();
            if (rawPath == null || rawPath.isEmpty() || "/".equals(rawPath)) {
                rawPath = "/index.html";
            }
            if (rawPath.contains("..")) {
                return createNotFound();
            }
            String assetPath = "www" + rawPath;
            try {
                InputStream stream = assetManager.open(assetPath, AssetManager.ACCESS_STREAMING);
                Map<String, String> headers = new HashMap<String, String>();
                headers.put("Access-Control-Allow-Origin", "*");
                headers.put("Cache-Control", "no-cache");
                return new WebResourceResponse(
                    guessMimeType(assetPath),
                    "UTF-8",
                    200,
                    "OK",
                    headers,
                    stream
                );
            } catch (IOException e) {
                return createNotFound();
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (request == null || request.getUrl() == null) {
                return false;
            }
            Uri uri = request.getUrl();
            if (VIRTUAL_HOST.equalsIgnoreCase(uri.getHost())) {
                return false;
            }
            try {
                Intent browserIntent = new Intent(Intent.ACTION_VIEW, uri);
                view.getContext().startActivity(browserIntent);
            } catch (Exception ignored) {
            }
            return true;
        }

        private static WebResourceResponse createNotFound() {
            Map<String, String> headers = new HashMap<String, String>();
            headers.put("Access-Control-Allow-Origin", "*");
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", headers, null);
        }

        private static String guessMimeType(String path) {
            String lower = path.toLowerCase(Locale.ROOT);
            if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
            if (lower.endsWith(".css")) return "text/css";
            if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
            if (lower.endsWith(".json")) return "application/json";
            if (lower.endsWith(".svg")) return "image/svg+xml";
            if (lower.endsWith(".png")) return "image/png";
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
            if (lower.endsWith(".webp")) return "image/webp";
            if (lower.endsWith(".ico")) return "image/x-icon";
            return "application/octet-stream";
        }
    }

    public static final class AndroidBridge {
        private final Activity activity;

        AndroidBridge(Activity activity) {
            this.activity = activity;
        }

        @JavascriptInterface
        public boolean copyText(final String text) {
            if (text == null) return false;
            activity.runOnUiThread(new CopyClipTask(activity, text));
            return true;
        }

        @JavascriptInterface
        public void shareText(final String text) {
            if (text == null || text.trim().isEmpty()) return;
            activity.runOnUiThread(new ShareIntentTask(activity, text));
        }

        private static final class CopyClipTask implements Runnable {
            private final Activity act;
            private final String content;

            CopyClipTask(Activity act, String content) {
                this.act = act;
                this.content = content;
            }

            @Override
            public void run() {
                ClipboardManager cm = (ClipboardManager) act.getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null) {
                    cm.setPrimaryClip(ClipData.newPlainText("卫星躲猫猫暗号", content));
                }
            }
        }

        private static final class ShareIntentTask implements Runnable {
            private final Activity act;
            private final String content;

            ShareIntentTask(Activity act, String content) {
                this.act = act;
                this.content = content;
            }

            @Override
            public void run() {
                try {
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType("text/plain");
                    send.putExtra(Intent.EXTRA_TEXT, content);
                    Intent chooser = Intent.createChooser(send, "发送躲猫猫挑战给好友");
                    act.startActivity(chooser);
                } catch (Exception ignored) {
                }
            }
        }

        @JavascriptInterface
        public String readClipboard() {
            try {
                ClipboardManager cm = (ClipboardManager) activity.getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null && cm.hasPrimaryClip() && cm.getPrimaryClip() != null && cm.getPrimaryClip().getItemCount() > 0) {
                    CharSequence cs = cm.getPrimaryClip().getItemAt(0).coerceToText(activity);
                    if (cs != null) {
                        String s = cs.toString();
                        if (s.contains("whs1.")) {
                            return s;
                        }
                    }
                }
            } catch (Exception ignored) {
            }
            return "";
        }
    }
}
