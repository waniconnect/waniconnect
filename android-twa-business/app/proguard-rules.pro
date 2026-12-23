# WebView JS bridge and push helpers used via reflection from the web layer.
-keepclassmembers class com.waniconnect.app.WaniPushBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepclassmembers class com.waniconnect.app.PhotoUploadSmokeActivity$Bridge {
    @android.webkit.JavascriptInterface <methods>;
}

-keep class com.waniconnect.app.WebViewMainActivity { *; }
-keep class com.waniconnect.app.WebViewFileChooserHelper { *; }
-keep class com.waniconnect.app.WaniNotificationHelper { *; }
-keep class com.waniconnect.app.PhotoUploadSmokeActivity { *; }

# Prefer shrinking unused AndroidX IconCompat bitmap helpers if nothing keeps them.
-dontwarn androidx.core.graphics.drawable.IconCompat**
