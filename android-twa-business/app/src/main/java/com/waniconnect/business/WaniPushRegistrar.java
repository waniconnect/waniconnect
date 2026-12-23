package com.waniconnect.business;

import android.app.NotificationManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;

import androidx.annotation.Nullable;

import java.util.concurrent.TimeUnit;

/**
 * Registers the device FCM token with the WaniConnect backend when the user is logged in.
 * Uses reflection so the release build can omit Firebase until google-services.json exists.
 */
public final class WaniPushRegistrar {

    private static final String TAG = "WaniPushRegistrar";
    private static final String PREFS = "wani_push";
    private static final String KEY_TOKEN = "fcm_token";
    private static final String KEY_REGISTERED = "registered_token";

    private WaniPushRegistrar() {
    }

    public static boolean notificationsAllowed(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            NotificationManager manager =
                    (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            return manager == null || manager.areNotificationsEnabled();
        }
        return true;
    }

    public static void syncRegistration(Context context) {
        if (!BuildConfig.FCM_ENABLED) {
            Log.d(TAG, "FCM disabled in this build — skip registration");
            return;
        }
        if (!notificationsAllowed(context)) {
            Log.d(TAG, "Notifications not allowed — skip FCM registration");
            return;
        }

        new Thread(() -> {
            try {
                String token = fetchFcmToken();
                if (token == null || token.isEmpty()) {
                    return;
                }
                cacheToken(context, token);
                registerIfNeeded(context, token);
            } catch (Exception ex) {
                Log.w(TAG, "FCM token fetch failed", ex);
            }
        }, "wani-fcm-register").start();
    }

    public static void registerToken(Context context, String token) {
        if (!BuildConfig.FCM_ENABLED || token == null || token.isEmpty()) {
            return;
        }
        cacheToken(context, token);
        new Thread(() -> registerIfNeeded(context, token), "wani-fcm-register").start();
    }

    public static void unregisterCurrentToken(Context context) {
        new Thread(() -> unregisterCurrentTokenBlocking(context), "wani-fcm-unregister").start();
    }

    /**
     * Unregister while auth cookies are still present (logout path).
     * Always clears local registered state; returns whether the backend call succeeded.
     */
    public static boolean unregisterCurrentTokenBlocking(Context context) {
        String token = getCachedToken(context);
        boolean ok = true;
        if (token != null && !token.isEmpty()) {
            ok = WaniPushApiClient.unregisterFcmToken(token);
            if (ok) {
                Log.i(TAG, "FCM token unregistered from backend");
            } else {
                Log.w(TAG, "FCM token backend unregister failed");
            }
        }
        clearRegistered(context);
        return ok;
    }

    static void registerIfNeeded(Context context, String token) {
        if (!notificationsAllowed(context)) {
            return;
        }
        String lastRegistered = getRegisteredToken(context);
        if (token.equals(lastRegistered)) {
            return;
        }

        // Prefer WebView JS (axios + cookies + CSRF) over native HttpURLConnection.
        if (relayTokenToWebView(context, token)) {
            Log.d(TAG, "FCM token relayed to WebView for backend registration");
            return;
        }

        if (!WaniPushApiClient.hasAuthSession()) {
            Log.d(TAG, "No auth session — skip FCM registration");
            return;
        }

        String userAgent = "WaniConnect-Android/" + Build.VERSION.RELEASE;
        if (WaniPushApiClient.registerFcmToken(token, userAgent)) {
            setRegisteredToken(context, token);
            Log.i(TAG, "FCM token registered with backend (native fallback)");
        } else {
            Log.w(TAG, "FCM token native fallback registration failed");
        }
    }

    /** JS confirms api.post(/push/fcm/register) succeeded. */
    static void markRegisteredFromJs(Context context) {
        String token = getCachedToken(context);
        if (token != null && !token.isEmpty()) {
            setRegisteredToken(context, token);
            Log.i(TAG, "FCM token registered with backend (WebView JS)");
        }
    }

    private static boolean relayTokenToWebView(Context context, String token) {
        WebViewMainActivity activity = WebViewMainActivity.currentActivity();
        if (activity == null) {
            return false;
        }
        activity.registerFcmTokenViaJs(token);
        return true;
    }

    @Nullable
    private static String fetchFcmToken() throws Exception {
        Class<?> firebaseMessagingClass =
                Class.forName("com.google.firebase.messaging.FirebaseMessaging");
        Object firebaseMessaging = firebaseMessagingClass.getMethod("getInstance").invoke(null);
        Object task = firebaseMessagingClass.getMethod("getToken").invoke(firebaseMessaging);
        Class<?> tasksClass = Class.forName("com.google.android.gms.tasks.Tasks");
        return (String) tasksClass.getMethod(
                        "await",
                        Class.forName("com.google.android.gms.tasks.Task"),
                        long.class,
                        TimeUnit.class)
                .invoke(null, task, 20L, TimeUnit.SECONDS);
    }

    @Nullable
    static String getCachedToken(Context context) {
        return prefs(context).getString(KEY_TOKEN, null);
    }

    private static void cacheToken(Context context, String token) {
        prefs(context).edit().putString(KEY_TOKEN, token).apply();
    }

    @Nullable
    private static String getRegisteredToken(Context context) {
        return prefs(context).getString(KEY_REGISTERED, null);
    }

    private static void setRegisteredToken(Context context, String token) {
        prefs(context).edit().putString(KEY_REGISTERED, token).apply();
    }

    private static void clearRegistered(Context context) {
        prefs(context).edit().remove(KEY_REGISTERED).apply();
    }

    private static SharedPreferences prefs(Context context) {
        return context.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }
}
