package com.waniconnect.business;

import android.util.Log;
import android.webkit.CookieManager;

import androidx.annotation.Nullable;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * Minimal authenticated API client for FCM token registration.
 * Uses WebView cookies (wani_at + wani_csrf) — same session as the loaded site.
 * Prefer {@link WebViewMainActivity#registerFcmTokenViaJs} so axios handles CSRF.
 */
final class WaniPushApiClient {

    private static final String TAG = "WaniPushApi";
    private static final String SITE_ORIGIN = "https://waniconnect.com";
    private static final String API_BASE = SITE_ORIGIN + "/api";

    private WaniPushApiClient() {
    }

    static boolean hasAuthSession() {
        String cookies = readCookieHeader();
        return cookies.contains("wani_at=");
    }

    @Nullable
    static String readCookieHeader() {
        try {
            CookieManager cookieManager = CookieManager.getInstance();
            cookieManager.flush();
            String cookies = cookieManager.getCookie(SITE_ORIGIN);
            if (cookies == null || cookies.isEmpty()) {
                cookies = cookieManager.getCookie(SITE_ORIGIN + "/");
            }
            return cookies != null ? cookies : "";
        } catch (Exception ex) {
            Log.w(TAG, "Failed to read WebView cookies", ex);
            return "";
        }
    }

    @Nullable
    private static String readCsrfToken() {
        String cookies = readCookieHeader();
        if (cookies.isEmpty()) {
            return null;
        }
        for (String part : cookies.split(";")) {
            String trimmed = part.trim();
            if (trimmed.startsWith("wani_csrf=")) {
                return trimmed.substring("wani_csrf=".length());
            }
        }
        return null;
    }

    @Nullable
    private static String ensureCsrfToken() {
        String csrf = readCsrfToken();
        if (csrf != null && !csrf.isEmpty()) {
            return csrf;
        }
        return fetchCsrfFromApi();
    }

    @Nullable
    private static String fetchCsrfFromApi() {
        HttpURLConnection connection = null;
        try {
            URL url = new URL(API_BASE + "/auth/csrf");
            connection = (HttpURLConnection) url.openConnection();
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(15000);
            connection.setRequestMethod("GET");
            connection.setDoInput(true);
            connection.setRequestProperty("Accept", "application/json");
            connection.setRequestProperty("Cookie", readCookieHeader());

            int code = connection.getResponseCode();
            if (code < 200 || code >= 300) {
                Log.w(TAG, "GET /auth/csrf failed with HTTP " + code);
                return null;
            }

            String body = readStream(connection.getInputStream());
            JSONObject json = new JSONObject(body);
            String token = json.optString("csrf", null);
            if (token != null && !token.isEmpty()) {
                return token;
            }
        } catch (Exception ex) {
            Log.w(TAG, "GET /auth/csrf failed", ex);
        } finally {
            if (connection != null) {
                connection.disconnect();
            }
        }
        return null;
    }

    static boolean registerFcmToken(String token, String userAgent) {
        String body = "{\"token\":\"" + escapeJson(token)
                + "\",\"platform\":\"android\""
                + ",\"userAgent\":\"" + escapeJson(userAgent) + "\"}";
        return request("POST", "/notifications/push/fcm/register", body);
    }

    static boolean unregisterFcmToken(String token) {
        String body = "{\"token\":\"" + escapeJson(token) + "\"}";
        return request("DELETE", "/notifications/push/fcm/unregister", body);
    }

    private static boolean request(String method, String path, @Nullable String jsonBody) {
        if (!hasAuthSession()) {
            Log.d(TAG, "Skipping " + method + " " + path + " — no auth cookie");
            return false;
        }

        HttpURLConnection connection = null;
        try {
            URL url = new URL(API_BASE + path);
            connection = (HttpURLConnection) url.openConnection();
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(15000);
            connection.setRequestMethod(method);
            connection.setDoInput(true);
            connection.setRequestProperty("Accept", "application/json");
            connection.setRequestProperty("Content-Type", "application/json");
            connection.setRequestProperty("Cookie", readCookieHeader());

            String csrf = ensureCsrfToken();
            if (csrf != null && !csrf.isEmpty()) {
                connection.setRequestProperty("X-CSRF-Token", csrf);
            } else {
                Log.w(TAG, method + " " + path + " — missing CSRF token");
            }

            if (jsonBody != null) {
                connection.setDoOutput(true);
                byte[] bytes = jsonBody.getBytes(StandardCharsets.UTF_8);
                connection.setFixedLengthStreamingMode(bytes.length);
                try (OutputStream out = connection.getOutputStream()) {
                    out.write(bytes);
                }
            }

            int code = connection.getResponseCode();
            if (code >= 200 && code < 300) {
                return true;
            }

            Log.w(TAG, method + " " + path + " failed with HTTP " + code + ": " + readStream(connection.getErrorStream()));
            return false;
        } catch (Exception ex) {
            Log.w(TAG, method + " " + path + " failed", ex);
            return false;
        } finally {
            if (connection != null) {
                connection.disconnect();
            }
        }
    }

    private static String readStream(@Nullable InputStream stream) {
        if (stream == null) {
            return "";
        }
        try {
            StringBuilder sb = new StringBuilder();
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    sb.append(line);
                }
            }
            return sb.toString();
        } catch (Exception ex) {
            return "";
        }
    }

    private static String escapeJson(String value) {
        if (value == null) {
            return "";
        }
        return value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r");
    }
}
