package com.speakup.ai;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Locale;

public class MainActivity extends Activity {
    private static final int SPEECH_REQ = 501;
    private static final int MIC_REQ = 502;
    private WebView webView;
    private TextToSpeech tts;
    private TranslationBridge translationBridge;
    private volatile boolean ttsReady = false;
    private volatile String speechLanguage = "en-US";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        setContentView(webView);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        // The JavaScript bridge is intended only for the app's bundled pages.
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("file".equals(uri.getScheme()) && uri.getPath() != null
                        && uri.getPath().startsWith("/android_asset/")) return false;
                if ("https".equals(uri.getScheme()) || "http".equals(uri.getScheme())) {
                    if (request.isForMainFrame()) {
                        try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
                        catch (ActivityNotFoundException ignored) {}
                    }
                }
                return true;
            }
        });
        webView.setWebChromeClient(new WebChromeClient());
        translationBridge = new TranslationBridge(this, webView);
        webView.addJavascriptInterface(new NativeBridge(), "Android");
        webView.loadUrl("file:///android_asset/index.html");

        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true;
                tts.setLanguage(Locale.forLanguageTag(speechLanguage));
                tts.setSpeechRate(0.92f);
            }
        });
    }

    public class NativeBridge {
        @JavascriptInterface
        public void openWhatsApp(String message) {
            runOnUiThread(() -> {
                String url = "https://wa.me/?text=" + Uri.encode(message);
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                try { startActivity(intent); }
                catch (ActivityNotFoundException e) { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.whatsapp.com/"))); }
            });
        }

        @JavascriptInterface
        public void setLanguage(String language) {
            speechLanguage = language != null && language.startsWith("pt") ? "pt-BR"
                    : language != null && language.startsWith("de") ? "de-DE"
                    : language != null && language.startsWith("es") ? "es-ES" : "en-US";
            runOnUiThread(() -> {
                if (ttsReady && tts != null) tts.setLanguage(Locale.forLanguageTag(speechLanguage));
            });
        }

        @JavascriptInterface
        public void speak(String text) {
            speakAtRate(text, 0.92f);
        }

        @JavascriptInterface
        public void speakAtRate(String text, float rate) {
            runOnUiThread(() -> {
                if (!ttsReady || tts == null) {
                    webView.evaluateJavascript("window.audioUnavailable && window.audioUnavailable('loading')", null);
                    return;
                }
                int available = tts.setLanguage(Locale.forLanguageTag(speechLanguage));
                if (available == TextToSpeech.LANG_MISSING_DATA || available == TextToSpeech.LANG_NOT_SUPPORTED) {
                    webView.evaluateJavascript("window.audioUnavailable && window.audioUnavailable('language')", null);
                    return;
                }
                tts.setSpeechRate(Math.max(0.5f, Math.min(1.2f, rate)));
                if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "speakup") == TextToSpeech.ERROR) {
                    webView.evaluateJavascript("window.audioUnavailable && window.audioUnavailable('error')", null);
                }
            });
        }

        @JavascriptInterface
        public void translateText(String id, String source, String target, String text, boolean mobileData) {
            runOnUiThread(() -> {
                if (translationBridge != null) translationBridge.start(id, source, target, text, mobileData);
            });
        }

        @JavascriptInterface
        public void cancelTranslation(String id) {
            runOnUiThread(() -> {
                if (translationBridge != null) translationBridge.cancel(id);
            });
        }

        @JavascriptInterface
        public boolean copyText(String text) {
            if (text == null || text.length() > 10000) return false;
            try {
                ClipboardManager manager = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (manager == null) return false;
                manager.setPrimaryClip(ClipData.newPlainText("SpeakUp AI", text));
                return true;
            } catch (RuntimeException e) { return false; }
        }

        @JavascriptInterface
        public void startVoice() {
            runOnUiThread(() -> {
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MIC_REQ);
                    return;
                }
                launchSpeech();
            });
        }
    }

    private void launchSpeech() {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, speechLanguage);
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, speechLanguage.startsWith("pt") ? "Fale em português" : speechLanguage.startsWith("de") ? "Sprich auf Deutsch" : speechLanguage.startsWith("es") ? "Habla en español" : "Speak in English");
        try { startActivityForResult(i, SPEECH_REQ); }
        catch (ActivityNotFoundException e) { webView.evaluateJavascript("window.voiceUnavailable && window.voiceUnavailable()", null); }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == MIC_REQ) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) launchSpeech();
            else webView.evaluateJavascript("window.voiceUnavailable && window.voiceUnavailable()", null);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == SPEECH_REQ && resultCode == RESULT_OK && data != null) {
            ArrayList<String> results = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (results != null && !results.isEmpty()) {
                String safe = JSONObject.quote(results.get(0));
                webView.evaluateJavascript("window.receiveVoice && window.receiveVoice(" + safe + ")", null);
            } else webView.evaluateJavascript("window.voiceCancelled && window.voiceCancelled()", null);
        } else if (requestCode == SPEECH_REQ) {
            webView.evaluateJavascript("window.voiceCancelled && window.voiceCancelled()", null);
        }
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) webView.goBack(); else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (translationBridge != null) translationBridge.cancelAll();
        if (tts != null) { tts.stop(); tts.shutdown(); }
        super.onDestroy();
    }
}
