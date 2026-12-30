// Run after node build.cjs. This test never uses the user's browser profile.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'../dist');
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'};
const csp=fs.readFileSync(path.join(root,'_headers'),'utf8').match(/Content-Security-Policy: (.+)/)[1];
let revision=1;
const unexpected=[];
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/observer'){res.writeHead(200,{'Content-Type':'text/html'}).end('<link rel=icon href=data:,><title>Update observer</title>');return}
 const file=url.pathname.slice('/diary/'.length)||'index.html';
 if(req.method!=='GET'||!url.pathname.startsWith('/diary/')||! /^(?:assets\/)?[\w.-]+$/.test(file)||!fs.existsSync(path.join(root,file))){
  unexpected.push(req.method+' '+req.url);res.writeHead(404).end();return;
 }
 if(revision===2&&file==='photo.js'){res.writeHead(503).end();return}
 let content=fs.readFileSync(path.join(root,file));
 if(file==='sw.js'&&revision>1)content=content.toString().replace("const NAME=PREFIX+'","const NAME=PREFIX+'r"+revision+'-');
 if(file==='index.html'&&revision===3)content=content.toString().replace('<body>','<body data-release="3">');
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'text/plain','Cache-Control':'no-store','Content-Security-Policy':csp}).end(content);
});
(async()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8').replace(/^\uFEFF/,''));
 assert.equal(manifest.display,'standalone');assert.equal(manifest.short_name,'HAFE');assert.equal(manifest.start_url,'./');
 for(const size of [192,512])assert.ok(manifest.icons.some(i=>i.sizes===`${size}x${size}`&&i.purpose==='any'));
 assert.ok(manifest.icons.some(i=>i.purpose==='maskable'));
 for(const icon of manifest.icons){const buf=fs.readFileSync(path.join(root,icon.src));assert.equal(`${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`,icon.sizes)}
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const url=`http://127.0.0.1:${server.address().port}/diary/`;
 const ctx=await chromium.launchPersistentContext('',{channel:'chrome',viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 try{
 ctx.setDefaultTimeout(7000);
 ctx.on('request',r=>{if(/^https?:/.test(r.url())&&((!r.url().startsWith(url)&&r.url()!==new URL('/observer',url).href)||r.method()!=='GET'))unexpected.push(r.url())});
 ctx.on('page',p=>p.on('pageerror',e=>unexpected.push(e.message)));
 let p=await ctx.newPage();const click=name=>p.locator(`button[data-act="${name}"]`).first().click();
 await p.goto(url);await p.waitForSelector('nav');await p.waitForFunction(()=>navigator.serviceWorker.controller);
 const cdp=await ctx.newCDPSession(p);await cdp.send('Page.enable');
 const check=await cdp.send('Page.getAppManifest');assert.deepEqual(check.errors,[]);assert.ok(check.url.endsWith('manifest.webmanifest'));
 const install=await cdp.send('Page.getInstallabilityErrors');console.log('Chrome installability:',install.installabilityErrors);assert.deepEqual(install.installabilityErrors,[]);
 await click('profile');await click('installation');await p.getByText('离线已就绪',{exact:true}).last().waitFor();
 // Exercise the guide for an iPhone user agent and a home-screen launch.
 // This tests the UI branches in Chromium, not the iOS system installer.
 const guide=await ctx.newPage();
 await guide.addInitScript(()=>{
  Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Safari'});
  Object.defineProperty(navigator,'standalone',{get:()=>location.search==='?standalone'});
 });
 for(const home of [false,true]){
  await guide.goto(url+(home?'?standalone':''));
  await guide.locator('button[data-act=profile]').first().click();await guide.locator('button[data-act=installation]').click();
  await guide.locator('#offlineState').filter({hasText:'离线已就绪'}).waitFor();
  const info=await guide.locator('.installGuide').innerText();
  assert.ok(info.includes(home?'已从主屏幕打开':'Safari'));assert.ok(!info.includes('安卓'));
  assert.equal(await guide.locator('#installNow').isVisible(),false);
  if(!home&&process.env.HAFE_SCREENSHOT){await guide.waitForTimeout(600);await guide.screenshot({path:process.env.HAFE_SCREENSHOT})}
 }
 await guide.close();console.log('iPhone guide and standalone UI flags OK (simulated)');
 await click('close');await click('backup');const download=p.waitForEvent('download');await click('export');const backup=await (await download).path();await click('close');
 await click('demoInfo');await click('clean');await click('backup');await p.locator('#importer').setInputFiles(backup);await click('restoreConfirm');assert.ok(await p.evaluate(()=>validBackup(db)&&db.demo));
 await ctx.setOffline(true);await p.close();p=await ctx.newPage();await p.goto(url+'?launch=1');await p.waitForSelector('nav');
 assert.ok(await p.evaluate(()=>Array.from(document.images).every(i=>i.naturalWidth>0)));
 await click('add');await click('manual');await p.fill('[name=name]','离线早餐');await p.fill('[name=kcal]','136');await click('saveMeal');
 await p.reload();await p.getByText('离线早餐',{exact:true}).first().waitFor();console.log('offline cold start, save, images and reload OK');
 await ctx.setOffline(false);await p.evaluate(async()=>{await caches.open('unrelated-cache')});
 await click('add');await click('manual');await p.fill('[name=name]','草稿保留');
 for(revision of [2,3]){
  const result=await p.evaluate(async()=>{
   const reg=await navigator.serviceWorker.ready;
   const state=new Promise(ok=>reg.addEventListener('updatefound',()=>{
    const worker=reg.installing;worker.addEventListener('statechange',()=>{if(['redundant','installed'].includes(worker.state))ok(worker.state)})
   },{once:true}));
   await reg.update();return Promise.race([state,new Promise(ok=>setTimeout(()=>ok('timeout'),8000))]);
  });
  assert.equal(result,revision===2?'redundant':'installed');
  assert.equal(await p.inputValue('[name=name]'),'草稿保留');
  assert.ok(await p.evaluate(async()=>!(await (await fetch('./')).text()).includes('data-release="3"')));
 }
 // Watch activation from outside the worker scope: a new client opened too
 // soon can keep the previous release alive instead of testing the update.
 const observer=await ctx.newPage();await observer.goto(new URL('/observer',url).href);
 await observer.evaluate(async scope=>{
  const reg=await navigator.serviceWorker.getRegistration(scope),worker=reg.waiting;
  window.updateComplete=false;
  worker.addEventListener('statechange',()=>{if(worker.state==='activated')window.updateComplete=true});
 },url);
 await ctx.setOffline(true);await p.close();await observer.waitForFunction(()=>window.updateComplete);await observer.close();
 p=await ctx.newPage();await p.goto(url);await p.waitForSelector('body[data-release="3"]');await p.getByText('离线早餐',{exact:true}).first().waitFor();
 const cachesLeft=await p.evaluate(()=>caches.keys());assert.ok(cachesLeft.includes('unrelated-cache'));assert.equal(cachesLeft.length,2);
 assert.deepEqual(unexpected,[]);console.log('update failure fallback, deferred update, preserved records, no external requests OK');
 }finally{await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
