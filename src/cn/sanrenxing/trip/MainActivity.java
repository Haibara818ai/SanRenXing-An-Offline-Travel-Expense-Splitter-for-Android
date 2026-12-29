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
import java.io.IOException;

public class MainActivity extends Activity {
    private static final String ORIGIN="https://appassets.androidplatform.net/";
    private WebView web;
    private Store store;
    private static final int PHOTO=203;
    private int requestId;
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
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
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
                new JSONArray(json);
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
