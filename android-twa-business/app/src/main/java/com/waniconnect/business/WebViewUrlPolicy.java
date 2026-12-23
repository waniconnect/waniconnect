package com.waniconnect.business;

import android.net.Uri;
import android.text.TextUtils;

/**
 * Navigation policy for the WebView shell.
 * Top-level navigations must stay on approved Wani Connect HTTPS origins.
 */
public final class WebViewUrlPolicy {

    private static final String APPROVED_HOST = "waniconnect.com";

    private WebViewUrlPolicy() {
    }

    public static boolean isApprovedNavigationUrl(String url) {
        if (TextUtils.isEmpty(url)) {
            return false;
        }

        Uri uri = Uri.parse(url);
        if (uri == null) {
            return false;
        }

        if (!"https".equalsIgnoreCase(uri.getScheme())) {
            return false;
        }

        String host = uri.getHost();
        if (TextUtils.isEmpty(host)) {
            return false;
        }

        return APPROVED_HOST.equalsIgnoreCase(host)
                || host.toLowerCase().endsWith("." + APPROVED_HOST);
    }

    /**
     * Non-HTTP schemes that must always leave the WebView (mailto, tel, intent, etc.).
     */
    public static boolean isExternalScheme(String url) {
        if (TextUtils.isEmpty(url)) {
            return false;
        }

        Uri uri = Uri.parse(url);
        if (uri == null) {
            return false;
        }

        String scheme = uri.getScheme();
        if (TextUtils.isEmpty(scheme)) {
            return false;
        }

        switch (scheme.toLowerCase()) {
            case "mailto":
            case "tel":
            case "sms":
            case "smsto":
            case "intent":
            case "market":
                return true;
            default:
                return false;
        }
    }

    /**
     * True when the URL should open outside the WebView (system browser or appropriate app).
     */
    public static boolean shouldOpenExternally(String url) {
        return isExternalScheme(url) || !isApprovedNavigationUrl(url);
    }
}
