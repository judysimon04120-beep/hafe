package io.github.judysimon04120.hafe;
import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

// Only a single temporary camera output, never arbitrary paths.
public final class Shot extends ContentProvider {
    static final Uri URI=Uri.parse("content://io.github.judysimon04120.hafe.shot/meal.jpg");
    static File file(Context ctx){return new File(ctx.getCacheDir(),"meal.jpg");}
    public boolean onCreate(){return true;}
    public String getType(Uri u){return URI.equals(u)?"image/jpeg":null;}
    public ParcelFileDescriptor openFile(Uri u,String mode)throws FileNotFoundException {
        if(!URI.equals(u))throw new FileNotFoundException();
        return ParcelFileDescriptor.open(file(getContext()),ParcelFileDescriptor.parseMode(mode));
    }
    public Cursor query(Uri u,String[] columns,String s,String[] args,String sort){
        if(!URI.equals(u))return null;
        if(columns==null)columns=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
        MatrixCursor c=new MatrixCursor(columns); MatrixCursor.RowBuilder r=c.newRow();
        for(String col:columns){
            if(OpenableColumns.DISPLAY_NAME.equals(col))r.add("meal.jpg");
            else if(OpenableColumns.SIZE.equals(col))r.add(file(getContext()).length());
            else r.add(null);
        }
        return c;
    }
    public int update(Uri u,ContentValues values,String s,String[] args){throw new UnsupportedOperationException();}
    public Uri insert(Uri u,ContentValues values){throw new UnsupportedOperationException();}
    public int delete(Uri u,String s,String[] args){throw new UnsupportedOperationException();}
}
