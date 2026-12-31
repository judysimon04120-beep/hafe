package io.github.judysimon04120.hafe;

import android.app.Activity;
import android.content.*;
import android.graphics.Insets;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.*;
import java.util.Collections;

public final class Diary extends Activity {
    private static final String HOME="https://appassets.androidplatform.net/";
    private static final int PICK=1, CAMERA=2, SAVE=3;
    private static final int GRANTS=Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private final Exporter backup=new Exporter();
    private boolean choosingOutput;

    private static final class LocalPages extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){return true;}
        @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
            String url=req.getUrl().toString();
            // WebView may send data: images through this callback. These are local
            // canvas outputs (see ui.js src), not files in the APK or network URLs.
            boolean get="GET".equals(req.getMethod());
            if(get && !req.isForMainFrame() && (url.startsWith("data:image/jpeg;base64,")
                    || url.startsWith("data:image/png;base64,") || url.startsWith("data:image/webp;base64,"))){
                return null; // Let WebView decode the image itself.
            }
            if(get && url.startsWith(HOME)){
                String path=url.substring(HOME.length());
                if(path.matches("index\\.html|[a-z]+\\.(css|js)|assets/[a-z0-9]+\\.png")){
                    String mime=path.endsWith(".png")?"image/png":path.endsWith(".css")?"text/css":path.endsWith(".js")?"text/javascript":"text/html";
                    try{return new WebResourceResponse(mime,mime.equals("image/png")?null:"UTF-8",200,"OK",Collections.singletonMap("Cache-Control","no-store"),v.getContext().getAssets().open(path));}
                    catch(IOException ignored){}
                }
            }
            return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new ByteArrayInputStream(new byte[0]));
        }
    }
    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        if(state==null)Shot.file(this).delete();
        FrameLayout root=new FrameLayout(this);root.setBackgroundColor(0xfff5f6f0);
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v,insets)->{
                Insets safe=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(safe.left,safe.top,safe.right,safe.bottom);return WindowInsets.CONSUMED;
            });
        }
        web=new WebView(this);root.addView(web);setContentView(root);
        WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);s.setGeolocationEnabled(false);
        web.setWebViewClient(new LocalPages());
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> result,FileChooserParams opts){
                if(chooser!=null){result.onReceiveValue(null);return true;}
                chooser=result;
                boolean photo=false;
                for(String t:opts.getAcceptTypes())if(t.startsWith("image/"))photo=true;
                try{
                    if(photo&&opts.isCaptureEnabled()){
                        Shot.file(Diary.this).delete();
                        Intent camera=new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT,Shot.URI).addFlags(GRANTS);
                        camera.setClipData(ClipData.newRawUri("meal",Shot.URI));
                        startActivityForResult(camera,CAMERA);
                    }else{
                        Intent picker=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(photo?"image/*":"*/*");
                        startActivityForResult(picker,PICK);
                    }
                }catch(RuntimeException e){finishPick(null);notice("无法打开，请改用相册或系统文件管理器");}
                return true;
            }
        });
        web.addJavascriptInterface(backup,"HafeBackup");
        web.loadUrl(HOME+"index.html");
    }
    private void finishPick(Uri uri){
        ValueCallback<Uri[]> cb=chooser;chooser=null;
        if(cb!=null)cb.onReceiveValue(uri==null?null:new Uri[]{uri});
    }
    private void notice(String text){Toast.makeText(this,text,Toast.LENGTH_SHORT).show();}
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        Uri selected=result==RESULT_OK&&data!=null?data.getData():null;
        if(selected!=null&&(!"content".equals(selected.getScheme())||Shot.URI.getAuthority().equals(selected.getAuthority())))selected=null;
        if(request==CAMERA){
            revokeUriPermission(Shot.URI,GRANTS);
            if(result==RESULT_OK&&Shot.file(this).length()>0)finishPick(Shot.URI);
            else{if(result==RESULT_OK)notice("相机没有返回照片，请改从相册选择");finishPick(null);}
        }else if(request==PICK)finishPick(selected);
        else if(request==SAVE&&choosingOutput){
            choosingOutput=false;
            if(selected==null)return;
            backup.begin(selected);web.evaluateJavascript("writeDiaryBackup()",null);
        }
    }
    // A native file chooser must authorize every write. Script cannot specify the destination.
    public final class Exporter {
        private Uri target;
        private Writer stream;
        synchronized void begin(Uri uri){finish();target=uri;}
        @JavascriptInterface public void choose(){runOnUiThread(()->{
            if(choosingOutput||isFinishing()||isDestroyed())return;
            choosingOutput=true;
            try{
                String name="HAFE-"+new java.text.SimpleDateFormat("yyyy-MM-dd",java.util.Locale.US).format(new java.util.Date())+".json";
                startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE,name),SAVE);
            }catch(RuntimeException e){choosingOutput=false;notice("请先启用系统文件管理器");}
        });}
        @JavascriptInterface public synchronized boolean append(String part){
            if(target==null||part==null||part.length()>65536)return false;
            try{
                if(stream==null)stream=new BufferedWriter(new OutputStreamWriter(getContentResolver().openOutputStream(target,"wt"),"UTF-8"));
                stream.write(part);return true;
            }catch(Exception e){finish();return false;}
        }
        @JavascriptInterface public synchronized boolean finish(){
            target=null;Writer previous=stream;stream=null;
            if(previous==null)return false;
            try{previous.close();return true;}catch(IOException e){return false;}
        }
    }
    @Override public void onBackPressed(){web.evaluateJavascript("typeof diaryBack==='function' && diaryBack()",value->{if(!"true".equals(value))moveTaskToBack(true);});}
    @Override protected void onDestroy(){finishPick(null);backup.finish();web.removeJavascriptInterface("HafeBackup");web.destroy();super.onDestroy();}
}
