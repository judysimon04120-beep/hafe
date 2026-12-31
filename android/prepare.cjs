const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dist=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);
const read=f=>fs.readFileSync(path.join(dist,f),'utf8');
const assets=path.join(out,'assets');fs.mkdirSync(assets,{recursive:true});
let html=read('index.html').replace('<link rel="manifest" href="manifest.webmanifest">',`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; base-uri 'none'; form-action 'none'; frame-src 'none'">`).replace('src="pwa.js"','src="android.js"');
assert.ok(html.includes('android.js')&&html.includes('Content-Security-Policy'));
fs.writeFileSync(path.join(assets,'index.html'),html);
let journal=read('journal.js').replace('installation,installApp,checkOffline,','').replace(/function exportData\(\)\{[^\n]+/,'function exportData(){HafeBackup.choose()}').replace('记录只保存在当前设备的浏览器中。清除浏览数据、切换浏览器或更换访问地址后，记录可能无法读取。','记录只保存在本应用内，不与浏览器同步。卸载、清除应用数据或换手机前，请先导出备份。');
assert.ok(journal.includes('HafeBackup.choose')&&journal.includes('v1.0.1')&&!journal.includes('checkOffline'));
fs.writeFileSync(path.join(assets,'journal.js'),journal);
fs.copyFileSync(path.join(__dirname,'android.js'),path.join(assets,'android.js'));
const files=JSON.parse(read('sw.js').match(/const FILES=(\[.*\]);/)[1]);
for(const f of [...files,'LICENSE-lucide.txt']){
 if(['./','journal.js','manifest.webmanifest','pwa.js'].includes(f))continue;
 assert.match(f,/^(assets\/)?[\w.-]+$/);
 fs.mkdirSync(path.dirname(path.join(assets,f)),{recursive:true});fs.copyFileSync(path.join(dist,f),path.join(assets,f));
}
fs.cpSync(path.join(__dirname,'res'),path.join(out,'res'),{recursive:true});
for(const [folder,file] of [['mipmap-xxxhdpi','haffy192'],['drawable-nodpi','maskable']]){
 const dest=path.join(out,'res',folder);fs.mkdirSync(dest);fs.copyFileSync(path.join(dist,'assets',file+'.png'),path.join(dest,'haffy.png'));
}
// Place the PWA maskable bitmap in Android's central 72/108 viewport with a small bleed.
const adaptive=path.join(out,'res','mipmap-anydpi-v26');fs.mkdirSync(adaptive);
fs.writeFileSync(path.join(adaptive,'haffy.xml'),'<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/icon_base"/><foreground><inset android:drawable="@drawable/haffy" android:inset="16%"/></foreground></adaptive-icon>');
