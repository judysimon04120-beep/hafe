# Exercise the real compiled WebViewClient on a host JVM. Only Android callback types are stubbed.
param([Parameter(Mandatory)]$Jdk,[Parameter(Mandatory)]$AndroidJar,[Parameter(Mandatory)]$BuildDir)
$ErrorActionPreference='Stop';$PSNativeCommandUseErrorActionPreference=$true
$dir="$BuildDir/route-check"
New-Item -ItemType Directory -Force $dir | Out-Null
'package android.webkit; public class WebViewClient { public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){throw new AssertionError();} }' | Set-Content "$dir/WebViewClient.java"
'package android.net; public class Uri {private final String url; public Uri(String url){this.url=url;} public String toString(){return url;}}'|Set-Content "$dir/Uri.java"
'package android.webkit; public interface WebResourceRequest {android.net.Uri getUrl(); String getMethod(); boolean isForMainFrame();}'|Set-Content "$dir/WebResourceRequest.java"
'package android.webkit; public class WebResourceResponse {public int status; public WebResourceResponse(String mime,String enc,int code,String reason,java.util.Map headers,java.io.InputStream data){status=code;}}'|Set-Content "$dir/WebResourceResponse.java"
@"
import android.webkit.*;
import android.net.Uri;
public class Check {
 static WebViewClient pages;
 static void check(String url,boolean main,String method,int expected){
   WebResourceResponse res=pages.shouldInterceptRequest(null,new WebResourceRequest(){
     public Uri getUrl(){return new Uri(url);}public String getMethod(){return method;}public boolean isForMainFrame(){return main;}
   });
   int actual=res==null?0:res.status;
   if(actual!=expected) throw new AssertionError(method+" "+url.substring(0,Math.min(url.length(),30))+" expected "+(expected==0?"WebView image decoding":expected)+", got "+actual);
 }
 public static void main(String[] args)throws Exception {
   var constructor=Class.forName("io.github.judysimon04120.hafe.Diary`$LocalPages").getDeclaredConstructor();constructor.setAccessible(true);pages=(WebViewClient)constructor.newInstance();
   String avatar="data:image/jpeg;base64,/9j/4AAQSkZJRg==";
   check(avatar,false,"GET",0);
   for(String type:new String[]{"png","webp"})check("data:image/"+type+";base64,AAAA",false,"GET",0);
   check(avatar,true,"GET",404); check(avatar,false,"POST",404);
   for(String other:new String[]{"data:text/html;base64,AAAA","data:image/svg+xml;base64,AAAA","https://example.org/test.png","file:///x.png","content://test/img"})check(other,false,"GET",404);
   System.out.println("Native interceptor: avatar and sticker images passed to WebView, other routes still blocked");
 }
}
"@ | Set-Content "$dir/Check.java"
& "$Jdk/bin/javac.exe" -classpath $AndroidJar -d $dir "$dir/Check.java" "$dir/WebViewClient.java" "$dir/WebResourceRequest.java" "$dir/WebResourceResponse.java" "$dir/Uri.java"
& "$Jdk/bin/java.exe" -cp "$dir;$BuildDir/classes.jar;$AndroidJar" Check
