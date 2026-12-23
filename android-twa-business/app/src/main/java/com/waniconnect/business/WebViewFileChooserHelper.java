package com.waniconnect.business;

import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.util.Log;
import android.webkit.MimeTypeMap;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * WebView {@link WebChromeClient#onShowFileChooser} for profile photos / selfie uploads.
 *
 * Uses AndroidX {@link ActivityResultContracts.GetContent} / {@link ActivityResultContracts.GetMultipleContents}
 * (not Intent.createChooser + FileChooserParams.parseResult) — MIUI/Photo Picker often returns
 * results that parseResult treats as cancel, which yields an empty &lt;input type=file&gt; FileList.
 *
 * Selected URIs are copied into app-cache with a real filename/extension and exposed via FileProvider,
 * with read grants to the current WebView package (separate UID from the host app on many devices).
 */
public class WebViewFileChooserHelper {

    private static final String TAG = "WebViewFileChooser";
    private static final String UPLOAD_CACHE_DIR = "uploads";

    private final AppCompatActivity activity;
    private final String fileProviderAuthority;

    @Nullable
    private ValueCallback<Uri[]> filePathCallback;

    @Nullable
    private WeakReference<WebView> webViewRef;

    private final ActivityResultLauncher<String> singleContentLauncher;
    private final ActivityResultLauncher<String> multipleContentLauncher;

    public WebViewFileChooserHelper(@NonNull AppCompatActivity activity, @NonNull String fileProviderAuthority) {
        this.activity = activity;
        this.fileProviderAuthority = fileProviderAuthority;

        singleContentLauncher = activity.registerForActivityResult(
                new ActivityResultContracts.GetContent(),
                uri -> deliverUris(uri != null ? new Uri[]{uri} : null));

        multipleContentLauncher = activity.registerForActivityResult(
                new ActivityResultContracts.GetMultipleContents(),
                uris -> {
                    if (uris == null || uris.isEmpty()) {
                        deliverUris(null);
                    } else {
                        deliverUris(uris.toArray(new Uri[0]));
                    }
                });
    }

    public boolean onShowFileChooser(
            @NonNull WebView webView,
            @NonNull ValueCallback<Uri[]> callback,
            @NonNull WebChromeClient.FileChooserParams params) {
        cancelCallback();
        filePathCallback = callback;
        webViewRef = new WeakReference<>(webView);

        boolean allowMultiple = params.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE;
        String mime = resolveLaunchMime(params.getAcceptTypes());
        Log.i(TAG, "Launch GetContent mime=" + mime + " multiple=" + allowMultiple);

        try {
            if (allowMultiple) {
                multipleContentLauncher.launch(mime);
            } else {
                singleContentLauncher.launch(mime);
            }
            return true;
        } catch (ActivityNotFoundException ex) {
            Log.e(TAG, "No activity for GetContent", ex);
            cancelCallback();
            return false;
        } catch (RuntimeException ex) {
            Log.e(TAG, "Failed to launch GetContent", ex);
            cancelCallback();
            return false;
        }
    }

    public void onDestroy() {
        cancelCallback();
        webViewRef = null;
    }

    /**
     * QA / smoke: deliver a content Uri through the same materialize + callback path used in production.
     * Returns false if there is no pending WebView file callback.
     */
    public boolean debugDeliverUri(@NonNull Uri uri) {
        if (filePathCallback == null) {
            Log.w(TAG, "debugDeliverUri: no pending callback");
            return false;
        }
        deliverUris(new Uri[]{uri});
        return true;
    }

    /**
     * QA / smoke: materialize a Uri the same way production does (no WebView callback required).
     */
    @Nullable
    public Uri debugMaterialize(@NonNull Uri source) {
        return copyToUploadCache(source);
    }

    private void deliverUris(@Nullable Uri[] sourceUris) {
        ValueCallback<Uri[]> callback = filePathCallback;
        filePathCallback = null;
        if (callback == null) {
            Log.w(TAG, "deliverUris: callback already cleared");
            return;
        }

        if (sourceUris == null || sourceUris.length == 0) {
            Log.i(TAG, "deliverUris: user cancelled / empty");
            safeReceive(callback, null);
            return;
        }

        Log.i(TAG, "deliverUris: incoming count=" + sourceUris.length + " first=" + sourceUris[0]);
        Uri[] materialized = materializeReadableUris(sourceUris);
        if (materialized == null || materialized.length == 0) {
            Log.e(TAG, "deliverUris: materialize produced nothing; cancelling");
            safeReceive(callback, null);
            return;
        }

        Log.i(TAG, "deliverUris: delivering count=" + materialized.length + " first=" + materialized[0]);
        safeReceive(callback, materialized);
    }

    private static void safeReceive(@NonNull ValueCallback<Uri[]> callback, @Nullable Uri[] uris) {
        try {
            callback.onReceiveValue(uris);
        } catch (RuntimeException ex) {
            Log.e(TAG, "onReceiveValue failed", ex);
        }
    }

    @Nullable
    private Uri[] materializeReadableUris(@NonNull Uri[] sourceUris) {
        List<Uri> out = new ArrayList<>(sourceUris.length);
        for (Uri source : sourceUris) {
            if (source == null) {
                continue;
            }
            Uri local = copyToUploadCache(source);
            if (local != null) {
                grantReadToWebViewAndSelf(local);
                out.add(local);
            } else {
                Log.w(TAG, "Cache copy failed; granting original URI " + source);
                grantReadToWebViewAndSelf(source);
                out.add(source);
            }
        }
        return out.isEmpty() ? null : out.toArray(new Uri[0]);
    }

    private void grantReadToWebViewAndSelf(@NonNull Uri uri) {
        int flags = Intent.FLAG_GRANT_READ_URI_PERMISSION;
        try {
            activity.grantUriPermission(activity.getPackageName(), uri, flags);
        } catch (SecurityException ex) {
            Log.w(TAG, "grant self failed", ex);
        }
        try {
            PackageInfo webViewPkg = WebView.getCurrentWebViewPackage();
            if (webViewPkg != null && webViewPkg.packageName != null) {
                activity.grantUriPermission(webViewPkg.packageName, uri, flags);
                Log.i(TAG, "Granted read to WebView package " + webViewPkg.packageName);
            }
        } catch (RuntimeException ex) {
            Log.w(TAG, "WebView.getCurrentWebViewPackage grant failed", ex);
        }
        // Common WebView package ids across OEMs / updates.
        for (String pkg : new String[]{
                "com.google.android.webview",
                "com.android.webview",
                "com.google.android.gms.webview",
                "com.android.chrome"
        }) {
            try {
                activity.grantUriPermission(pkg, uri, flags);
            } catch (SecurityException ignored) {
                // Package may be absent.
            }
        }
    }

    @Nullable
    private Uri copyToUploadCache(@NonNull Uri source) {
        ContentResolver resolver = activity.getContentResolver();
        String mime = null;
        try {
            mime = resolver.getType(source);
        } catch (RuntimeException ex) {
            Log.w(TAG, "getType failed for " + source, ex);
        }

        String displayName = queryDisplayName(resolver, source);
        String ext = extensionFor(mime, displayName);
        String safeMime = normalizeImageMime(mime, ext);

        File dir = new File(activity.getCacheDir(), UPLOAD_CACHE_DIR);
        if (!dir.exists() && !dir.mkdirs()) {
            Log.e(TAG, "Unable to create upload cache dir");
            return null;
        }
        pruneUploadCache(dir);

        File dest = new File(dir, "pick_" + System.currentTimeMillis() + "." + ext);
        try (InputStream in = resolver.openInputStream(source);
             OutputStream output = new FileOutputStream(dest)) {
            if (in == null) {
                Log.e(TAG, "openInputStream returned null for " + source);
                return null;
            }
            byte[] buffer = new byte[8192];
            int read;
            long total = 0;
            while ((read = in.read(buffer)) != -1) {
                output.write(buffer, 0, read);
                total += read;
            }
            output.flush();
            if (total <= 0) {
                //noinspection ResultOfMethodCallIgnored
                dest.delete();
                Log.e(TAG, "Copied zero bytes from " + source);
                return null;
            }
        } catch (Exception ex) {
            Log.e(TAG, "Failed to copy pick into cache", ex);
            //noinspection ResultOfMethodCallIgnored
            dest.delete();
            return null;
        }

        try {
            Uri shared = FileProvider.getUriForFile(activity, fileProviderAuthority, dest);
            Log.i(TAG, "Materialized pick mime=" + safeMime + " ext=" + ext
                    + " size=" + dest.length() + " uri=" + shared);
            return shared;
        } catch (RuntimeException ex) {
            Log.e(TAG, "FileProvider URI failed", ex);
            return null;
        }
    }

    private static void pruneUploadCache(@NonNull File dir) {
        File[] files = dir.listFiles();
        if (files == null || files.length < 12) {
            return;
        }
        long cutoff = System.currentTimeMillis() - (24L * 60L * 60L * 1000L);
        for (File file : files) {
            if (file.isFile() && file.lastModified() < cutoff) {
                //noinspection ResultOfMethodCallIgnored
                file.delete();
            }
        }
    }

    @Nullable
    private static String queryDisplayName(@NonNull ContentResolver resolver, @NonNull Uri uri) {
        try (Cursor cursor = resolver.query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) {
                    return cursor.getString(idx);
                }
            }
        } catch (RuntimeException ex) {
            Log.w(TAG, "DISPLAY_NAME query failed", ex);
        }
        return null;
    }

    @NonNull
    private static String extensionFor(@Nullable String mime, @Nullable String displayName) {
        if (displayName != null) {
            String lower = displayName.toLowerCase(Locale.US);
            if (lower.endsWith(".png")) return "png";
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "jpg";
            if (lower.endsWith(".webp")) return "webp";
        }
        if (mime != null) {
            String fromMime = MimeTypeMap.getSingleton().getExtensionFromMimeType(mime);
            if (fromMime != null && !fromMime.isEmpty()) {
                return fromMime;
            }
            String lowerMime = mime.toLowerCase(Locale.US);
            if (lowerMime.contains("png")) return "png";
            if (lowerMime.contains("webp")) return "webp";
            if (lowerMime.contains("jpeg") || lowerMime.contains("jpg")) return "jpg";
        }
        return "jpg";
    }

    @NonNull
    private static String normalizeImageMime(@Nullable String mime, @NonNull String ext) {
        if (mime != null && mime.startsWith("image/")) {
            if ("image/jpg".equalsIgnoreCase(mime)) return "image/jpeg";
            return mime;
        }
        if ("png".equals(ext)) return "image/png";
        if ("webp".equals(ext)) return "image/webp";
        return "image/jpeg";
    }

    private void cancelCallback() {
        if (filePathCallback != null) {
            try {
                filePathCallback.onReceiveValue(null);
            } catch (RuntimeException ex) {
                Log.w(TAG, "cancelCallback onReceiveValue failed", ex);
            }
            filePathCallback = null;
        }
    }

    @NonNull
    private String resolveLaunchMime(@Nullable String[] acceptTypes) {
        if (acceptTypes == null || acceptTypes.length == 0) {
            return "*/*";
        }
        boolean sawImage = false;
        boolean sawPdf = false;
        for (String raw : acceptTypes) {
            if (raw == null || raw.trim().isEmpty()) {
                continue;
            }
            String type = raw.trim().toLowerCase(Locale.US);
            if (type.equals("image/*") || type.startsWith("image/")
                    || type.equals(".jpg") || type.equals(".jpeg")
                    || type.equals(".png") || type.equals(".webp")) {
                sawImage = true;
            } else if (type.contains("pdf") || type.equals(".pdf")) {
                sawPdf = true;
            }
        }
        if (sawImage && !sawPdf) {
            return "image/*";
        }
        if (sawPdf && !sawImage) {
            return "application/pdf";
        }
        return "*/*";
    }
}
