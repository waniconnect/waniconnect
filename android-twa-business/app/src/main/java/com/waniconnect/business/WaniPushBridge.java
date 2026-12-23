package com.waniconnect.business;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.webkit.JavascriptInterface;

import androidx.core.content.ContextCompat;

import androidx.annotation.Nullable;

import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Minimal JS bridge for Settings push UI inside the WebView shell.
 * Exposed as {@code window.WaniAndroidBridge}.
 */
public class WaniPushBridge {

    private final WebViewMainActivity activity;

    public WaniPushBridge(WebViewMainActivity activity) {
        this.activity = activity;
    }

    @JavascriptInterface
    public boolean isWebViewShell() {
        return true;
    }

    @JavascriptInterface
    public boolean isNativePushAvailable() {
        return BuildConfig.FCM_ENABLED;
    }

    @JavascriptInterface
    public String getNativePushPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            int granted = ContextCompat.checkSelfPermission(
                    activity, Manifest.permission.POST_NOTIFICATIONS);
            return granted == PackageManager.PERMISSION_GRANTED ? "granted" : "default";
        }
        return WaniPushRegistrar.notificationsAllowed(activity) ? "granted" : "denied";
    }

    @JavascriptInterface
    public void requestNativePush() {
        activity.runOnUiThread(activity::ensurePushPermissionAndRegister);
    }

    @JavascriptInterface
    public void unregisterNativePush() {
        activity.runOnUiThread(() -> WaniPushRegistrar.unregisterCurrentToken(activity));
    }

    /** Blocking unregister for logout — waits for backend call while auth cookies remain. */
    @JavascriptInterface
    public boolean unregisterNativePushSync() {
        AtomicBoolean result = new AtomicBoolean(false);
        CountDownLatch latch = new CountDownLatch(1);
        activity.runOnUiThread(() -> {
            try {
                result.set(WaniPushRegistrar.unregisterCurrentTokenBlocking(activity));
            } finally {
                latch.countDown();
            }
        });
        try {
            latch.await(15, TimeUnit.SECONDS);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return false;
        }
        return result.get();
    }

    @JavascriptInterface
    public void syncNativePush() {
        activity.runOnUiThread(() -> WaniPushRegistrar.syncRegistration(activity));
    }

    /** Returns the cached device FCM token (if Firebase already issued one). */
    @JavascriptInterface
    @Nullable
    public String getCachedFcmToken() {
        return WaniPushRegistrar.getCachedToken(activity);
    }

    /** Called from JS after /notifications/push/fcm/register succeeds. */
    @JavascriptInterface
    public void onNativePushRegistered(boolean success) {
        if (success) {
            WaniPushRegistrar.markRegisteredFromJs(activity);
        }
    }
}
