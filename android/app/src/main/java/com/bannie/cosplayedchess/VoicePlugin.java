package com.bannie.cosplayedchess;

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONException;

/**
 * Listens for one spoken move with the phone's own speech recogniser, and reads questions aloud.
 * Nothing is recorded or kept here. The page is www/voice.js.
 */
@CapacitorPlugin(name = "Voice", permissions = @Permission(alias = "mic", strings = { Manifest.permission.RECORD_AUDIO }))
public class VoicePlugin extends Plugin {

    private static final String LANGUAGE = "vi-VN";
    private static final int GUESSES = 5;
    private static final long PATIENCE_MS = 15000; // some recognisers never answer

    private final Handler main = new Handler(Looper.getMainLooper());
    private SpeechRecognizer recognizer;
    private PluginCall listening;
    private TextToSpeech speech;
    private PluginCall speaking;
    private final Runnable giveUp = () -> fail("nothing");

    @PluginMethod
    public void available(PluginCall call) {
        call.resolve(new JSObject().put("available", SpeechRecognizer.isRecognitionAvailable(getContext())));
    }

    /** Resolves to { guesses: string[] }, best first. Rejects with the code denied, network, nothing, busy or broken. */
    @PluginMethod
    public void listen(PluginCall call) {
        if (getPermissionState("mic") != PermissionState.GRANTED) {
            requestPermissionForAlias("mic", call, "micAnswered");
            return;
        }
        main.post(() -> start(call));
    }

    @PermissionCallback
    private void micAnswered(PluginCall call) {
        if (getPermissionState("mic") == PermissionState.GRANTED) main.post(() -> start(call));
        else call.reject("The microphone was not allowed", "denied");
    }

    private void start(PluginCall call) {
        fail("busy"); // a new request replaces the one before
        hushNow();
        listening = call;
        try {
            recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
            recognizer.setRecognitionListener(new Listener(call));
            recognizer.startListening(request(call));
            main.postDelayed(giveUp, PATIENCE_MS);
        } catch (RuntimeException err) { // no recogniser, or it does not let us in
            fail("broken");
        }
    }

    private Intent request(PluginCall call) {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, LANGUAGE)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, LANGUAGE)
            .putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName())
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, GUESSES)
            .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        JSArray phrases = call.getArray("phrases");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && phrases != null) {
            try {
                List<String> list = phrases.toList();
                intent.putStringArrayListExtra(RecognizerIntent.EXTRA_BIASING_STRINGS, new ArrayList<>(list));
            } catch (JSONException ignored) {
                // it listens without them
            }
        }
        return intent;
    }

    @PluginMethod
    public void stop(PluginCall call) {
        main.post(() -> {
            fail("stopped");
            hushNow();
            call.resolve();
        });
    }

    /** Resolves to { spoken: boolean } when it has been said, or cannot be. */
    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        main.post(() -> {
            hushNow();
            speaking = call;
            if (speech != null) {
                say(text);
                return;
            }
            speech = new TextToSpeech(getContext(), (status) -> main.post(() -> {
                if (status == TextToSpeech.SUCCESS && speech != null && speech.setLanguage(new Locale("vi", "VN")) >= TextToSpeech.LANG_AVAILABLE) {
                    speech.setOnUtteranceProgressListener(new Reader());
                    if (speaking == call) say(text);
                } else {
                    // no Vietnamese voice on this phone; ask for it again next time
                    if (speech != null) speech.shutdown();
                    speech = null;
                    if (speaking == call) spoken(false);
                }
            }));
        });
    }

    private void say(String text) {
        if (speech.speak(text, TextToSpeech.QUEUE_FLUSH, null, speaking.getCallbackId()) != TextToSpeech.SUCCESS) spoken(false);
    }

    private void spoken(boolean done) {
        PluginCall call = speaking;
        speaking = null;
        if (call != null) call.resolve(new JSObject().put("spoken", done));
    }

    private void hushNow() {
        if (speech != null) speech.stop();
        spoken(false);
    }

    private void release() {
        main.removeCallbacks(giveUp);
        if (recognizer != null) {
            recognizer.setRecognitionListener(null);
            recognizer.destroy();
        }
        recognizer = null;
        listening = null;
    }

    private void fail(String code) {
        PluginCall call = listening;
        release();
        if (call != null) call.reject("Did not hear a move", code);
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        // the question about the microphone also pauses the page, but nothing is listening yet then
        fail("stopped");
        hushNow();
    }

    @Override
    protected void handleOnDestroy() {
        release();
        if (speech != null) speech.shutdown();
        speech = null;
        super.handleOnDestroy();
    }

    private class Reader extends UtteranceProgressListener {

        @Override
        public void onStart(String id) {}

        @Override
        public void onDone(String id) {
            finish(id, true);
        }

        @Override
        public void onError(String id) {
            finish(id, false);
        }

        private void finish(String id, boolean done) {
            main.post(() -> {
                if (speaking != null && speaking.getCallbackId().equals(id)) spoken(done);
            });
        }
    }

    private class Listener implements RecognitionListener {

        private final PluginCall call;

        Listener(PluginCall call) {
            this.call = call;
        }

        private List<String> texts(Bundle results) {
            List<String> list = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            return list == null ? new ArrayList<>() : list;
        }

        @Override
        public void onResults(Bundle results) {
            if (listening != call) return;
            List<String> guesses = texts(results);
            if (guesses.isEmpty()) {
                fail("nothing");
                return;
            }
            release();
            call.resolve(new JSObject().put("guesses", new JSArray(guesses)));
        }

        @Override
        public void onPartialResults(Bundle results) {
            List<String> guesses = texts(results);
            if (listening == call && !guesses.isEmpty()) notifyListeners("partial", new JSObject().put("text", guesses.get(0)));
        }

        @Override
        public void onError(int error) {
            if (listening != call) return;
            switch (error) {
                case SpeechRecognizer.ERROR_NO_MATCH:
                case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                    fail("nothing");
                    break;
                case SpeechRecognizer.ERROR_NETWORK:
                case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                case SpeechRecognizer.ERROR_SERVER:
                    fail("network");
                    break;
                case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                    fail("denied");
                    break;
                case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                    fail("busy");
                    break;
                default:
                    fail("broken"); // among others, no Vietnamese on this phone
            }
        }

        @Override
        public void onReadyForSpeech(Bundle params) {
            if (listening == call) notifyListeners("ready", new JSObject());
        }

        @Override
        public void onBeginningOfSpeech() {}

        @Override
        public void onRmsChanged(float level) {}

        @Override
        public void onBufferReceived(byte[] buffer) {}

        @Override
        public void onEndOfSpeech() {}

        @Override
        public void onEvent(int type, Bundle params) {}
    }
}
