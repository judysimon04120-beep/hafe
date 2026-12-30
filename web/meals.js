let draft={},libCat='主食',libQuery='',basket={},picMode='',picOptions,mealOrigin='home',inLibrary=false,avatarDraft;
const mealClass=()=>{const hour=new Date().getHours();return db.classes[hour<11?0:hour<15?1:hour<20?2:3]||db.classes[0]};
const pick=(act,icon,label,sub='',v='',on=false)=>button(act,`${ic(icon,23)}<div><b>${esc(label)}</b>${sub?`<small>${esc(sub)}</small>`:''}</div>${on?ic('Check'):arr}`,'pick'+(on?' on':''),v);
function addMenu(){mealOrigin=page;sheet('添加饮食',pick('shoot','Camera','拍照记录','本机制作贴纸，热量手填')+pick('album','Image','相册上传','从照片制作贴纸')+pick('library','BookOpen','食物库')+pick('manual','PenLine','手动记录')+button('pasteNew',ic('Image',17)+' 粘贴抠好的图片','link pasteLink'))}
let alsoSave=false,customScroll=0;
function startMeal(){alsoSave=false;draft={date,time:nowTime(),meal:activeType==='全部'?mealClass():activeType};picOptions=null;inLibrary=false}
function openPic(mode,camera=false){picMode=mode;const input=$(camera?'#camera':'#gallery');input.value='';input.click()}
async function readPic(file,mode=picMode){
 if(!file)return;
 const target=draft,origin=page,launcher=$('.sheet');
 toast('正在处理图片…');
 try{
  const result=await processPhoto(file,mode==='avatar');
  if(target!==draft||origin!==page||launcher!==$('.sheet'))return;
  if(mode==='avatar'){if(!$('#avatarView'))return;avatarDraft=result;$('#avatarView').src=result;toast('头像已更新，记得保存');return}
  if(mode==='new'){startMeal();draft.photo=true;closeSheet();page='editor'}
  else readDraft();
  picOptions=result;draft.pic=result.pic;render(true);
  toast(result.cut?'已生成贴纸，可调整白边':'已保留整图，可点「调整贴纸」');
 }catch(e){console.error(e);toast('无法读取这张图片，请试试 JPG 或 PNG')}
}
async function pastePhoto(mode){
 const target=draft,origin=page,launcher=$('.sheet');
 try{
  const items=await navigator.clipboard.read();
  for(const item of items){
   const type=['image/png','image/webp','image/jpeg'].find(t=>item.types.includes(t));
   if(type){const blob=await item.getType(type);if(target===draft&&origin===page&&launcher===$('.sheet'))await readPic(blob,mode);return}
  }
 }catch{/* Unsupported or denied: let the user paste through the OS menu. */}
 if(target!==draft||origin!==page||launcher!==$('.sheet'))return;
 sheet('粘贴图片',`<p class="hint">在 iPhone「照片」里长按食物主体，选「拷贝」。回到这里，长按下方区域选择「粘贴」，也可以直接上传图片。</p>
 <div class="pasteTarget" role="textbox" aria-label="粘贴图片" contenteditable="true" inputmode="none" data-paste="${mode}">在这里粘贴图片</div>${button('pasteUpload','从相册上传','secondary',mode)}`);
 $('.pasteTarget').onbeforeinput=e=>e.preventDefault();
}
document.addEventListener('paste',e=>{
 const field=e.target.closest?.('[data-paste]');
 if(!field&&(page!=='editor'||$('.sheet')))return;
 const file=Array.from(e.clipboardData?.files||[]).find(f=>f.type.startsWith('image/'))||
  Array.from(e.clipboardData?.items||[]).find(i=>i.type.startsWith('image/'))?.getAsFile();
 if(!file&&!field)return;
 e.preventDefault();
 if(!file)return toast('没有读到图片，请复制图片主体或从相册上传');
 readPic(file,field?.dataset.paste||'attach');
});
const allFoods=()=>[...foods,...db.custom];
async function lasso(){
 readDraft();const target=draft;
 if(!picOptions){
  // Old diary entries only have their saved cutout. Never recreate hidden pixels.
  try{
   const img=new Image();img.src=src(target.pic);await img.decode();if(draft!==target||page!=='editor')return;
   const scale=Math.min(1,960/Math.max(img.width,img.height));
   const original=canvas(Math.max(1,Math.round(img.width*scale)),Math.max(1,Math.round(img.height*scale)));
   original.getContext('2d').drawImage(img,0,0,original.width,original.height);
   picOptions={original,full:target.pic,pic:target.pic,border:false,saved:true};
  }catch{return toast('请重新上传原图')}
 }
 stickerStudio(picOptions);
}
function pictureTools(m){
 let tools=button('attach','换图','chip')+button('pastePic','粘贴','chip');
 if(src(m.pic))tools+=button('lasso','调整贴纸','chip accent');
 if(picOptions&&!picOptions.transparent&&!picOptions.saved&&(picOptions.cut||picOptions.selection))tools+=button('togglePic',m.pic!==picOptions.full?'保留背景':'恢复贴纸','chip');
 return `<div class="tools">${tools}${ib('unpic','X','去掉配图','','circle',16)}</div>`;
}
function saveActions(m){
 const reuse=!m.custom&&!m.id&&!inLibrary;
 return `<div class="bottomAction ${reuse?'paired':''}">${reuse?`<button type="button" class="reuse" data-act="alsoSave" aria-pressed="${alsoSave}">${ic(alsoSave?'Check':'Plus',15)}存食物库</button>`:''}${primary('saveMeal',m.id?'保存修改':m.custom?'保存到食物库':'保存记录')}</div>`;
}
function toggleReuse(){
 alsoSave=!alsoSave;
 const toggle=$('.reuse');toggle.setAttribute('aria-pressed',String(alsoSave));
 toggle.innerHTML=ic(alsoSave?'Check':'Plus',15)+'存食物库';
 toast(alsoSave?'保存记录时，也将按 1 份存入自定义食物库':'只保存本次饮食记录');
}
function mealForm(){const m=draft;return `${bar(m.custom?(m.id?'编辑食物':'自定义食物'):m.id?'编辑饮食':m.photo?'照片记录':inLibrary?'确认饮食':'手动记录','leaveMeal',m.custom&&m.id?ib('deleteCustom','Trash2','删除自定义食物',m.id,'circle red'):'')}
 <form id="mealform" class="stack"><div class="photoArea ${m.pic?'stars':''}">${m.pic?`${sticker(m.pic)}${pictureTools(m)}`:button('attach',ic('ImagePlus',28)+'<span>上传图片</span>','upload')+button('pastePic',ic('Image',28)+'<span>粘贴图片</span>','upload')}</div>
 ${m.photo?`<div class="notice">${ic('Info',16)} 照片仅在本机处理，请手动填写名称和热量。</div>`:''}
 <div class="card block">${field('食物名称','name',m.name,'text','required placeholder="必填"')}${num(m.custom?'每份热量 (kcal)':'总热量 (kcal)','kcal',m.kcal,true)}${m.custom?field('每份单位','unit',m.unit||'份','text','required'):`<label class="field"><span>餐次</span>${select([...new Set([...db.classes,m.meal])],m.meal,'meal')}</label>${field('记录日期','date',m.date,'date','required')}${field('记录时间','time',m.time,'time','required')}<label class="field"><span>备注</span><textarea name="note" rows="2" maxlength="300" placeholder="菜色、分量等">${esc(m.note)}</textarea></label>`}</div>
 <div class="card block">${macros.map(([k,l])=>num(l+' (g)',k,m[k])).join('')}</div>${saveActions(m)}</form>`}
