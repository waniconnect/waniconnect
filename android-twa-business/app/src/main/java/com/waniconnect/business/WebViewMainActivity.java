package com.waniconnect.business;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.text.TextUtils;
import android.util.Log;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.SslErrorHandler;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.ProgressBar;
import android.widget.TextView;

import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import android.content.pm.ApplicationInfo;

import java.lang.ref.WeakReference;

/**
 * Primary launcher for Wani Connect (WebView shell).
 * Replaces the Bubblewrap TWA launcher for Phase 1 migration.
 */
public class WebViewMainActivity extends AppCompatActivity {

    private static final String TAG = "WebViewMain";
    private static final String LAUNCH_URL = "https://waniconnect.com/business";
    private static final int REQUEST_POST_NOTIFICATIONS = 4108;

    private static WeakReference<WebViewMainActivity> activeInstance;

    private WebView webView;
    private ProgressBar progressBar;
    private View offlinePanel;
    private TextView offlineMessage;
    private String pendingUrl;
    private WebViewFileChooserHelper fileChooserHelper;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        boolean debuggable = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        if (!debuggable) {
            WebView.setWebContentsDebuggingEnabled(false);
        }

        fileChooserHelper = new WebViewFileChooserHelper(
                this,
                getPackageName() + ".fileprovider");

        // Android 15+ enforces edge-to-edge when targeting SDK 35+.
        // Use our helper (not androidx EdgeToEdge) to avoid deprecated bar-color APIs.
        setContentView(R.layout.activity_webview_main);
        View root = findViewById(R.id.webview_root);
        webView = findViewById(R.id.webview);
        if (root != null) {
            // IME clearance is native root padding only (do not also subtract inset in JS).
            WaniEdgeToEdge.enable(this, root, webView);
        }
        progressBar = findViewById(R.id.webview_progress);
        offlinePanel = findViewById(R.id.offline_panel);
        offlineMessage = findViewById(R.id.offline_message);
        Button retryButton = findViewById(R.id.offline_retry);

        configureWebView(webView);
        retryButton.setOnClickListener(v -> reloadCurrentPage());

        WaniNotificationHelper.ensureChannel(this);

        String launchUrl = resolveLaunchUrl(getIntent());
        pendingUrl = launchUrl;
        logDefaultUserAgent();

        if (!isNetworkAvailable()) {
            showOfflinePanel(getString(R.string.webview_offline_message));
            return;
        }

