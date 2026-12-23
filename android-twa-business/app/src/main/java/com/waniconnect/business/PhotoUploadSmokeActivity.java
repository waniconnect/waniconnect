package com.waniconnect.business;

import android.annotation.SuppressLint;
import android.content.ContentUris;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;

import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Adb-launchable smoke test for WebView photo picks (no manual taps required).
 *
 *   adb shell am start -n com.waniconnect.business/.PhotoUploadSmokeActivity
 *   adb exec-out run-as com.waniconnect.business cat files/photo-smoke-result.txt
 *   # or:
 *   adb shell cat /sdcard/Android/data/com.waniconnect.business/files/photo-smoke-result.txt
 *
 * Flow: load a file input → JS clicks it → onShowFileChooser auto-delivers a sample image
 * through the same materialize/FileProvider path as production → JS reports FileList.
 */
public class PhotoUploadSmokeActivity extends AppCompatActivity {

    private static final String TAG = "PhotoUploadSmoke";
    private static final String RESULT_FILE = "photo-smoke-result.txt";

    private TextView statusView;
    private WebViewFileChooserHelper fileChooserHelper;
    private boolean clickIssued;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        statusView = new TextView(this);
        statusView.setText("SMOKE_RUNNING");
        statusView.setPadding(48, 48, 48, 48);
        statusView.setTextSize(16f);

        fileChooserHelper = new WebViewFileChooserHelper(
                this, getPackageName() + ".fileprovider");

        WebView webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        webView.addJavascriptInterface(new Bridge(), "SmokeBridge");
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                if (clickIssued) {
                    return;
                }
                clickIssued = true;
                view.postDelayed(
                        () -> view.evaluateJavascript(
                                "document.getElementById('f').click()", null),
                        400);
            }
        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                    WebView view,
                    ValueCallback<Uri[]> filePathCallback,
                    FileChooserParams fileChooserParams) {
                Uri sample = findSampleImageUri();
                if (sample == null) {
                    writeResult("SMOKE_FAIL no_sample_image");
                    filePathCallback.onReceiveValue(null);
                    return true;
                }
                Log.i(TAG, "Auto-delivering sample uri=" + sample);
                Uri local = fileChooserHelper.debugMaterialize(sample);
                if (local == null) {
                    writeResult("SMOKE_FAIL materialize_null source=" + sample);
                    filePathCallback.onReceiveValue(null);
                    return true;
                }
                grantRead(local);
                Log.i(TAG, "onReceiveValue local=" + local);
                filePathCallback.onReceiveValue(new Uri[]{local});
                writeStatus("Delivered — waiting for JS…");
                return true;
            }
        });

        FrameLayout root = new FrameLayout(this);
        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT));
        root.addView(statusView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.WRAP_CONTENT));
        setContentView(root);

        String html = "<!DOCTYPE html><html><body>"
                + "<input id='f' type='file' accept='image/jpeg,image/png,image/jpg,.jpg,.jpeg,.png' />"
                + "<script>"
                + "document.getElementById('f').addEventListener('change', function(e) {"
                + "  var files = e.target.files || [];"
                + "  if (!files.length) {"
                + "    SmokeBridge.report('SMOKE_FAIL empty_filelist');"
                + "    return;"
                + "  }"
                + "  var f = files[0];"
                + "  SmokeBridge.report('SMOKE_PASS name=' + (f.name||'')"
                + "    + ' type=' + (f.type||'')"
                + "    + ' size=' + (f.size||0));"
                + "});"
                + "</script></body></html>";
        webView.loadDataWithBaseURL("https://waniconnect.com/business", html, "text/html", "UTF-8", null);

        statusView.postDelayed(() -> {
            CharSequence cur = statusView.getText();
            if (cur == null) {
                writeResult("SMOKE_FAIL timeout");
                return;
            }
            String s = cur.toString();
            if (s.startsWith("SMOKE_PASS") || s.startsWith("SMOKE_FAIL")) {
                return;
            }
            writeResult("SMOKE_FAIL timeout");
        }, 15000);
    }

    @Override
    protected void onDestroy() {
        if (fileChooserHelper != null) {
            fileChooserHelper.onDestroy();
        }
        super.onDestroy();
    }

    private final class Bridge {
        @JavascriptInterface
        public void report(String message) {
            Log.i(TAG, message);
            runOnUiThread(() -> writeResult(message));
        }
    }

    private void writeStatus(String message) {
        statusView.setText(message);
    }

    private void writeResult(String message) {
        statusView.setText(message);
        try {
            File out = new File(getExternalFilesDir(null), RESULT_FILE);
            try (FileOutputStream fos = new FileOutputStream(out, false)) {
                fos.write(message.getBytes(StandardCharsets.UTF_8));
            }
            Log.i(TAG, "Wrote " + out.getAbsolutePath() + " => " + message);
        } catch (Exception ex) {
            Log.e(TAG, "Failed writing smoke result", ex);
        }
    }

    private void grantRead(Uri uri) {
        int flags = Intent.FLAG_GRANT_READ_URI_PERMISSION;
        try {
            android.content.pm.PackageInfo webViewPkg = WebView.getCurrentWebViewPackage();
            if (webViewPkg != null && webViewPkg.packageName != null) {
                grantUriPermission(webViewPkg.packageName, uri, flags);
                Log.i(TAG, "Granted to " + webViewPkg.packageName);
            }
        } catch (RuntimeException ex) {
            Log.w(TAG, "WebView package grant failed", ex);
        }
        try {
            grantUriPermission(getPackageName(), uri, flags);
        } catch (SecurityException ignored) {
            // no-op
        }
    }

    @Nullable
    private Uri findSampleImageUri() {
        String[] projection = new String[]{
                MediaStore.Images.Media._ID,
                MediaStore.Images.Media.DISPLAY_NAME,
                MediaStore.Images.Media.MIME_TYPE
        };
        try (Cursor cursor = getContentResolver().query(
                MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                projection,
                null,
                null,
                MediaStore.Images.Media.DATE_ADDED + " DESC")) {
            if (cursor != null && cursor.moveToFirst()) {
                long id = cursor.getLong(0);
                Uri uri = ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id);
                Log.i(TAG, "Sample MediaStore uri=" + uri + " name=" + cursor.getString(1));
                return uri;
            }
        } catch (SecurityException ex) {
            Log.w(TAG, "MediaStore query denied; using embedded jpeg", ex);
        } catch (RuntimeException ex) {
            Log.w(TAG, "MediaStore query failed; using embedded jpeg", ex);
        }
        return createFallbackJpegUri();
    }

    @Nullable
    private Uri createFallbackJpegUri() {
        try {
            File dir = new File(getCacheDir(), "uploads");
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
            File fake = new File(dir, "smoke_pixel.jpg");
            // Minimal JPEG SOI/EOI with JFIF header — enough for Chromium to build a File.
            byte[] jpeg = new byte[]{
                    (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01,
                    0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, (byte) 0xFF, (byte) 0xD9
            };
            try (FileOutputStream fos = new FileOutputStream(fake)) {
                fos.write(jpeg);
            }
            return FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", fake);
        } catch (Exception ex) {
            Log.e(TAG, "Failed to create fallback jpeg", ex);
            return null;
        }
    }
}
