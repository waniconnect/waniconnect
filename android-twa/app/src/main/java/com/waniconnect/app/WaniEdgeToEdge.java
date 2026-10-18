package com.waniconnect.app;

import android.app.Activity;
import android.os.Build;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;

import androidx.annotation.NonNull;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

/**
 * Edge-to-edge setup without androidx.activity.EdgeToEdge (which still references
 * deprecated Window#setStatusBarColor / setNavigationBarColor and
 * LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES — flagged by Play Console).
 */
final class WaniEdgeToEdge {

    private WaniEdgeToEdge() {
    }

    static void enable(@NonNull Activity activity, @NonNull View root) {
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

        ViewCompat.setOnApplyWindowInsetsListener(root, (v, windowInsets) -> {
            Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                            | WindowInsetsCompat.Type.displayCutout());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(root);
    }
}
