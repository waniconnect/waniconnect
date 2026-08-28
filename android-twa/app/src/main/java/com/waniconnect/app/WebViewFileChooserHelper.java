package com.waniconnect.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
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
 * Handles WebView {@link WebChromeClient#onShowFileChooser} via the system document picker.
 * No CAMERA permission — users pick photos/PDFs from gallery/files (same as Play v2 footprint).
 */
public class WebViewFileChooserHelper {

    private static final String TAG = "WebViewFileChooser";

    private final AppCompatActivity activity;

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
        if (filePathCallback != null) {
            filePathCallback.onReceiveValue(null);
        }
        filePathCallback = callback;

        try {
            chooserLauncher.launch(buildChooserIntent(params));
            return true;
        } catch (ActivityNotFoundException ex) {
            Log.e(TAG, "No activity found to handle file chooser", ex);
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

        Intent pickIntent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        pickIntent.addCategory(Intent.CATEGORY_OPENABLE);
        pickIntent.setType(resolvePrimaryMimeType(acceptTypes));
        if (allowMultiple) {
            pickIntent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        }
        pickIntent.putExtra(Intent.EXTRA_MIME_TYPES, buildExtraMimeTypes(acceptTypes));
        pickIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);

        return Intent.createChooser(pickIntent, activity.getString(R.string.webview_file_chooser_title));
    }

    private void deliverParsedResult(int resultCode, @Nullable Intent data) {
        if (filePathCallback == null) {
            return;
        }

        Uri[] uris = parseResultUris(resultCode, data);
        if (uris != null) {
            for (Uri uri : uris) {
                if (uri == null) {
                    continue;
                }
                try {
                    activity.grantUriPermission(
                            activity.getPackageName(),
                            uri,
                            Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
                        final int takeFlags = data != null
                                ? data.getFlags() & (Intent.FLAG_GRANT_READ_URI_PERMISSION
                                | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
                                : Intent.FLAG_GRANT_READ_URI_PERMISSION;
                        if (takeFlags != 0) {
                            activity.getContentResolver().takePersistableUriPermission(uri, takeFlags);
                        }
                    }
                } catch (SecurityException ex) {
                    Log.w(TAG, "Unable to persist URI permission for " + uri, ex);
                }
            }
        }

        filePathCallback.onReceiveValue(uris);
        filePathCallback = null;
    }

    @Nullable
    private Uri[] parseResultUris(int resultCode, @Nullable Intent data) {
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
            filePathCallback.onReceiveValue(null);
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
