package cn.sanrenxing.trip;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

// Only a receiving app with the per-image URI grant can read a statement.
public final class StatementProvider extends ContentProvider {
    public boolean onCreate(){return true;}
    public String getType(Uri u){return "image/png";}
    private File file(Uri u){
        String name=u.getLastPathSegment();
        if(name==null||!name.matches("statement-[a-f0-9-]{36}\\.png"))throw new IllegalArgumentException();
        return new File(getContext().getCacheDir(),name);
    }
    public ParcelFileDescriptor openFile(Uri u,String mode)throws FileNotFoundException{
        if(!"r".equals(mode))throw new FileNotFoundException();
        return ParcelFileDescriptor.open(file(u),ParcelFileDescriptor.MODE_READ_ONLY);
    }
    public Cursor query(Uri u,String[] cols,String selection,String[] args,String order){
        File f=file(u);
        if(cols==null)cols=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
        MatrixCursor c=new MatrixCursor(cols);
        MatrixCursor.RowBuilder row=c.newRow();
        for(String col:cols){
            if(OpenableColumns.DISPLAY_NAME.equals(col))row.add("三人行对账单.png");
            else if(OpenableColumns.SIZE.equals(col))row.add(f.length());
            else row.add(null);
        }
        return c;
    }
    public int delete(Uri u,String s,String[] a){throw new UnsupportedOperationException();}
    public int update(Uri u,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}
    public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
}
