package com.waniconnect.business;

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
 * Edge-to-edge setup without androidx.activity.EdgeToEdge (deprecated bar-color APIs).
 *
 * <p>IME ownership lives here: with {@code setDecorFitsSystemWindows(false)}, classic
 * {@code adjustResize} no longer shrinks the WebView. Pad the root with
 * {@link WindowInsetsCompat.Type#ime()} so the WebView sits above Gboard. The web
 * chat UI must not also subtract keyboard height — that double-shrinks the composer.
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
            attrs.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
            window.setAttributes(attrs);
        }

        WindowInsetsControllerCompat controller =
                new WindowInsetsControllerCompat(window, root);
        controller.setAppearanceLightStatusBars(true);
        controller.setAppearanceLightNavigationBars(false);

        ViewCompat.setOnApplyWindowInsetsListener(root, (v, windowInsets) -> {
            Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                            | WindowInsetsCompat.Type.displayCutout());
            Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
            // WebView height follows padded root → composer sits on the WebView bottom,
            // which is already above the keyboard. Do not bridge inset into JS.
            int bottom = Math.max(bars.bottom, ime.bottom);
            v.setPadding(bars.left, bars.top, bars.right, bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(root);
    }
}
