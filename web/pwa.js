// Install only on explicit request; never pop up an install or update prompt.
const webMode=['https:','http:'].includes(location.protocol);
const canCache=webMode&&window.isSecureContext&&'serviceWorker' in navigator;
const standalone=()=>!!navigator.standalone||matchMedia('(display-mode: standalone)').matches;
let installEvent,registration,offlineState=canCache?'正在准备离线资源':'暂不能离线使用';
const appleDevice=/(iPhone|iPad|iPod)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const androidDevice=/Android/.test(navigator.userAgent);
function installationRow(){
 return webMode?`<div id="installRow">${setting('installation','HardDrive','安装与离线',offlineState)}</div>`:'';
}
function refreshInstallState(){
 const row=$('#installRow small');if(row)row.textContent=offlineState;
 const status=$('#offlineState');if(status)status.textContent=offlineState;
 const btn=$('#installNow');if(btn)btn.hidden=appleDevice||!installEvent||standalone();
 const note=$('#updateNote');if(note)note.hidden=!registration?.waiting;
}
function setOfflineState(state){offlineState=state;refreshInstallState()}
function installation(){
 const iOS='<div><b>iPhone / iPad</b><p>用 Safari 打开，点「共享」或「分享」→「添加到主屏幕」。如有「作为网页 App 打开」，请开启它，再点「添加」。</p></div>';
 const android='<div><b>安卓</b><p>在 Chrome 中打开，点右上角菜单 →「添加到主屏幕」→「安装」。</p></div>';
 sheet('安装与离线',`<div class="installGuide">
 <div class="offlineHero">${image('sun','installIcon','HAFE')}<div><h3>HAFE · ${standalone()?'主屏幕版':'饮食手账'}</h3><span id="offlineState">${offlineState}</span></div></div>
 ${!canCache?'<p>请用支持离线功能的浏览器打开 HTTPS 正式网址。</p>':standalone()?'<p>你已从主屏幕打开 HAFE。离线就绪后，断网也能记录和查看手账。</p>':`<div class="installSteps">${androidDevice?android:appleDevice?iOS:iOS+android}</div>
 <div id="installNow" hidden>${primary('installApp','安装 HAFE')}</div>
 <p>添加后，请联网从桌面打开一次，看到「离线已就绪」再断网。</p>`}
 <p id="updateNote" hidden>新版本已下载。保存手头的记录，关闭所有 HAFE 窗口和标签页，再打开即可使用。</p>
 <div class="localNote">${ic('Database',16)}<span>记录只存本机，不随安装自动迁移。换设备或清理浏览数据前，请到「我的 → 备份与恢复」导出备份。</span></div>
 ${canCache?button('checkOffline',ic('RotateCcw',15)+' 检查离线资源','link'):''}</div>`);
 refreshInstallState();
}
async function installApp(){
 const prompt=installEvent;if(!prompt)return;
 installEvent=null;refreshInstallState();
 try{await prompt.prompt();await prompt.userChoice}catch{toast('请使用浏览器菜单添加到主屏幕')}
}
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installEvent=event;refreshInstallState()});
window.addEventListener('appinstalled',()=>{installEvent=null;refreshInstallState();toast('已添加 HAFE')});
// The worker activates only after the entire shell has been cached.
function watchWorker(worker){
 if(!worker)return;
 const sync=()=>{
  if(worker.state==='activated'||registration?.active?.state==='activated')setOfflineState('离线已就绪');
  else if(worker.state==='redundant')setOfflineState('未就绪，请联网重试');
  refreshInstallState();
 };
 worker.addEventListener('statechange',sync);sync();
}
async function prepareOffline(){
 if(!canCache)return;
 try{
  registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  registration.addEventListener('updatefound',()=>watchWorker(registration.installing));
  watchWorker(registration.active);watchWorker(registration.installing||registration.waiting);
 }catch{setOfflineState('未就绪，请联网重试')}
}
async function checkOffline(){
 if(!registration){await prepareOffline();return}
 try{
  await registration.update();
  if(registration.active?.state==='activated')setOfflineState('离线已就绪');
  toast(registration.installing?'正在下载离线资源':registration.waiting?'新版本已就绪':offlineState);
 }catch{toast('当前无法联网检查，稍后再试')}
}
if(canCache)window.addEventListener('load',prepareOffline,{once:true});
