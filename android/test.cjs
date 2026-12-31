const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(process.argv[2]),origin='https://appassets.androidplatform.net';
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const p=await browser.newPage({viewport:{width:360,height:780},hasTouch:true,isMobile:true});p.setDefaultTimeout(6000);
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 p.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.log(msg.text())}});
 await p.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==origin||!/^\/(index\.html|[a-z]+\.(css|js)|assets\/[a-z0-9]+\.png)$/.test(u.pathname)){errors.push(u.href);return route.abort()};await route.fulfill({path:path.join(root,u.pathname)})});
 await p.addInitScript(()=>{window.saved='';window.HafeBackup={choose:()=>writeDiaryBackup(),append:chunk=>{if(chunk.length>65536)throw Error('too long');saved+=chunk;return true},finish:()=>true}});
 const click=act=>p.locator(`[data-act="${act}"]`).first().click();
 await p.goto(origin+'/index.html');await p.waitForSelector('nav');assert.equal(await p.evaluate(()=>diaryBack()),false);
 await click('add');await click('manual');await p.fill('[name=name]','测试米饭');await p.fill('[name=kcal]','220');await click('alsoSave');await click('saveMeal');await p.waitForSelector('nav');await p.reload();await p.waitForSelector('nav');assert.ok(await p.evaluate(()=>db.custom.some(x=>x.name==='测试米饭')));
 await click('add');await click('album');await p.setInputFiles('#gallery',path.join(root,'assets','rice.png'));await p.waitForSelector('#mealform');await p.fill('[name=name]','图片记录');await p.fill('[name=kcal]','333');await click('saveMeal');await click('profile');await p.getByText('v1.0.1',{exact:true}).waitFor();assert.equal(await p.locator('#installRow').count(),0);
 const checkAvatar=async (selector)=>p.locator(selector).evaluate(async i=>{await i.decode();return [i.getAttribute('src'),i.offsetWidth,i.offsetHeight,getComputedStyle(i).objectFit]});
 assert.deepEqual(await checkAvatar('.user .avatar'),['assets/sun.png',64,64,'cover']);
 await click('editProfile');
 const chooser=p.waitForEvent('filechooser');await click('avatar');await (await chooser).setFiles(path.join(root,'assets','maskable.png'));
 await p.waitForSelector('#avatarView[src^="data:image/"]');
 const avatar=await checkAvatar('#avatarView');assert.match(avatar[0],/^data:image\/jpeg;base64,/);
 assert.deepEqual(avatar.slice(1),[64,64,'cover']);
 await click('saveProfile');assert.deepEqual(await checkAvatar('.user .avatar'),avatar);
 await p.reload();await click('profile');assert.deepEqual(await checkAvatar('.user .avatar'),avatar);
 await click('editProfile');assert.deepEqual(await checkAvatar('#avatarView'),avatar);await p.evaluate(()=>diaryBack());
 console.log('Avatar: default image, gallery selection, preview, save and reload passed');
 await p.evaluate(()=>{for(let i=0;i<4;i++)db.meals.push({...db.meals.at(-1),id:uid()})});await click('backup');await click('export');const saved=await p.evaluate(()=>saved);assert.ok(saved.length>65536);assert.ok(JSON.parse(saved).meals.some(x=>x.name==='图片记录'&&x.pic.startsWith('data:image/')));
 await p.setInputFiles('#importer',{name:'sample.json',mimeType:'application/json',buffer:Buffer.from(saved)});await click('restoreConfirm');await p.waitForSelector('nav');assert.ok(await p.evaluate(()=>validBackup(db)));assert.deepEqual(await checkAvatar('.user .avatar'),avatar);assert.ok(await p.evaluate(()=>diaryBack()));await p.waitForSelector('nav');await p.locator('.sticker img[src^="data:image/"]').first().evaluate(i=>i.decode());assert.deepEqual(errors,[]);console.log('APK web layer: packaged URLs, reload, photos, templates, backup roundtrip ('+saved.length+' chars), back and 360px UI passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
