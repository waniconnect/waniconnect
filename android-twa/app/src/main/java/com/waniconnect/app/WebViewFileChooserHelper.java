package com.waniconnect.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Log;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Handles WebView {@link WebChromeClient#onShowFileChooser} for profile photos / selfie uploads.
 *
 * Uses {@link Intent#ACTION_GET_CONTENT} (one-shot read) — not persistable document grants —
 * so gallery/Photos URIs work reliably inside WebView without CAMERA permission.
 */
public class WebViewFileChooserHelper {

    private static final String TAG = "WebViewFileChooser";

    private final AppCompatActivity activity;

    @Nullable
    private ValueCallback<Uri[]> filePathCallback;

    private final ActivityResultLauncher<Intent> chooserLauncher;

    public WebViewFileChooserHelper(@NonNull AppCompatActivity activity, @NonNull String fileProviderAuthority) {
        this.activity = activity;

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
        String primaryType = resolvePrimaryMimeType(acceptTypes);
        String[] extraTypes = buildExtraMimeTypes(acceptTypes);

        Intent pickIntent = new Intent(Intent.ACTION_GET_CONTENT);
        pickIntent.addCategory(Intent.CATEGORY_OPENABLE);
        pickIntent.setType(primaryType);
        if (allowMultiple) {
            pickIntent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        }
        if (extraTypes.length > 0 && !(extraTypes.length == 1 && "*/*".equals(extraTypes[0]))) {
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
            // Official parser when available (API 21+).
            uris = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
        } catch (RuntimeException ex) {
            Log.w(TAG, "FileChooserParams.parseResult failed; falling back", ex);
            uris = parseResultUrisFallback(resultCode, data);
        }

        try {
            callback.onReceiveValue(uris);
        } catch (RuntimeException ex) {
            Log.e(TAG, "filePathCallback.onReceiveValue failed", ex);
        }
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
            String type = raw.trim().toLowerCase();
            if (type.equals("image/*") || type.startsWith("image/") || type.equals(".jpg")
                    || type.equals(".jpeg") || type.equals(".png")) {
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
            String type = raw.trim().toLowerCase();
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
                String type = raw.trim().toLowerCase();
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
