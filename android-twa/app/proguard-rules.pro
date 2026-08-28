# WebView JS bridge and push helpers used via reflection from the web layer.
-keepclassmembers class com.waniconnect.app.WaniPushBridge {
    @android.webkit.JavascriptInterface <methods>;
}

-keep class com.waniconnect.app.WebViewMainActivity { *; }
-keep class com.waniconnect.app.WebViewFileChooserHelper { *; }
-keep class com.waniconnect.app.WaniNotificationHelper { *; }

# Bubblewrap / TWA rollback classes kept for compile compatibility.
-keep class com.waniconnect.app.LauncherActivity { *; }
-keep class com.waniconnect.app.DelegationService { *; }
