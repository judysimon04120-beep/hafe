param([Parameter(Mandatory)]$Jdk,[Parameter(Mandatory)]$Tools,[Parameter(Mandatory)]$AndroidJar,[Parameter(Mandatory)]$BuildDir,[switch]$FirstSigning)
$ErrorActionPreference='Stop';$PSNativeCommandUseErrorActionPreference=$true
$Jdk=(Resolve-Path $Jdk).Path;$Tools=(Resolve-Path $Tools).Path;$AndroidJar=(Resolve-Path $AndroidJar).Path
$build=(New-Item -Type Directory -Path $BuildDir).FullName
$web=(Resolve-Path "$PSScriptRoot/..").Path
node "$web/build.cjs"
node "$PSScriptRoot/prepare.cjs" "$web/dist" $build
& "$Tools/aapt2.exe" compile --dir "$build/res" -o "$build/resources.zip"
& "$Tools/aapt2.exe" link -o "$build/raw.apk" -I $AndroidJar --manifest "$PSScriptRoot/AndroidManifest.xml" -A "$build/assets" "$build/resources.zip"
New-Item -Type Directory "$build/classes" |Out-Null
& "$Jdk/bin/javac.exe" -encoding UTF-8 -source 8 -target 8 -bootclasspath "$Tools/core-lambda-stubs.jar;$AndroidJar" -d "$build/classes" "$PSScriptRoot/src/Diary.java" "$PSScriptRoot/src/Shot.java"
& "$Jdk/bin/jar.exe" cf "$build/classes.jar" -C "$build/classes" .
& "$Jdk/bin/java.exe" -cp "$Tools/lib/d8.jar" com.android.tools.r8.D8 --release --lib $AndroidJar --min-api 26 --output $build "$build/classes.jar"
$zip=[IO.Compression.ZipFile]::Open("$build/raw.apk",'Update')
try{[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,"$build/classes.dex",'classes.dex')|Out-Null}finally{$zip.Dispose()}
& "$Tools/zipalign.exe" -f 4 "$build/raw.apk" "$build/aligned.apk"
$private=Join-Path $env:LOCALAPPDATA 'HAFE/Signing';$store="$private/hafe.p12";$key="$private/secret.dpapi"
$apk="$build/HAFE-v1.0.1-r2.apk"
try{
 if($FirstSigning){
  if((Test-Path $store) -or (Test-Path $key)){throw 'Signing identity exists. Do not recreate.'}
  New-Item -Type Directory -Force $private|Out-Null
  $env:HAFE_SIGNING_PASSWORD=[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(36))
  ConvertTo-SecureString $env:HAFE_SIGNING_PASSWORD -AsPlainText -Force|ConvertFrom-SecureString|Set-Content $key
  & "$Jdk/bin/keytool.exe" -genkeypair -alias hafe -dname 'CN=HAFE, O=HAFE' -keyalg RSA -keysize 3072 -sigalg SHA256withRSA -validity 15000 -storetype PKCS12 -keystore $store -storepass:env HAFE_SIGNING_PASSWORD
 }else{
  $env:HAFE_SIGNING_PASSWORD=Get-Content $key|ConvertTo-SecureString|ConvertFrom-SecureString -AsPlainText
 }
 & "$Jdk/bin/java.exe" -jar "$Tools/lib/apksigner.jar" sign --ks $store --ks-key-alias hafe --ks-pass env:HAFE_SIGNING_PASSWORD --v4-signing-enabled false --out $apk "$build/aligned.apk"
}finally{Remove-Item Env:HAFE_SIGNING_PASSWORD -ErrorAction SilentlyContinue}
& "$Jdk/bin/java.exe" -jar "$Tools/lib/apksigner.jar" verify --verbose --print-certs $apk
& "$Tools/zipalign.exe" -c 4 $apk
& "$Tools/aapt2.exe" dump badging $apk
Get-FileHash $apk
