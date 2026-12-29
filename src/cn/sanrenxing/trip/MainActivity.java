package cn.sanrenxing.trip;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.ImageDecoder;
import android.graphics.Paint;
import android.graphics.RectF;
import android.net.Uri;
import android.util.Base64;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.os.Bundle;
import android.webkit.*;
import android.widget.FrameLayout;
import org.json.*;
import java.io.*;

public class MainActivity extends Activity {
    private static final String ORIGIN="https://appassets.androidplatform.net/";
    private WebView web;
    private Store store;
    private static final int PHOTO=203;
    private int requestId;
    private static final int UNLOCK=230;
    private boolean locked,authenticating;
    private android.content.SharedPreferences privacy(){
        return getSharedPreferences("privacy",MODE_PRIVATE);
    }
    private boolean flag(String key){return privacy().getBoolean(key,false);}
    private void secure(boolean hide){
        int secure=android.view.WindowManager.LayoutParams.FLAG_SECURE;
        // Newer devices support hiding just the task thumbnail.
        if(flag("lock")||(hide&&android.os.Build.VERSION.SDK_INT<33))getWindow().addFlags(secure);
        else getWindow().clearFlags(secure);
        if(android.os.Build.VERSION.SDK_INT>=33)setRecentsScreenshotEnabled(!hide);
    }
    private void authenticated(boolean success){
        authenticating=false;
        if(isDestroyed()||isFinishing())return;
        if(!success){finish();return;}
        locked=false;
        web.setVisibility(android.view.View.VISIBLE);
    }
    @Override protected void onPause(){
        if(!authenticating&&flag("lock"))locked=true;
        if(flag("mask")||locked)web.setVisibility(android.view.View.INVISIBLE);
        super.onPause();
    }
    @Override protected void onResume(){
        super.onResume();
        if(authenticating)return;
        if(!locked){web.setVisibility(android.view.View.VISIBLE);return;}
        web.setVisibility(android.view.View.INVISIBLE);
        authenticating=true;
        try{
            if(android.os.Build.VERSION.SDK_INT>=30){
                int modes=android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_STRONG
                    |android.hardware.biometrics.BiometricManager.Authenticators.DEVICE_CREDENTIAL;
                new android.hardware.biometrics.BiometricPrompt.Builder(this)
                    .setTitle("解锁三人行").setAllowedAuthenticators(modes).build()
                    .authenticate(new android.os.CancellationSignal(),getMainExecutor(),
                        new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback(){
                            @Override public void onAuthenticationSucceeded(android.hardware.biometrics.BiometricPrompt.AuthenticationResult r){authenticated(true);}
                            @Override public void onAuthenticationError(int code,CharSequence msg){authenticated(false);}
                        });
            }else{
                Intent prompt=getSystemService(android.app.KeyguardManager.class)
                    .createConfirmDeviceCredentialIntent("解锁三人行",null);
                if(prompt==null){authenticated(false);return;}
                startActivityForResult(prompt,UNLOCK);
            }
        }catch(Exception error){authenticated(false);}
    }
    private void appearance(int mode){
        boolean dark=mode==2||(mode==0&&(getResources().getConfiguration().uiMode&48)==32);
        int color=dark?0xff09090a:0xfff2f2f7;
        android.view.View decor=getWindow().getDecorView();
        int flags=android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        decor.setSystemUiVisibility(dark?decor.getSystemUiVisibility()&~flags:decor.getSystemUiVisibility()|flags);
        getWindow().setStatusBarColor(color);
        getWindow().setNavigationBarColor(color);
        web.setBackgroundColor(color);
        ((android.view.View)web.getParent()).setBackgroundColor(color);
    }
    @Override public void onCreate(Bundle saved){
        super.onCreate(saved);
        store=new Store();
        FrameLayout root=new FrameLayout(this);
        if(android.os.Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v,i)->{
                android.graphics.Insets in=i.getInsets(android.view.WindowInsets.Type.systemBars()
                    |android.view.WindowInsets.Type.displayCutout()|android.view.WindowInsets.Type.ime());
                v.setPadding(in.left,in.top,in.right,in.bottom);
                return android.view.WindowInsets.CONSUMED;
            });
        }
        web=new WebView(this);
        root.addView(web,-1,-1);
        locked=flag("lock");
        secure(locked||flag("mask"));
        if(locked)web.setVisibility(android.view.View.INVISIBLE);
        setContentView(root);
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){return true;}
        });
        web.addJavascriptInterface(store,"TravelStore");
        try(java.io.InputStream input=getAssets().open("index.html");
            java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream()){
            byte[] buffer=new byte[8192];
            int n;
            while((n=input.read(buffer))!=-1)bytes.write(buffer,0,n);
            web.loadDataWithBaseURL(ORIGIN,bytes.toString("UTF-8"),"text/html","UTF-8",null);
        }catch(IOException e){throw new IllegalStateException("无法加载本地界面",e);}
    }
    private void deliverPhoto(int id,String data){
        runOnUiThread(()->{
            if(!isFinishing()&&!isDestroyed())
                web.evaluateJavascript("window.onTripPhoto("+id+","+JSONObject.quote(data)+")",null);
        });
    }
    private Bitmap decodeCover(Uri uri) throws IOException {
        if(android.os.Build.VERSION.SDK_INT>=28){
            ImageDecoder.Source source=ImageDecoder.createSource(getContentResolver(),uri);
            return ImageDecoder.decodeBitmap(source,(decoder,info,src)->{
                decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                int width=info.getSize().getWidth(),height=info.getSize().getHeight();
                float scale=Math.min(1f,2048f/Math.max(width,height));
                decoder.setTargetSize(Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale)));
            });
        }
        BitmapFactory.Options opts=new BitmapFactory.Options();
        opts.inJustDecodeBounds=true;
        try(java.io.InputStream in=getContentResolver().openInputStream(uri)){
            BitmapFactory.decodeStream(in,null,opts);
        }
        opts.inJustDecodeBounds=false;
        opts.inSampleSize=1;
        while(Math.max(opts.outWidth,opts.outHeight)/opts.inSampleSize>2048)opts.inSampleSize*=2;
        try(java.io.InputStream in=getContentResolver().openInputStream(uri)){
            return BitmapFactory.decodeStream(in,null,opts);
        }
    }
    private static final int EXPORT=204,IMPORT=205,MAX_BYTES=24*1024*1024;
    private volatile String transfer;
    private void notifyPage(String event){
        runOnUiThread(()->{
            if(!isFinishing()&&!isDestroyed())
                web.evaluateJavascript("window.onTripFile && window.onTripFile('"+event+"')",null);
        });
    }
    private void handleDocument(int request,int result,Intent data){
        Uri uri=data==null?null:data.getData();
        final String payload=transfer;
        transfer=null;
        if(result!=RESULT_OK||uri==null){notifyPage("cancel");return;}
        if(!"content".equals(uri.getScheme())){notifyPage("error");return;}
        new Thread(()->{
            try{
                if(request==EXPORT){
                    if(payload==null)throw new IOException();
                    try(java.io.OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
                        out.write(payload.getBytes("UTF-8"));
                    }
                    notifyPage("saved");
                }else{
                    try(java.io.InputStream in=getContentResolver().openInputStream(uri);
                        java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream()){
                        byte[] buf=new byte[16384];
                        int n;
                        while((n=in.read(buf))!=-1){
                            if(bytes.size()+n>MAX_BYTES){notifyPage("large");return;}
                            bytes.write(buf,0,n);
                        }
                        transfer=bytes.toString("UTF-8");
                    }
                    notifyPage("loaded");
                }
            }catch(Exception e){notifyPage("error");}
        },"TripBackup").start();
    }
    private void chooseDocument(boolean save){
        runOnUiThread(()->{
            Intent pick=new Intent(save?Intent.ACTION_CREATE_DOCUMENT:Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE).setType(save?"application/json":"*/*");
            if(save)pick.putExtra(Intent.EXTRA_TITLE,"三人行-"+System.currentTimeMillis()+".json");
            try{startActivityForResult(pick,save?EXPORT:IMPORT);}
            catch(Exception e){transfer=null;notifyPage("error");}
        });
    }
    private void shareImage(String encoded){
        new Thread(()->{
            try{
                File dir=getCacheDir();
                File[] old=dir.listFiles();
                if(old!=null)for(File f:old)if(f.getName().startsWith("statement-")&&
                    System.currentTimeMillis()-f.lastModified()>86400000L)f.delete();
                File file=new File(dir,"statement-"+java.util.UUID.randomUUID()+".png");
                try(FileOutputStream out=new FileOutputStream(file)){
                    out.write(Base64.decode(encoded,Base64.NO_WRAP));
                }
                Uri uri=new Uri.Builder().scheme("content").authority(getPackageName()+".statements")
                    .appendPath(file.getName()).build();
                runOnUiThread(()->{
                    try{
                        Intent send=new Intent(Intent.ACTION_SEND).setType("image/png")
                            .putExtra(Intent.EXTRA_STREAM,uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        send.setClipData(android.content.ClipData.newRawUri("Statement",uri));
                        startActivity(Intent.createChooser(send,"分享对账单"));
                    }catch(Exception e){notifyPage("error");}
                });
            }catch(Exception e){notifyPage("error");}
        },"TripStatement").start();
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==UNLOCK){authenticated(result==RESULT_OK);return;}
        if(request==EXPORT||request==IMPORT){handleDocument(request,result,data);return;}
        if(request!=PHOTO||result!=RESULT_OK||data==null)return;
        final int id=requestId;
        Uri uri=data.getData();
        if(uri==null||!"content".equals(uri.getScheme())){deliverPhoto(id,"");return;}
        new Thread(()->{
            try{
                Bitmap source=decodeCover(uri);
                if(source==null)throw new IOException();
                float scale=Math.max(960f/source.getWidth(),480f/source.getHeight());
                float w=source.getWidth()*scale,h=source.getHeight()*scale;
                Bitmap cover=Bitmap.createBitmap(960,480,Bitmap.Config.ARGB_8888);
                new Canvas(cover).drawBitmap(source,null,new RectF(480-w/2,240-h/2,480+w/2,240+h/2),
                    new Paint(Paint.FILTER_BITMAP_FLAG));
                source.recycle();
                java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();
                if(!cover.compress(Bitmap.CompressFormat.JPEG,84,bytes))throw new IOException();
                cover.recycle();
                deliverPhoto(id,"data:image/jpeg;base64,"+Base64.encodeToString(bytes.toByteArray(),Base64.NO_WRAP));
            }catch(Exception error){deliverPhoto(id,"");}
        },"CoverPhoto").start();
    }
    @Override public void onBackPressed(){
        web.evaluateJavascript("window.tripBack && window.tripBack()",result->{
            if(!"true".equals(result))finish();
        });
    }
    @Override public void onDestroy(){
        web.destroy();store.close();super.onDestroy();
    }
    public final class Store {
        private final SQLiteDatabase db=openOrCreateDatabase("trips.db",MODE_PRIVATE,null);
        Store(){
            db.execSQL("CREATE TABLE IF NOT EXISTS snapshots(seq INTEGER PRIMARY KEY,data TEXT NOT NULL)");
        }
        synchronized void close(){db.close();}
        @JavascriptInterface public boolean systemDark(){
            return (getResources().getConfiguration().uiMode&android.content.res.Configuration.UI_MODE_NIGHT_MASK)
                ==android.content.res.Configuration.UI_MODE_NIGHT_YES;
        }
        @JavascriptInterface public void theme(int mode){runOnUiThread(()->appearance(mode));}
        @JavascriptInterface public void tap(){runOnUiThread(()->web.performHapticFeedback(android.view.HapticFeedbackConstants.CLOCK_TICK));}
        @JavascriptInterface public boolean enabled(String key){return flag(key);}
        @JavascriptInterface public boolean protect(String key,boolean value){
            if(!"lock".equals(key)&&!"mask".equals(key))return false;
            if("lock".equals(key)&&value&&!getSystemService(android.app.KeyguardManager.class).isDeviceSecure())return false;
            if(!privacy().edit().putBoolean(key,value).commit())return false;
            runOnUiThread(()->secure(flag("mask")||flag("lock")));
            return true;
        }
        @JavascriptInterface public long diskBytes(){
            long n=0;
            File dir=getDatabasePath("trips.db").getParentFile();
            File[] files=dir.listFiles();
            if(files!=null)for(File f:files)if(f.getName().startsWith("trips.db"))n+=f.length();
            return n;
        }
        @JavascriptInterface public String version(){
            try{return getPackageManager().getPackageInfo(getPackageName(),0).versionName;}
            catch(Exception e){return "";}
        }
        @JavascriptInterface public void project(boolean license){
            String url="https://github.com/Haibara818ai/SanRenXing-An-Offline-Travel-Expense-Splitter-for-Android";
            runOnUiThread(()->{
                try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url+(license?"/blob/main/LICENSE":""))));}
                catch(Exception e){notifyPage("error");}
            });
        }
        @JavascriptInterface public boolean beta(){return getPackageName().endsWith(".beta");}
        @JavascriptInterface public void share(String image){shareImage(image);}
        @JavascriptInterface public void backup(String json){
            if(json.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>MAX_BYTES){notifyPage("large");return;}
            transfer=json;
            chooseDocument(true);
        }
        @JavascriptInterface public void restore(){chooseDocument(false);}
        @JavascriptInterface public String takeFile(){String data=transfer;transfer=null;return data;}
        @JavascriptInterface public void pickPhoto(int id){
            runOnUiThread(()->{
                requestId=id;
                Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
                try{startActivityForResult(pick,PHOTO);}
                catch(android.content.ActivityNotFoundException e){deliverPhoto(id,"");}
            });
        }
        @JavascriptInterface public synchronized String read(){
            try{
                StringBuilder s=new StringBuilder();
                try(Cursor c=db.rawQuery("SELECT data FROM snapshots ORDER BY seq",null)){
                    while(c.moveToNext())s.append(c.getString(0));
                }
                if(s.length()>0)return s.toString();
                try(Cursor c=db.rawQuery("SELECT 1 FROM sqlite_master WHERE type='table' AND name='trips'",null)){
                    if(!c.moveToFirst())return "[]";
                }
                JSONArray trips=new JSONArray();
                try(Cursor t=db.rawQuery("SELECT id,name,party FROM trips ORDER BY id DESC",null)){
                    while(t.moveToNext()){
                        JSONArray rows=new JSONArray();
                        try(Cursor b=db.rawQuery("SELECT day,category,amount,people,mode,note FROM bills WHERE trip=? ORDER BY day DESC,id DESC",new String[]{t.getString(0)})){
                            while(b.moveToNext())rows.put(new JSONArray().put(b.getString(0)).put(b.getInt(1))
                                .put(b.getLong(2)).put(b.getInt(3)).put(b.getInt(4)).put(b.getString(5)));
                        }
                        trips.put(new JSONObject().put("name",t.getString(1)).put("party",t.getInt(2)).put("rows",rows));
                    }
                }
                return new JSONObject().put("legacy",trips).toString();
            } catch(Exception error){return "";}
        }
        @JavascriptInterface public synchronized boolean write(String json){
            try{
                if(json.startsWith("{")){
                    JSONObject snapshot=new JSONObject(json);
                    if(snapshot.getInt("format")!=2)return false;
                    snapshot.getJSONArray("trips");
                    snapshot.getJSONObject("prefs");
                }else new JSONArray(json);
                db.beginTransaction();
                try{
                    db.delete("snapshots",null,null);
                    for(int i=0;i<json.length();){
                        int end=Math.min(json.length(),i+65536);
                        if(Character.isHighSurrogate(json.charAt(end-1)))end--;
                        ContentValues values=new ContentValues();
                        values.put("seq",i);
                        values.put("data",json.substring(i,end));
                        db.insertOrThrow("snapshots",null,values);
                        i=end;
                    }
                    db.setTransactionSuccessful();
                } finally {db.endTransaction();}
                return true;
            }catch(Exception error){return false;}
        }
    }
}
