package com.planner2027.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    private String pendingOAuthUrl = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().addJavascriptInterface(new PlannerAuthBridge(), "PlannerAuth");
        }
        handleIncomingOAuthIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingOAuthIntent(intent);
    }

    private void handleIncomingOAuthIntent(Intent intent) {
        if (intent == null) return;
        Uri data = intent.getData();
        if (data != null && "com.planner2027.app".equals(data.getScheme())) {
            String url = data.toString();
            pendingOAuthUrl = url;
            deliverOAuthToWeb(url);
        }
    }

    private void deliverOAuthToWeb(String url) {
        if (this.bridge == null || this.bridge.getWebView() == null) return;
        final WebView webView = this.bridge.getWebView();
        final String quoted = JSONObject.quote(url);
        webView.post(() -> webView.evaluateJavascript(
            "window.__pendingPlannerOAuthUrl = " + quoted + ";" +
            "if (typeof window.__handlePlannerOAuthCallback === 'function') { window.__handlePlannerOAuthCallback(" + quoted + "); }",
            null
        ));
    }

    private class PlannerAuthBridge {
        @JavascriptInterface
        public void openAuthUrl(String url) {
            runOnUiThread(() -> {
                try {
                    Intent browserIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    browserIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(browserIntent);
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public String consumePendingOAuthUrl() {
            String url = pendingOAuthUrl;
            pendingOAuthUrl = null;
            return url != null ? url : "";
        }
    }
}
