package com.waniconnect.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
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
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Handles WebView {@link WebChromeClient#onShowFileChooser} for profile photos / selfie uploads.
 *
 * Uses {@link Intent#ACTION_GET_CONTENT} (one-shot read). Selected content:// URIs are copied into
 * app cache with a real filename + extension so Chromium's &lt;input type=file accept&gt; matching
 * and File.type resolution work (Android Photo Picker often returns blank MIME / no extension).
 */
public class WebViewFileChooserHelper {

    private static final String TAG = "WebViewFileChooser";
    private static final String UPLOAD_CACHE_DIR = "uploads";

    private final AppCompatActivity activity;
    private final String fileProviderAuthority;

    @Nullable
    private ValueCallback<Uri[]> filePathCallback;

    private final ActivityResultLauncher<Intent> chooserLauncher;

    public WebViewFileChooserHelper(@NonNull AppCompatActivity activity, @NonNull String fileProviderAuthority) {
        this.activity = activity;
        this.fileProviderAuthority = fileProviderAuthority;

        chooserLauncher = activity.registerForActivityResult(
                new ActivityResultContracts.StartActivityForResult(),
                result -> deliverParsedResult(result.getResultCode(), result.getData()));
    }

    public boolean onShowFileChooser(
            @NonNull WebView webView,
            @NonNull ValueCallback<Uri[]> callback,
            @NonNull WebChromeClient.FileChooserParams params) {
        // Cancel any previous pending callback before replacing it.
        cancelCallback();
        filePathCallback = callback;

        try {
            chooserLauncher.launch(buildChooserIntent(params));
            return true;
        } catch (ActivityNotFoundException ex) {
            Log.e(TAG, "No activity found to handle file chooser", ex);
            cancelCallback();
            return false;
        } catch (RuntimeException ex) {
            // OEM / intent resolution failures must never crash the activity.
            Log.e(TAG, "Failed to launch file chooser", ex);
            cancelCallback();
            return false;
        }
    }

    public void onDestroy() {
        cancelCallback();
    }

    private Intent buildChooserIntent(WebChromeClient.FileChooserParams params) {
        boolean allowMultiple = params.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE;
        String[] acceptTypes = params.getAcceptTypes();
        // Prefer image/* for gallery picks so Photo Picker is not locked to a single subtype.
        String primaryType = acceptsImagesOnly(acceptTypes) ? "image/*" : resolvePrimaryMimeType(acceptTypes);
        String[] extraTypes = buildExtraMimeTypes(acceptTypes);

        Intent pickIntent = new Intent(Intent.ACTION_GET_CONTENT);
        pickIntent.addCategory(Intent.CATEGORY_OPENABLE);
        pickIntent.setType(primaryType);
        pickIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        if (allowMultiple) {
            pickIntent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        }
        if (extraTypes.length > 0
                && !("image/*".equals(primaryType) && acceptsImagesOnly(acceptTypes))
                && !(extraTypes.length == 1 && "*/*".equals(extraTypes[0]))) {
            pickIntent.putExtra(Intent.EXTRA_MIME_TYPES, extraTypes);
        }

        return Intent.createChooser(pickIntent, activity.getString(R.string.webview_file_chooser_title));
    }

    private void deliverParsedResult(int resultCode, @Nullable Intent data) {
        ValueCallback<Uri[]> callback = filePathCallback;
        filePathCallback = null;
        if (callback == null) {
            return;
        }

        Uri[] uris = null;
        try {
            uris = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
        } catch (RuntimeException ex) {
            Log.w(TAG, "FileChooserParams.parseResult failed; falling back", ex);
            uris = parseResultUrisFallback(resultCode, data);
        }

        if (uris != null && uris.length > 0) {
            uris = materializeReadableUris(uris);
        }

        try {
            callback.onReceiveValue(uris);
        } catch (RuntimeException ex) {
            Log.e(TAG, "filePathCallback.onReceiveValue failed", ex);
        }
    }

    /**
     * Copy content:// picks into cache with a proper extension so WebView File.type / accept work.
     */
    @Nullable
    private Uri[] materializeReadableUris(@NonNull Uri[] sourceUris) {
        List<Uri> out = new ArrayList<>(sourceUris.length);
        for (Uri source : sourceUris) {
            if (source == null) {
                continue;
            }
            Uri local = copyToUploadCache(source);
            if (local != null) {
                out.add(local);
            } else {
                // Fall back to original URI rather than dropping the pick entirely.
                Log.w(TAG, "Cache copy failed; passing original URI " + source);
                try {
                    activity.grantUriPermission(
                            activity.getPackageName(),
                            source,
                            Intent.FLAG_GRANT_READ_URI_PERMISSION);
                } catch (SecurityException ignored) {
                    // no-op
                }
                out.add(source);
            }
        }
        return out.isEmpty() ? null : out.toArray(new Uri[0]);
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

        // Prune old cached picks so cache does not grow unbounded.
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
            activity.grantUriPermission(
                    activity.getPackageName(),
                    shared,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Log.i(TAG, "Materialized pick mime=" + safeMime + " ext=" + ext + " size=" + dest.length());
            return shared;
        } catch (RuntimeException ex) {
            Log.e(TAG, "FileProvider URI failed", ex);
            return Uri.fromFile(dest);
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

    @Nullable
    private Uri[] parseResultUrisFallback(int resultCode, @Nullable Intent data) {
        if (resultCode != Activity.RESULT_OK || data == null) {
            return null;
        }

        ClipData clipData = data.getClipData();
        if (clipData != null && clipData.getItemCount() > 0) {
            List<Uri> uris = new ArrayList<>();
            for (int i = 0; i < clipData.getItemCount(); i++) {
                Uri uri = clipData.getItemAt(i).getUri();
                if (uri != null) {
                    uris.add(uri);
                }
            }
            return uris.isEmpty() ? null : uris.toArray(new Uri[0]);
        }

        Uri single = data.getData();
        return single != null ? new Uri[]{single} : null;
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

    private boolean acceptsImagesOnly(@Nullable String[] acceptTypes) {
        if (acceptTypes == null || acceptTypes.length == 0) {
            return false;
        }
        boolean sawImage = false;
        for (String raw : acceptTypes) {
            if (raw == null || raw.trim().isEmpty()) {
                continue;
            }
            String type = raw.trim().toLowerCase(Locale.US);
            if (type.equals("image/*") || type.startsWith("image/") || type.equals(".jpg")
                    || type.equals(".jpeg") || type.equals(".png") || type.equals(".webp")) {
                sawImage = true;
                continue;
            }
            if (type.equals("application/pdf") || type.equals(".pdf") || type.contains("pdf")) {
                return false;
            }
        }
        return sawImage;
    }

    private String resolvePrimaryMimeType(@Nullable String[] acceptTypes) {
        if (acceptTypes == null || acceptTypes.length == 0) {
            return "*/*";
        }
        for (String raw : acceptTypes) {
            if (raw == null || raw.trim().isEmpty()) {
                continue;
            }
            String type = raw.trim().toLowerCase(Locale.US);
            if (type.contains("/")) {
                return type;
            }
            if (type.equals(".jpg") || type.equals(".jpeg")) {
                return "image/jpeg";
            }
            if (type.equals(".png")) {
                return "image/png";
            }
            if (type.equals(".pdf")) {
                return "application/pdf";
            }
        }
        if (acceptsImagesOnly(acceptTypes)) {
            return "image/*";
        }
        return "*/*";
    }

    private String[] buildExtraMimeTypes(@Nullable String[] acceptTypes) {
        Set<String> mimeTypes = new LinkedHashSet<>();
        if (acceptTypes != null) {
            for (String raw : acceptTypes) {
                if (raw == null || raw.trim().isEmpty()) {
                    continue;
                }
                String type = raw.trim().toLowerCase(Locale.US);
                if (type.contains("/")) {
                    mimeTypes.add(type);
                } else if (type.equals(".jpg") || type.equals(".jpeg")) {
                    mimeTypes.add("image/jpeg");
                } else if (type.equals(".png")) {
                    mimeTypes.add("image/png");
                } else if (type.equals(".pdf")) {
                    mimeTypes.add("application/pdf");
                }
            }
        }
        if (mimeTypes.isEmpty()) {
            mimeTypes.add("*/*");
        }
        return mimeTypes.toArray(new String[0]);
    }
}
