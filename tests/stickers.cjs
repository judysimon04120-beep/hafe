// Run after node build.cjs. All data and clipboard images are synthetic.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const p=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
 p.setDefaultTimeout(3500);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 const click=a=>p.locator(`button[data-act="${a}"]`).first().click(),fill=(k,v)=>p.fill(`[name="${k}"]`,v);
 const snap=async name=>{if(process.env.HAFE_SCREEN){await p.evaluate(()=>{document.activeElement.blur();document.querySelector('#toast').classList.remove('show')});await p.waitForTimeout(350);await p.screenshot({path:path.join(process.env.HAFE_SCREEN,name+'.png')})}};
 await p.goto(pathToFileURL(path.resolve(__dirname,'../HAFE.html')).href);await p.waitForSelector('nav');
 await p.evaluate(()=>{
  db.custom.push({id:'prior',name:'旧贝果',cat:'自定义',unit:'个',pic:'bagel',kcal:180,carb:'',fat:'',protein:''});
  if(!validBackup(db))throw Error('bad legacy fixture');persist();
 });
 const snapped=await p.evaluate(()=>{
  const c=canvas(160,110),g=c.getContext('2d');g.fillStyle='#c88';g.fillRect(0,0,160,110);
  g.fillStyle='white';g.fillRect(20,20,55,55);g.fillRect(95,43,40,40);g.fillRect(7,7,1,1);
  const ok=snapInside(g,160,110);return [ok,...[[35,40],[115,55],[7,7]].map(([x,y])=>g.getImageData(x,y,1,1).data[3])];
 });assert.deepEqual(snapped,[true,255,255,0]);
 await click('add');await click('library');await p.selectOption('[name=libMeal]','午餐');await click('more');
 await p.fill('#search','贝果');await p.locator('[data-act=more][data-v=prior]').click();
 await click('editCustom');await fill('name','旧贝果大号');await fill('kcal','275');await snap('foodedit');await click('saveMeal');
 assert.equal(await p.inputValue('[name=libMeal]'),'午餐');assert.equal(await p.inputValue('#search'),'贝果');
 assert.deepEqual(await p.evaluate(()=>[db.custom.length,db.custom[0].kcal,selection().length,libTotal('kcal')]),[1,275,2,await p.evaluate(()=>selection()[0].kcal+275)]);
 await snap('libraryedit');await click('editCustom');await click('deleteCustom');await click('removeCustom');
 assert.deepEqual(await p.evaluate(()=>[db.custom.length,selection().length,Object.keys(basket).length]),[0,1,1]);
 await click('leaveLib');await click('add');await click('manual');await fill('name','煎蛋');await fill('kcal','98');
 await p.evaluate(()=>{
  // Do not read or modify the user's clipboard.
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{read:async()=>{
   const c=canvas(300,240),g=c.getContext('2d');g.fillStyle='#fdf9f4';g.beginPath();g.ellipse(150,120,105,78,-.18,0,Math.PI*2);g.fill();g.fillStyle='#f1a73a';g.beginPath();g.arc(162,110,39,0,Math.PI*2);g.fill();
   return [{types:['image/png'],getType:()=>new Promise(ok=>c.toBlob(ok))}];
  }}});
 });
 await click('pastePic');await p.waitForSelector('[data-act=lasso]');assert.equal(await p.inputValue('[name=name]'),'煎蛋');
 await click('lasso');await snap('erase');await p.click('#border');await p.click('#applySticker');assert.equal(await p.evaluate(()=>picOptions.border),false);
 await click('alsoSave');await click('alsoSave');assert.equal(await p.getAttribute('.reuse','aria-pressed'),'false');await click('alsoSave');await snap('dual');await click('saveMeal');
 assert.deepEqual(await p.evaluate(()=>[db.custom.length,db.custom[0].pic===db.meals.at(-1).pic,db.custom[0].id!==db.meals.at(-1).id,validBackup(db)]),[1,true,true,true]);
 await p.reload();await click('profile');await click('customs');await click('editCustom');await fill('kcal','194');await click('saveMeal');
 await click('editCustom');await click('deleteCustom');await click('removeCustom');
 assert.deepEqual(await p.evaluate(()=>[db.custom.length,db.meals.at(-1).kcal,validBackup(db)]),[0,98,true]);
 await click('close');await click('add');await click('manual');
 const photo=await p.evaluate(()=>{
  const c=canvas(400,340),g=c.getContext('2d');g.fillStyle='#b59272';g.fillRect(0,0,400,340);g.fillStyle='#395779';g.fillRect(0,0,400,21);
  g.fillStyle='#f1f3eb';g.beginPath();g.ellipse(200,170,120,85,-.2,0,2*Math.PI);g.fill();g.fillStyle='#e9a146';g.fillRect(164,136,72,72);return c.toDataURL().split(',')[1];
 });
 await p.setInputFiles('#gallery',{name:'dish.png',mimeType:'image/png',buffer:Buffer.from(photo,'base64')});await click('lasso');await p.click('[data-mode=snap]');
 const box=await p.locator('#lasso').boundingBox();const move=(x,y)=>p.mouse.move(box.x+box.width*x,box.y+box.height*y,{steps:5});
 await move(.08,.13);await p.mouse.down();await move(.91,.13);await move(.92,.88);await move(.08,.88);await move(.08,.13);await p.mouse.up();
 await snap('studio');await p.click('#showSticker');await snap('preview');await p.click('#applySticker');
 const alpha=(x,y)=>p.evaluate(([x,y])=>picOptions.mask.getContext('2d').getImageData(x,y,1,1).data[3],[x,y]);
 assert.equal(await alpha(200,170),255);assert.equal(await alpha(55,170),0);assert.equal(await alpha(97,171),255);
 await click('lasso');await p.click('[data-mode=erase]');await move(.5,.5);await p.mouse.down();await p.mouse.up();await p.click('#undoMask');await p.click('#redoMask');await p.click('#applySticker');assert.equal(await alpha(200,170),0);
 await click('lasso');await p.click('[data-mode=restore]');await move(.5,.5);await p.mouse.down();await p.mouse.up();await p.click('#applySticker');assert.equal(await alpha(200,170),255);
 await click('lasso');await p.click('[data-mode=erase]');
 const cdp=await p.context().newCDPSession(p);
 const touch=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d.map((v,i)=>({id:i,x:box.x+box.width*v,y:box.y+box.height*.5}))});
 await touch('touchStart',[.4]);await touch('touchStart',[.4,.6]);await touch('touchMove',[.3,.7]);await touch('touchEnd',[]);
 await p.waitForFunction(()=>parseInt(document.querySelector('#fitView').textContent)>160);
 await p.click('#fitView');await p.click('#applySticker');assert.equal(await alpha(160,170),255);
 await p.setViewportSize({width:320,height:568});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);await snap('compact');
 await fill('kcal','200');await fill('name','午餐');await click('saveMeal');assert.equal(await p.evaluate(()=>db.custom.length),0);
 await click('add');await p.evaluate(()=>{navigator.clipboard.read=async()=>{throw Error('Permission denied')}});
 await click('pasteNew');await p.waitForSelector('.pasteTarget');
 await p.evaluate(async()=>{
  const d=new DataTransfer(),c=canvas(300,500);c.getContext('2d').fillRect(10,10,250,480);
  d.items.add(new File([await new Promise(ok=>c.toBlob(ok))],'copied.png',{type:'image/png'}));
  document.querySelector('.pasteTarget').dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}));
 });
 await click('lasso');await p.waitForTimeout(320);const portrait=await p.locator('#lasso').boundingBox();
 assert.ok(Math.abs(portrait.width/portrait.height-.6)<.015);
 assert.ok(await p.evaluate(()=>document.querySelector('#applySticker').getBoundingClientRect().bottom<=innerHeight));
 await click('close');await click('leaveMeal');await click('add');await click('library');await click('customFood');
 await fill('name','豆浆');await fill('kcal','120');await click('saveMeal');await click('editCustom');await fill('name','取消编辑');await click('leaveMeal');
 assert.equal(await p.evaluate(()=>db.custom[0].name),'豆浆');
 assert.deepEqual(errors,[]);console.log('Food edit, delete, basket, paste, opt-in, backup, edge snap, erase, history, restore and compact layout OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
