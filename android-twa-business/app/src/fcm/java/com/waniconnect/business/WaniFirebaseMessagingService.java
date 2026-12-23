package com.waniconnect.business;

import android.util.Log;

import androidx.annotation.NonNull;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/**
 * Receives FCM payloads from the WaniConnect backend and shows native notifications.
 */
public class WaniFirebaseMessagingService extends FirebaseMessagingService {

    private static final String TAG = "WaniFcmService";

    @Override
    public void onNewToken(@NonNull String token) {
        Log.d(TAG, "FCM token refreshed");
        WaniPushRegistrar.registerToken(getApplicationContext(), token);
    }

    @Override
    public void onMessageReceived(@NonNull RemoteMessage message) {
        Map<String, String> data = message.getData();
        String title = firstNonEmpty(
                data.get("title"),
                message.getNotification() != null ? message.getNotification().getTitle() : null);
        String body = firstNonEmpty(
                data.get("body"),
                message.getNotification() != null ? message.getNotification().getBody() : null);
        String url = firstNonEmpty(data.get("url"), "/notifications");

        WaniNotificationHelper.showMessageNotification(getApplicationContext(), title, body, url);
    }

    private static String firstNonEmpty(String primary, String fallback) {
        if (primary != null && !primary.trim().isEmpty()) {
            return primary;
        }
        if (fallback != null && !fallback.trim().isEmpty()) {
            return fallback;
        }
        return "";
    }
}