        loadUrl(launchUrl);
        activeInstance = new WeakReference<>(this);
    }

    @Nullable
    public static WebViewMainActivity currentActivity() {
        return activeInstance != null ? activeInstance.get() : null;
    }

    /** Hands the native FCM token to the loaded React app (cookie-authenticated axios). */
    public void registerFcmTokenViaJs(String token) {
        if (webView == null || TextUtils.isEmpty(token)) {
            return;
        }
        runOnUiThread(() -> {
            String quoted;
            try {
                quoted = org.json.JSONObject.quote(token);
            } catch (Exception ex) {
                Log.w(TAG, "Failed to quote FCM token for JS relay", ex);
                return;
            }
            webView.evaluateJavascript(
                    "(function(){try{if(window.__waniNativePush&&window.__waniNativePush.registerToken){"
                            + "window.__waniNativePush.registerToken("
                            + quoted
                            + ");}}catch(e){}})()",
                    null);
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String launchUrl = resolveLaunchUrl(intent);
        if (launchUrl == null) {
            return;
        }
        pendingUrl = launchUrl;
        if (isNetworkAvailable()) {
            hideOfflinePanel();
            loadUrl(launchUrl);
        } else {
            showOfflinePanel(getString(R.string.webview_offline_message));
        }
    }

    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        if (webView.canGoBack()) {
            webView.goBack();
            return;
        }
        webView.evaluateJavascript(
                "(function(){var s=window.history&&window.history.state;"
                        + "return s&&typeof s.idx==='number'&&s.idx>0;})()",
                value -> {
                    if ("true".equals(value)) {
                        webView.evaluateJavascript("window.history.back()", null);
                    } else {
                        WebViewMainActivity.super.onBackPressed();
                    }
                });
    }

    @Override
    protected void onResume() {
        super.onResume();
        WaniPushRegistrar.syncRegistration(this);
    }

    @Override
    public void onRequestPermissionsResult(
            int requestCode,
            String[] permissions,
            int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQUEST_POST_NOTIFICATIONS) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                WaniPushRegistrar.syncRegistration(this);
            }
        }
    }

    /** Called from {@link WaniPushBridge} when the user enables push in Settings. */
    public void ensurePushPermissionAndRegister() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                        this,
                        new String[] { Manifest.permission.POST_NOTIFICATIONS },
                        REQUEST_POST_NOTIFICATIONS);
                return;
            }
        }
        WaniPushRegistrar.syncRegistration(this);
    }

    @Override
    protected void onPause() {
        flushCookiesToDisk();
        super.onPause();
    }

    private void flushCookiesToDisk() {
        try {
            CookieManager.getInstance().flush();
        } catch (Exception ex) {
            Log.w(TAG, "Failed to flush WebView cookies", ex);
        }
    }

    @Override
    protected void onDestroy() {
        if (fileChooserHelper != null) {
            fileChooserHelper.onDestroy();
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        if (activeInstance != null && activeInstance.get() == this) {
            activeInstance = null;
        }
        super.onDestroy();
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void configureWebView(WebView view) {
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        // file:// stays blocked; content:// must be allowed so <input type=file> gallery
        // picks (profile photos / selfie) can be read by WebView without crashing.
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN) {
            settings.setAllowFileAccessFromFileURLs(false);
            settings.setAllowUniversalAccessFromFileURLs(false);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.setSafeBrowsingEnabled(true);
        }
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setSupportMultipleWindows(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(view, true);

        view.setWebViewClient(new SecureWebViewClient());
        view.setWebChromeClient(new SecureWebChromeClient());
        view.addJavascriptInterface(new WaniPushBridge(this), "WaniAndroidBridge");
    }

    private final class SecureWebChromeClient extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(
                WebView view,
                ValueCallback<Uri[]> filePathCallback,
                FileChooserParams fileChooserParams) {
            try {
                return fileChooserHelper.onShowFileChooser(view, filePathCallback, fileChooserParams);
            } catch (RuntimeException ex) {
                Log.e(TAG, "onShowFileChooser failed", ex);
                if (filePathCallback != null) {
                    try {
                        filePathCallback.onReceiveValue(null);
                    } catch (RuntimeException ignored) {
                        // no-op
                    }
                }
                return false;
            }
        }

        @Override
        public boolean onCreateWindow(
                WebView view,
                boolean isDialog,
                boolean isUserGesture,
                Message resultMsg) {
            if (!isUserGesture || resultMsg == null) {
                return false;
            }

            WebView popup = new WebView(view.getContext());
            popup.setWebViewClient(new WebViewClient() {
                @Override
                public boolean shouldOverrideUrlLoading(WebView child, WebResourceRequest request) {
                    if (request == null || request.getUrl() == null) {
                        return false;
                    }
                    handleNavigationRequest(request.getUrl().toString());
                    child.destroy();
                    return true;
                }

                @SuppressWarnings("deprecation")
                @Override
                public boolean shouldOverrideUrlLoading(WebView child, String url) {
                    handleNavigationRequest(url);
                    child.destroy();
                    return true;
                }
            });

            WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
            transport.setWebView(popup);
            resultMsg.sendToTarget();
            return true;
        }
    }

    private void logDefaultUserAgent() {
        String userAgent = webView.getSettings().getUserAgentString();
        Log.i(TAG, "Default WebView User-Agent: " + userAgent);
    }

    private void loadUrl(String url) {
        pendingUrl = url;
        hideOfflinePanel();
        progressBar.setVisibility(View.VISIBLE);
        webView.loadUrl(url);
    }

    private void reloadCurrentPage() {
        if (!isNetworkAvailable()) {
            showOfflinePanel(getString(R.string.webview_offline_message));
            return;
        }
        String url = pendingUrl != null ? pendingUrl : LAUNCH_URL;
        loadUrl(url);
    }

    private boolean isNetworkAvailable() {
        ConnectivityManager connectivityManager =
                (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        if (connectivityManager == null) {
            return false;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            android.net.Network network = connectivityManager.getActiveNetwork();
            if (network == null) {
                return false;
            }
            NetworkCapabilities capabilities =
                    connectivityManager.getNetworkCapabilities(network);
            return capabilities != null
                    && (capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                    || capabilities.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)
                    || capabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET));
        }
        @SuppressWarnings("deprecation")
        android.net.NetworkInfo networkInfo = connectivityManager.getActiveNetworkInfo();
        return networkInfo != null && networkInfo.isConnected();
    }

    private void showOfflinePanel(String message) {
        offlineMessage.setText(message);
        offlinePanel.setVisibility(View.VISIBLE);
        progressBar.setVisibility(View.GONE);
    }

    private void hideOfflinePanel() {
        offlinePanel.setVisibility(View.GONE);
    }

    @Nullable
    private String resolveLaunchUrl(@Nullable Intent intent) {
        if (intent == null) {
            return LAUNCH_URL;
        }
        Uri data = intent.getData();
        if (data != null && WebViewUrlPolicy.isApprovedNavigationUrl(data.toString())) {
            return data.toString();
        }
        return LAUNCH_URL;
    }

    private void openExternalUrl(String url) {
        if (TextUtils.isEmpty(url)) {
            return;
        }

        if (url.startsWith("intent://")) {
            openIntentSchemeUrl(url);
            return;
        }

        Uri uri = Uri.parse(url);
        Intent externalIntent;
        if (WebViewUrlPolicy.isExternalScheme(url)) {
            externalIntent = new Intent(Intent.ACTION_VIEW, uri);
        } else {
            externalIntent = new Intent(Intent.ACTION_VIEW, uri);
            externalIntent.addCategory(Intent.CATEGORY_BROWSABLE);
        }
        externalIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(externalIntent);
        } catch (ActivityNotFoundException ex) {
            Log.w(TAG, "No activity found to open external URL: " + url, ex);
        }
    }

    private void openIntentSchemeUrl(String url) {
        try {
            Intent intent = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
            if (intent.resolveActivity(getPackageManager()) != null) {
                startActivity(intent);
                return;
            }
            String fallback = intent.getStringExtra("browser_fallback_url");
            if (!TextUtils.isEmpty(fallback)) {
                openExternalUrl(fallback);
            }
        } catch (Exception ex) {
            Log.w(TAG, "Failed to parse intent URL: " + url, ex);
        }
    }

    private void handleNavigationRequest(String url) {
        if (WebViewUrlPolicy.isApprovedNavigationUrl(url)) {
            loadUrl(url);
            return;
        }
        openExternalUrl(url);
    }

    private boolean handleTopLevelNavigation(String url) {
        if (WebViewUrlPolicy.isApprovedNavigationUrl(url)) {
            return false;
        }
        openExternalUrl(url);
        return true;
    }

    private final class SecureWebViewClient extends WebViewClient {

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (request == null || request.getUrl() == null) {
                return false;
            }
            return handleTopLevelNavigation(request.getUrl().toString());
        }

        @SuppressWarnings("deprecation")
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return handleTopLevelNavigation(url);
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            progressBar.setVisibility(View.GONE);
            hideOfflinePanel();
            if (url != null && url.contains("waniconnect.com")) {
                WaniPushRegistrar.syncRegistration(WebViewMainActivity.this);
                view.evaluateJavascript(
                        "(function(){try{if(window.__waniNativePush&&window.__waniNativePush.syncFromNative){"
                                + "window.__waniNativePush.syncFromNative();}}catch(e){}})()",
                        null);
            }
        }

        @Override
        public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
            handler.cancel();
            showOfflinePanel(getString(R.string.webview_ssl_error_message));
        }

        @Override
        public void onReceivedError(
                WebView view,
                WebResourceRequest request,
                WebResourceError error) {
            if (request == null || !request.isForMainFrame()) {
                return;
            }
            if (!isNetworkAvailable()) {
                showOfflinePanel(getString(R.string.webview_offline_message));
            }
        }

        @SuppressWarnings("deprecation")
        @Override
        public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
            if (!isNetworkAvailable()) {
                showOfflinePanel(getString(R.string.webview_offline_message));
            }
        }
    }
}
