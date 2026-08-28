package com.waniconnect.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.text.TextUtils;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import java.util.concurrent.atomic.AtomicInteger;

final class WaniNotificationHelper {

    static final String CHANNEL_ID = "wani_default";
    private static final AtomicInteger NEXT_ID = new AtomicInteger(1000);

    private WaniNotificationHelper() {
    }

    static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return;
        }
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null) {
            return;
        }
        NotificationChannel existing = manager.getNotificationChannel(CHANNEL_ID);
        if (existing != null) {
            return;
        }
        NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                context.getString(R.string.notification_channel_name),
                NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription(context.getString(R.string.notification_channel_description));
        manager.createNotificationChannel(channel);
    }

    static void showMessageNotification(Context context, String title, String body, String targetUrl) {
        ensureChannel(context);

        String safeTitle = TextUtils.isEmpty(title)
                ? context.getString(R.string.appName)
                : title;
        String safeBody = TextUtils.isEmpty(body) ? "You have a new notification" : body;
        String launchUrl = resolveLaunchUrl(targetUrl);

        Intent intent = new Intent(context, WebViewMainActivity.class);
        intent.setData(Uri.parse(launchUrl));
        intent.setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);

        int requestCode = NEXT_ID.incrementAndGet();
        PendingIntent pendingIntent = PendingIntent.getActivity(
                context,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_notification)
                .setContentTitle(safeTitle)
                .setContentText(safeBody)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(safeBody))
                .setAutoCancel(true)
                .setContentIntent(pendingIntent)
                .setPriority(NotificationCompat.PRIORITY_DEFAULT);

        NotificationManagerCompat.from(context).notify(requestCode, builder.build());
    }

    private static String resolveLaunchUrl(@Nullable String targetUrl) {
        if (TextUtils.isEmpty(targetUrl)) {
            return "https://waniconnect.com/notifications";
        }
        if (targetUrl.startsWith("http://") || targetUrl.startsWith("https://")) {
            return WebViewUrlPolicy.isApprovedNavigationUrl(targetUrl)
                    ? targetUrl
                    : "https://waniconnect.com/notifications";
        }
        if (targetUrl.startsWith("/")) {
            return "https://waniconnect.com" + targetUrl;
        }
        return "https://waniconnect.com/" + targetUrl;
    }
}
