package com.speakup.ai;

import android.app.Activity;
import android.webkit.WebView;

import com.google.mlkit.common.model.DownloadConditions;
import com.google.mlkit.nl.translate.TranslateLanguage;
import com.google.mlkit.nl.translate.Translation;
import com.google.mlkit.nl.translate.Translator;
import com.google.mlkit.nl.translate.TranslatorOptions;

import org.json.JSONObject;

/** One on-device translation request at a time. All methods run on the UI thread. */
final class TranslationBridge {
    private final Activity activity;
    private final WebView view;
    private Translator active;
    private String activeId;

    TranslationBridge(Activity activity, WebView view) {
        this.activity = activity;
        this.view = view;
    }

    private static boolean supported(String tag) {
        return "pt".equals(tag) || "en".equals(tag) || "es".equals(tag) || "de".equals(tag);
    }

    private void notifyJs(String id, String state, String message) {
        if (activity.isDestroyed() || activity.isFinishing()) return;
        String script = "window.speakUpTranslationResult && window.speakUpTranslationResult("
                + JSONObject.quote(id) + "," + JSONObject.quote(state) + ","
                + JSONObject.quote(message == null ? "" : message) + ")";
        view.evaluateJavascript(script, null);
    }

    private boolean isCurrent(String id, Translator client) {
        return active == client && id.equals(activeId);
    }

    private void complete(String id, Translator client, String state, String value) {
        if (!isCurrent(id, client)) return;
        active = null;
        activeId = null;
        try { client.close(); } catch (RuntimeException ignored) {}
        notifyJs(id, state, value);
    }

    void start(String id, String source, String target, String input, boolean mobile) {
        if (activity.isDestroyed() || activity.isFinishing()) return;
        if (id == null || !id.matches("[a-zA-Z0-9_-]{1,80}")) return;
        if (!supported(source) || !supported(target) || input == null
                || input.trim().isEmpty() || input.length() > 2000) {
            notifyJs(id, "error", "Selecione idiomas válidos e digite até 2.000 caracteres.");
            return;
        }
        cancelAll();
        if (source.equals(target)) {
            notifyJs(id, "ok", input);
            return;
        }
        String src = TranslateLanguage.fromLanguageTag(source);
        String dst = TranslateLanguage.fromLanguageTag(target);
        if (src == null || dst == null) {
            notifyJs(id, "error", "Idioma não disponível no modelo de tradução.");
            return;
        }

        try {
            TranslatorOptions options = new TranslatorOptions.Builder()
                    .setSourceLanguage(src).setTargetLanguage(dst).build();
            final Translator client = Translation.getClient(options);
            active = client;
            activeId = id;
            DownloadConditions.Builder builder = new DownloadConditions.Builder();
            if (!mobile) builder.requireWifi();
            notifyJs(id, "model", "");
            client.downloadModelIfNeeded(builder.build())
                    .addOnSuccessListener(unused -> {
                        if (!isCurrent(id, client)) return;
                        try {
                            notifyJs(id, "translating", "");
                            client.translate(input)
                                    .addOnSuccessListener(result -> complete(id, client, "ok", result))
                                    .addOnFailureListener(error -> complete(id, client, "error",
                                            "Não foi possível traduzir este texto. Tente novamente."));
                        } catch (RuntimeException error) {
                            complete(id, client, "error", "Falha ao iniciar a tradução.");
                        }
                    })
                    .addOnFailureListener(error -> complete(id, client, "error",
                            "Não foi possível baixar ou preparar o modelo. Verifique Wi-Fi e espaço livre."));
        } catch (RuntimeException error) {
            cancelAll();
            notifyJs(id, "error", "O motor de tradução não pôde ser iniciado neste aparelho.");
        }
    }

    void cancel(String id) {
        if (id != null && id.equals(activeId)) cancelAll();
    }

    void cancelAll() {
        Translator client = active;
        active = null;
        activeId = null;
        if (client != null) {
            try { client.close(); } catch (RuntimeException ignored) {}
        }
    }
}
