package com.waniconnect.app;

import android.app.Activity;
import android.os.Build;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

/**
 * Edge-to-edge setup without androidx.activity.EdgeToEdge (which still references
 * deprecated Window#setStatusBarColor / setNavigationBarColor and
 * LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES — flagged by Play Console).
 *
 * <p>Critical for chat: with {@code setDecorFitsSystemWindows(false)}, classic
 * {@code adjustResize} no longer shrinks the WebView for the IME. Pad the root with
 * {@link WindowInsetsCompat.Type#ime()} so the WebView sits above Gboard. Do not also
 * subtract the same inset in JS — that would double-shrink the composer.
 */
final class WaniEdgeToEdge {

    private WaniEdgeToEdge() {
    }

    static void enable(@NonNull Activity activity, @NonNull View root) {
        enable(activity, root, null);
    }

    static void enable(
            @NonNull Activity activity,
            @NonNull View root,
            @Nullable WebView webView) {
        Window window = activity.getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams attrs = window.getAttributes();
            // ALWAYS is the supported cutout mode for apps targeting SDK 35+.
            // Do not use LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES (deprecated).
            attrs.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
            window.setAttributes(attrs);
        }

        WindowInsetsControllerCompat controller =
                new WindowInsetsControllerCompat(window, root);
        controller.setAppearanceLightStatusBars(true);
        controller.setAppearanceLightNavigationBars(false);

        // Must include IME. Edge-to-edge (decorFitsSystemWindows=false) disables the
        // old adjustResize shrink; without Type.ime() padding the soft keyboard overlays
        // the WebView and chat's "Type a message…" stays hidden under Gboard.
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, windowInsets) -> {
            Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                            | WindowInsetsCompat.Type.displayCutout());
            Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
            int bottom = Math.max(bars.bottom, ime.bottom);
            v.setPadding(bars.left, bars.top, bars.right, bottom);

            // Tell the page that the shell already cleared the IME via view padding so
            // React must not subtract the same inset again (double-shrink).
            if (webView != null) {
                final boolean imeVisible = ime.bottom > bars.bottom + 8;
                webView.post(() -> injectImeShellCleared(webView, imeVisible));
            }

            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(root);
    }

    private static void injectImeShellCleared(@NonNull WebView webView, boolean imeVisible) {
        // __waniImeInsetPx stays 0 — native padding owns the IME. Flag lets web skip
        // the Android focus heuristic while the shell has already resized.
        String js = "(function(){"
                + "window.__waniImeInsetPx=0;"
                + "window.__waniNativeImePadded=" + (imeVisible ? "true" : "false") + ";"
                + "try{window.dispatchEvent(new CustomEvent('wani-ime',{detail:{inset:0,nativePadded:"
                + (imeVisible ? "true" : "false") + "}}));}catch(e){}"
                + "})();";
        try {
            webView.evaluateJavascript(js, null);
        } catch (RuntimeException ignored) {
            // WebView may not be ready yet; next inset pass will retry.
        }
    }
}
