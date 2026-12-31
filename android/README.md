# HAFE Android · v1.0.1 · r2（102）

将已发布的 HAFE v1.0.1 打包成可转发的独立离线 APK。沿用原界面、本地数据模型及备份，不加载线上地址、无需 Chrome、无联网权限。应用内记录不与浏览器共享。今后用同一包名、同一签名和递增的 versionCode 覆盖安装。

本次修复 APK 在 WebView 回调中误拦自定义头像、食物贴纸的问题，并缩小桌面图标前景、换用绿色底色。仅允许内置静态资源和本地图片；系统相机通过限定的临时图片 URI 拍照，相册及 JSON 恢复由用户选择文件，备份通过系统文件保存窗口导出。测试覆盖版本、签名、安装包内容、窄屏记录和导出恢复。真机需另测系统相机、文件选择器及离线重启。

## 后续构建（仅开发者）

网页资源基于 v1.0.1 (`d5067f3`)。使用 Windows PowerShell 7.4+、JDK 17、Node 24 和 Android SDK Platform 35 / Build Tools 35.0.0。在仓库根目录运行：

```powershell
./android/build.ps1 -Jdk $env:JAVA_HOME -Tools "$env:ANDROID_HOME/build-tools/35.0.0" -AndroidJar "$env:ANDROID_HOME/platforms/android-35/android.jar" -BuildDir ./new-output
./android/test-native.ps1 -Jdk $env:JAVA_HOME -AndroidJar "$env:ANDROID_HOME/platforms/android-35/android.jar" -BuildDir ./new-output
node ./android/test.cjs ./new-output/assets
```

BuildDir 须为新目录。更新现有安装包时，必须沿用原签名；首次自行构建独立签名可加 `-FirstSigning`，不能用于覆盖正式安装。`test-native.ps1` 用模拟请求测试编译后的 WebView 拦截逻辑。`test.cjs` 使用 Playwright 和桌面 Chrome 测试 APK 网页层。两者均不能替代安卓真机测试。正式分发前使用 apksigner 核验签名，检查桌面图标和启动、返回键、系统相机、相册、图片粘贴、备份导出恢复、断网重开和系统键盘遮挡。Android 8.0 以上且需较新的系统 WebView。

### 签名与升级

签名身份仅保存在原 Windows 用户的 `%LOCALAPPDATA%\HAFE\Signing`，不在 Git 或源代码包中。密码由当前用户的 Windows DPAPI 保护。请勿删除或转发密钥文件；换电脑或重装系统之前请单独安全迁移签名和密码，仅复制 DPAPI 文件不足以在新系统恢复。不要用 -FirstSigning 重新创建身份，否则原用户无法覆盖升级。原签名证书 SHA-256：`6e473a8f5dd8070816055dda75816f445a58d88c2a1ca15cc047e42beff029e8`。

今后升级：保持包名、签名、内置站点源及数据库名不变，增加 AndroidManifest 的 versionCode，更新 versionName、prepare.cjs、测试及构建文件名。网页更新不自动改变 APK。只把经核验的 APK 发给使用者；备份含私人数据，绝不能作为安装附件。
