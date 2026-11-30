package com.miniwarriors.offline;
import android.app.*;import android.os.*;import android.view.*;import android.webkit.*;import android.net.Uri;import java.io.*;import java.util.*;
public class MainActivity extends Activity {
 private WebView web;
 private void immersive(){getWindow().getDecorView().setSystemUiVisibility(5894);}
 @Override public void onCreate(Bundle state){super.onCreate(state);immersive();web=new WebView(this);setContentView(web);
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setMediaPlaybackRequiresUserGesture(false);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setSupportZoom(false);s.setTextZoom(100);
  web.setBackgroundColor(0xff29180d);web.setWebChromeClient(new WebChromeClient());
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    Uri u=r.getUrl();String path=u.getPath();if(!"miniwarriors.local".equals(u.getHost())||path==null||path.contains(".."))return error();
    if(path.equals("/"))path="/index.html";
    try {String ext=path.substring(path.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);String mime=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
     if(ext.equals("js"))mime="application/javascript";if(ext.equals("svg"))mime="image/svg+xml";if(mime==null)mime="application/octet-stream";
     InputStream input=getAssets().open("game"+path);Map<String,String> h=new HashMap<>();h.put("Cache-Control","no-cache");h.put("Access-Control-Allow-Origin","https://miniwarriors.local");
     return new WebResourceResponse(mime,"UTF-8",200,"OK",h,input);
    }catch(Exception ex){return error();}
   }
  });web.loadUrl("https://miniwarriors.local/index.html");
 }
 private WebResourceResponse error(){return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));}
 @Override public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus)immersive();}
 @Override protected void onPause(){super.onPause();web.evaluateJavascript("document.dispatchEvent(new Event('mwNativePause'))",null);web.onPause();web.pauseTimers();}
 @Override protected void onResume(){super.onResume();if(web!=null){web.onResume();web.resumeTimers();web.evaluateJavascript("document.dispatchEvent(new Event('mwNativeResume'))",null);}immersive();}
 @Override public void onBackPressed(){web.evaluateJavascript("window.mwAndroidBack?window.mwAndroidBack():false",new ValueCallback<String>(){public void onReceiveValue(String result){if(!"true".equals(result))new AlertDialog.Builder(MainActivity.this).setMessage("返回现实世界？进度已在本机保存。").setPositiveButton("退出",new android.content.DialogInterface.OnClickListener(){public void onClick(android.content.DialogInterface d,int w){finish();}}).setNegativeButton("继续远征",null).show();}});}
 @Override protected void onDestroy(){web.destroy();super.onDestroy();}
}