function readDraft(){let form=$('#mealform');Object.assign(draft,Object.fromEntries(new FormData(form)))}
function customEntry(m,id,unit){
 const {name,kcal,carb,protein,fat,pic}=m;
 return {id,name,kcal,carb,protein,fat,pic:pic||'ChefHat',unit,cat:'自定义'};
}
function editCustom(id){
 const existing=id?db.custom.find(f=>f.id===id):null;
 customScroll=window.scrollY;
 if(page==='profile'){mealOrigin='profile';startMeal();basket={}}
 draft={...existing,custom:true,meal:draft.meal};go('editor');
}
function backToFoods(message){
 const profile=mealOrigin==='profile';
 draft={meal:draft.meal};go(profile?'profile':'library');
 if(profile)customs();
 window.scrollTo(0,customScroll);
 if(message)toast(message);
}
function removeCustom(id){
 db.custom=db.custom.filter(f=>f.id!==id);delete basket[id];persist();backToFoods('已从食物库移除');
}
function saveMeal(){
 const form=$('#mealform');if(!form.reportValidity())return;readDraft();
 const m={...draft,name:draft.name.trim()};if(!m.name)return toast('请输入食物名称');
 for(const k of ['kcal','carb','protein','fat'])if(m[k]!=='')m[k]=+m[k];
 if(m.custom){
  if(!m.unit.trim())return toast('请输入单位');
  const item=customEntry(m,m.id||uid(),m.unit.trim());
  if(m.id)db.custom=db.custom.map(f=>f.id===m.id?item:f);
  else{db.custom.push(item);libCat='自定义';libQuery='';customScroll=0}
  persist();backToFoods(m.id?'已保存修改':'已加入食物库');return;
 }
 const reuse=alsoSave&&!m.id&&!inLibrary;
 m.id=m.id||uid();delete m.demo;delete m.photo;
 m.pic=m.pic||allFoods().find(f=>m.name.includes(f.name))?.pic||'Utensils';
 if(reuse)db.custom.push(customEntry(m,uid(),'份'));
 db.meals=db.meals.filter(x=>x.id!==m.id);db.meals.push(m);date=m.date;persist();
 go(['calendar','detail'].includes(mealOrigin)?'detail':'home');toast(reuse?'已记录并存入自定义食物库':'已记录 '+m.name);
}
function inspect(id){let m=db.meals.find(x=>x.id===id);sheet('饮食详情',`<div class="center"><div class="stars">${sticker(m.pic)}</div><div class="bigcal">${m.kcal} <small>kcal</small></div><h2>${esc(m.name)}</h2>${stats(macros.map(([k,l])=>[l,m[k]===''||m[k]==null?'—':m[k],'g']))}<p class="hint">${md(m.date||date)} ${esc(m.time)} · ${esc(m.meal)}${m.demo?' · 示例':''}<br>${esc(m.note)}</p></div><div class="split">${button('deleteMeal','删除','secondary red',id)}${button('editMeal','编辑记录','primary',id)}</div>`)}
function foodInfo(f){
 const content=`${image(f.pic)}<span class="grow"><b>${esc(f.name)}</b><small>1 ${esc(f.unit)} · ${f.kcal} kcal</small></span>`;
 return f.cat==='自定义'?button('editCustom',content+ic('PencilLine',14),'foodEdit',f.id,'编辑 '+f.name):content;
}
function libRows(){let rows=allFoods().filter(f=>libQuery?f.name.includes(libQuery):f.cat===libCat);return rows.map(f=>`<div class="foodRow">${foodInfo(f)}${basket[f.id]?ib('less','Minus','减一份',f.id,'countBtn',15)+`<b>${basket[f.id]}</b>`:''}${ib('more','Plus','添加'+f.name,f.id,'countBtn',16)}</div>`).join('')||`<div class="empty">没有找到食物${button('customFood','自定义食物','secondary')}</div>`}
const selection=()=>allFoods().filter(f=>basket[f.id]);
const libTotal=k=>Math.round(selection().reduce((v,f)=>v+Number(f[k]||0)*basket[f.id],0)*10)/10;
function libBar(){return button('basket',`已选 ${Object.values(basket).reduce((a,b)=>a+b,0)} 份 ${ic('ChevronUp',15)}<small>${libTotal('kcal')} kcal</small>`,'basket')+button('choose','下一步','primary')}
function library(){return `${bar(select(db.classes,draft.meal,'libMeal'),'leaveLib',button('customFood','＋ 自定义','link'))}<label class="search">${ic('Search')}<input type="search" placeholder="搜索食物名称" value="${esc(libQuery)}" id="search"></label><p class="hint">点自定义食物可编辑，点「＋」加入本餐。</p><div class="lib"><aside>${[...new Set([...foods.map(f=>f.cat),'自定义'])].map(c=>button('category',c,!libQuery&&libCat===c?'on':'',c)).join('')}</aside><div id="foodRows">${libRows()}</div></div><div class="libBar">${libBar()}</div>`}
function showBasket(){sheet('已选食物',selection().map(f=>`<div class="foodRow"><div class="grow">${esc(f.name)}</div>${ib('less','Minus','减一份',f.id,'countBtn',16)}${basket[f.id]}${ib('more','Plus','加一份',f.id,'countBtn',16)}</div>`).join('')+primary('choose','确认 · '+libTotal('kcal')+' kcal'))}
function updateLib(){ $('#foodRows').innerHTML=libRows();$('.libBar').innerHTML=libBar();if($('.sheet'))selection().length?showBasket():closeSheet()}
const mealActions={add:addMenu,alsoSave:toggleReuse,pasteNew:()=>pastePhoto('new'),pastePic:()=>pastePhoto('attach'),pasteUpload:mode=>{closeSheet();openPic(mode)},
 editCustom,customFood:()=>editCustom(),newCustom:()=>editCustom(),deleteCustom:id=>ask('删除自定义食物？','仅从食物库和当前待选清单中移除，不影响已保存的饮食记录。','removeCustom',id),removeCustom,
 manual:()=>{startMeal();go('editor')},shoot:()=>openPic('new',true),album:()=>openPic('new'),attach:()=>openPic('attach'),lasso,togglePic:()=>{readDraft();draft.pic=draft.pic===picOptions.full?(picOptions.selection||picOptions.pic):picOptions.full;render()},unpic:()=>{readDraft();draft.pic='';picOptions=null;render()},saveMeal,inspect,editMeal:id=>{mealOrigin=page;startMeal();draft={...db.meals.find(x=>x.id===id)};go('editor')},deleteMeal:id=>ask('删除饮食记录？','这条记录和对应贴纸会一起移除。','removeMeal',id),removeMeal:id=>{db.meals=db.meals.filter(x=>x.id!==id);save('已删除')},leaveMeal:()=>draft.custom?backToFoods():go(inLibrary?'library':mealOrigin),leaveLib:()=>go(mealOrigin),
 filter:()=>sheet('餐次筛选',[...new Set(['全部',...db.classes,...entries(db,'meals',date).map(x=>x.meal)])].map(v=>pick('mealFilter','Utensils',v,'',v,v===activeType)).join('')),mealFilter:v=>{activeType=v;render()},
 library:()=>{startMeal();libCat='主食';libQuery='';basket={};go('library')},category:v=>{libCat=v;libQuery='';render()},more:id=>{basket[id]=Math.min(99,(basket[id]||0)+1);updateLib()},less:id=>{basket[id]--;updateLib()},basket:()=>selection().length?showBasket():toast('先选择食物'),
 choose:()=>{let a=selection();if(!a.length)return toast('请先选择食物');const meal=draft.meal;startMeal();inLibrary=true;draft.meal=meal;draft.name=a.length===1?a[0].name:a[0].name.slice(0,48)+'等'+a.length+'样';draft.pic=a[0].pic;draft.note=a.map(f=>`${f.name} ${basket[f.id]}${f.unit}`).join('、').slice(0,300);for(let k of ['kcal','carb','protein','fat'])draft[k]=libTotal(k);go('editor')}
};
