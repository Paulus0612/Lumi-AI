package id.lumi.belajar;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.*;
import android.widget.FrameLayout;
import java.io.*;
import java.util.*;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String GATEWAY = "lumi-device-paulus0612.vinc-9215.chatgpt.site";
    private static final String PAIR_PAGE = "https://lumi-belajar-paulus0612.vinc-9215.chatgpt.site/#perangkat";
    private static final String ORIGIN = "https://" + HOST;
    private WebView page;
    private SpeechRecognizer listener;
    private TextToSpeech voice;
    private boolean ready, foreground;
    private int turn = -1;
    private PermissionRequest cameraRequest;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout inset = new FrameLayout(this);
        inset.setOnApplyWindowInsetsListener((view, bounds) -> {
            view.setPadding(bounds.getSystemWindowInsetLeft(),bounds.getSystemWindowInsetTop(),
                bounds.getSystemWindowInsetRight(),bounds.getSystemWindowInsetBottom());
            return bounds;
        });
        page = new WebView(this);
        inset.addView(page);
        setContentView(inset);
        WebSettings settings = page.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        // Navigation stays local. Only the specific JSON endpoints below can use HTTPS.
        page.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest r) {
                if (r.isForMainFrame() && r.hasGesture() && PAIR_PAGE.equals(r.getUrl().toString())) {
                    try {startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));}
                    catch (android.content.ActivityNotFoundException ignored) {}
                }
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest r) {
                Uri url = r.getUrl();
                String path = url.getPath();
                if (!r.isForMainFrame() && "https".equals(url.getScheme()) && GATEWAY.equals(url.getAuthority())
                    && url.getQuery()==null && path!=null && path.matches("/api/(health|model|device/(pair|sync|unlink))")
                    && r.getMethod().matches("GET|POST|OPTIONS")) return null;
                if ("https".equals(url.getScheme()) && HOST.equals(url.getAuthority()) &&
                    path != null && !path.contains("..") && path.matches("/[A-Za-z0-9/_.-]*")) {
                    String file = path.equals("/") ? "index.html" : path.substring(1);
                    String mime = file.endsWith(".js") ? "text/javascript" : file.endsWith(".css") ? "text/css" :
                        file.endsWith(".html") ? "text/html" : file.endsWith(".png") ? "image/png" :
                        file.endsWith(".svg") ? "image/svg+xml" : file.endsWith(".woff2") ? "font/woff2" :
                        file.equals("api/model") || file.endsWith(".webmanifest") ? "application/json" :
                        "application/octet-stream";
                    try {
                        return new WebResourceResponse(mime, null, getAssets().open(file));
                    } catch (IOException ignored) {}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",
                    Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
        });
        page.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest request) {
                Uri origin = request.getOrigin();
                if (!foreground || !"https".equals(origin.getScheme()) || !HOST.equals(origin.getAuthority()) ||
                    !Arrays.asList(request.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) {
                    request.deny();
                    return;
                }
                cameraRequest = request;
                if (allowed(Manifest.permission.CAMERA)) finishCamera();
                else requestPermissions(new String[]{Manifest.permission.CAMERA}, 12);
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                if (cameraRequest == request) cameraRequest = null;
            }
        });
        voice = new TextToSpeech(getApplicationContext(),status -> {
            if (voice == null || status != TextToSpeech.SUCCESS) return;
            voice.setLanguage(Locale.forLanguageTag("id-ID"));
            voice.setOnUtteranceProgressListener(new UtteranceProgressListener(){
                public void onStart(String id){}
                public void onDone(String id){ nameDone(Integer.parseInt(id)); }
                public void onError(String id){ onDone(id); }
            });
            ready = true;
        });
        page.addJavascriptInterface(new SpeechBridge(),"LumiAndroid");
        page.loadUrl(ORIGIN+"/");
    }
    private boolean allowed(String permission) {
        return checkSelfPermission(permission)==PackageManager.PERMISSION_GRANTED;
    }
    private void finishCamera(){
        if (cameraRequest == null) return;
        if (foreground && allowed(Manifest.permission.CAMERA))
            cameraRequest.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        else cameraRequest.deny();
        cameraRequest = null;
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] grants){
        super.onRequestPermissionsResult(code,permissions,grants);
        if (code == 12) finishCamera();
        if (code == 11 && turn >= 0) startListening(turn);
    }
    private void nameDone(int id){
        runOnUiThread(()->{
            if (page!=null) page.evaluateJavascript("window.onLumiName?.("+id+")",null);
        });
    }
    public final class SpeechBridge {
        @JavascriptInterface public boolean available(){
            return SpeechRecognizer.isRecognitionAvailable(getApplicationContext());
        }
        @JavascriptInterface public void listen(int id){
            runOnUiThread(()->{
                releaseRecognizer();
                turn=id;
                if (!allowed(Manifest.permission.RECORD_AUDIO))
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},11);
                else startListening(id);
            });
        }
        @JavascriptInterface public void cancel(int id){
            runOnUiThread(()->{ if(id==turn)releaseRecognizer(); });
        }
        @JavascriptInterface public void say(int id,String text,float pitch,float rate){
            runOnUiThread(()->{
                if(!ready || !foreground || text.length()>48){nameDone(id);return;}
                voice.setPitch(pitch);
                voice.setSpeechRate(rate);
                if(voice.speak(text,TextToSpeech.QUEUE_FLUSH,null,Integer.toString(id))==TextToSpeech.ERROR)
                    nameDone(id);
            });
        }
        @JavascriptInterface public void quiet(){
            runOnUiThread(()->{ if(voice!=null)voice.stop(); });
        }
    }
    private void emit(int id,String event,String value){
        if(turn!=id || page==null)return;
        page.evaluateJavascript("window.onLumiSpeech?.("+id+","+JSONObject.quote(event)+","+JSONObject.quote(value)+")",null);
    }
    private void startListening(final int id){
        if(!foreground || !allowed(Manifest.permission.RECORD_AUDIO)){
            emit(id,"error","not-allowed");return;
        }
        try {
            listener=SpeechRecognizer.createSpeechRecognizer(this);
            listener.setRecognitionListener(new RecognitionListener(){
                public void onBeginningOfSpeech(){emit(id,"speech","");}
                public void onReadyForSpeech(Bundle p){}
                public void onRmsChanged(float v){}
                public void onBufferReceived(byte[] b){}
                public void onEndOfSpeech(){}
                public void onPartialResults(Bundle r){}
                public void onEvent(int event,Bundle data){}
                public void onError(int code){
                    String reason;
                    switch(code){
                        case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:reason="not-allowed";break;
                        case SpeechRecognizer.ERROR_NETWORK:
                        case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:reason="network";break;
                        case SpeechRecognizer.ERROR_NO_MATCH:
                        case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:reason="no-speech";break;
                        case SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED:
                        case SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE:reason="language-not-supported";break;
                        default:reason="audio-capture";
                    }
                    emit(id,"error",reason);
                }
                public void onResults(Bundle r){
                    ArrayList<String> words=r.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if(words==null||words.isEmpty())emit(id,"error","no-speech");
                    else emit(id,"result",words.get(0));
                }
            });
            Intent intent=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE,"id-ID");
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1);
            listener.startListening(intent);
        } catch(RuntimeException e){emit(id,"error","audio-capture");}
    }
    private void releaseRecognizer(){
        turn=-1;
        if(listener!=null){listener.cancel();listener.destroy();listener=null;}
    }
    @Override protected void onStart(){super.onStart();foreground=true;}
    @Override protected void onStop(){
        foreground=false;
        releaseRecognizer();
        if(voice!=null) voice.stop();
        super.onStop();
    }
    @Override protected void onDestroy(){
        releaseRecognizer();
        if(voice!=null){voice.shutdown();voice=null;}
        page.removeJavascriptInterface("LumiAndroid");
        page.destroy();page=null;
        super.onDestroy();
    }
}
