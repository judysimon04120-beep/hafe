let draft={},libCat='主食',libQuery='',basket={},picMode='',picOptions,mealOrigin='home',inLibrary=false,avatarDraft;
const mealClass=()=>{const hour=new Date().getHours();return db.classes[hour<11?0:hour<15?1:hour<20?2:3]||db.classes[0]};
const pick=(act,icon,label,sub='',v='',on=false)=>button(act,`${ic(icon,23)}<div><b>${esc(label)}</b>${sub?`<small>${esc(sub)}</small>`:''}</div>${on?ic('Check'):arr}`,'pick'+(on?' on':''),v);
function addMenu(){mealOrigin=page;sheet('添加饮食',pick('shoot','Camera','拍照记录','本机制作贴纸，热量手填')+pick('album','Image','相册上传','从照片制作贴纸')+pick('library','BookOpen','食物库')+pick('manual','PenLine','手动记录'))}
function startMeal(){draft={date,time:nowTime(),meal:activeType==='全部'?mealClass():activeType};picOptions=null;inLibrary=false}
function openPic(mode,camera=false){picMode=mode;const input=$(camera?'#camera':'#gallery');input.value='';input.click()}
async function readPic(f){if(!f)return;toast('正在处理图片…');try{const result=await processPhoto(f,picMode==='avatar');if(picMode==='avatar'){avatarDraft=result;$('#avatarView').src=result;toast('头像已更新，记得保存');return}
 if(picMode==='new'){startMeal();draft.photo=true;closeSheet();page='editor'}
 else readDraft();picOptions=result;draft.pic=result.pic;render(true);toast(result.cut?'已生成白边贴纸':'已保留整图，可手动圈选食物')
 }catch(e){console.error(e);toast('无法读取这张图片，请试试 JPG 或 PNG')}}
const allFoods=()=>[...foods,...db.custom];
// Keep the source in memory until the user leaves the form. Never recut a
// previous sticker: a new outline must start from the original photo.
function lasso(){
 clearTimeout(timer);$('#toast').classList.remove('show');readDraft();
 const photo=picOptions.original,w=photo.width,h=photo.height;
 sheet('手动圈选',`<p class="hint">沿着食物外围画一圈，松开后自动闭合。圈内的部分会做成一张白边贴纸。</p>
 <canvas id="lasso" style="--ratio:${w/h}" width="${w}" height="${h}" aria-label="在照片上圈出食物"></canvas>
 <div class="split"><button type="button" class="secondary" id="retryLasso">重画</button><button type="button" class="primary" disabled id="useLasso">使用贴纸</button></div>`);
 const board=$('#lasso'),g=board.getContext('2d'),use=$('#useLasso');
 let pointer=null,points=[],path=null;
 function reset(){
  g.clearRect(0,0,w,h);g.drawImage(photo,0,0);points=[];path=null;pointer=null;use.disabled=true;
 }
 reset();$('#retryLasso').onclick=reset;
 function draw(e,finished){
  const box=board.getBoundingClientRect(),scale=w/box.width;
  const x=Math.max(0,Math.min(w,(e.clientX-box.left)*scale)),y=Math.max(0,Math.min(h,(e.clientY-box.top)*h/box.height));
  const last=points.at(-1);if(!last||Math.hypot(last.x-x,last.y-y)>=2*scale)points.push({x,y});
  path=new Path2D();path.moveTo(points[0].x,points[0].y);
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];path.quadraticCurveTo(a.x,a.y,(a.x+b.x)/2,(a.y+b.y)/2);
  }
  path.lineTo(x,y);
  g.clearRect(0,0,w,h);g.drawImage(photo,0,0);
  if(finished){
   path.closePath();
   const area=Math.abs(points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+p.x*q.y-p.y*q.x},0))/2;
   if(area<.003*w*h||points.length<4){reset();toast('请沿食物外围画一圈');return}
   g.fillStyle='#18241388';g.fillRect(0,0,w,h);g.save();g.clip(path);g.clearRect(0,0,w,h);g.drawImage(photo,0,0);g.restore();use.disabled=false;
  }
  g.lineJoin='round';g.lineCap='round';g.strokeStyle='#577033';g.lineWidth=4.5*scale;g.stroke(path);
  g.strokeStyle='white';g.lineWidth=2.5*scale;g.stroke(path);
 }
 board.onpointerdown=e=>{if(pointer!==null||e.button!==0)return;reset();pointer=e.pointerId;board.setPointerCapture(pointer);draw(e,false)};
 board.onpointermove=e=>{if(pointer===e.pointerId)draw(e,false)};
 board.onpointerup=e=>{if(pointer===e.pointerId){pointer=null;draw(e,true)}};
 board.onpointercancel=e=>{if(pointer===e.pointerId)reset()};
 use.onclick=()=>{
  if(!path||use.disabled)return;
  const masked=canvas(w,h),ctx=masked.getContext('2d');ctx.clip(path);ctx.drawImage(photo,0,0);
  const cropped=cropAlpha(masked);if(!cropped)return toast('圈内没有图像，请重画');
  draft.pic=picOptions.selection=outline(cropped);render();toast('已生成手绘贴纸');
 };
}
function pictureTools(m){
 const options=picOptions;let tools=button('attach','更换图片','chip');
 if(options){
  tools+=button('lasso','手动圈选','chip');
  if(m.pic!==options.full||options.cut||options.selection)tools+=button('togglePic',m.pic!==options.full?'保留背景':options.selection?'恢复圈选':'自动抠图','chip');
 }
 return `<div class="tools">${tools}${ib('unpic','X','去掉配图','','circle',16)}</div>`;
}
function mealForm(){const m=draft;return `${bar(m.custom?'自定义食物':m.id?'编辑饮食':m.photo?'照片记录':inLibrary?'确认饮食':'手动记录','leaveMeal')}
 <form id="mealform" class="stack"><div class="photoArea ${m.pic?'stars':''}">${m.pic?`${sticker(m.pic)}${pictureTools(m)}`:button('attach',ic('ImagePlus',30)+'<span>上传图片</span>','upload')}</div>
 ${m.photo?`<div class="notice">${ic('Info',16)} 照片仅在本机处理，请手动填写名称和热量。</div>`:''}
 <div class="card block">${field('食物名称','name',m.name,'text','required placeholder="必填"')}${num('总热量 (kcal)','kcal',m.kcal,true)}${m.custom?field('每份单位','unit',m.unit||'份','text','required'):`<label class="field"><span>餐次</span>${select([...new Set([...db.classes,m.meal])],m.meal,'meal')}</label>${field('记录日期','date',m.date,'date','required')}${field('记录时间','time',m.time,'time','required')}<label class="field"><span>备注</span><textarea name="note" rows="2" maxlength="300" placeholder="菜色、分量等">${esc(m.note)}</textarea></label>`}</div>
 <div class="card block">${macros.map(([k,l])=>num(l+' (g)',k,m[k])).join('')}</div><div class="bottomAction">${primary('saveMeal',m.custom?'保存到食物库':m.id?'保存修改':'记录')}</div></form>`}
function readDraft(){let form=$('#mealform');Object.assign(draft,Object.fromEntries(new FormData(form)))}
function saveMeal(){let form=$('#mealform');if(!form.reportValidity())return;readDraft();let m={...draft};m.name=m.name.trim();if(!m.name)return toast('请输入食物名称');for(let k of ['kcal','carb','protein','fat'])if(m[k]!=='')m[k]=+m[k];m.id=m.id||uid();delete m.demo;delete m.photo;
 if(m.custom){if(!m.unit.trim())return toast('请输入单位');db.custom.push({...m,cat:'自定义',pic:m.pic||'ChefHat'});libCat='自定义';libQuery='';persist();go(mealOrigin==='profile'?'profile':'library');toast('已加入食物库');return}
 m.pic=m.pic||allFoods().find(f=>m.name.includes(f.name))?.pic||'Utensils';db.meals=db.meals.filter(x=>x.id!==m.id);db.meals.push(m);date=m.date;persist();go(['calendar','detail'].includes(mealOrigin)?'detail':'home');toast('已记录 '+m.name)}
function inspect(id){let m=db.meals.find(x=>x.id===id);sheet('饮食详情',`<div class="center"><div class="stars">${sticker(m.pic)}</div><div class="bigcal">${m.kcal} <small>kcal</small></div><h2>${esc(m.name)}</h2>${stats(macros.map(([k,l])=>[l,m[k]===''||m[k]==null?'—':m[k],'g']))}<p class="hint">${md(m.date||date)} ${esc(m.time)} · ${esc(m.meal)}${m.demo?' · 示例':''}<br>${esc(m.note)}</p></div><div class="split">${button('deleteMeal','删除','secondary red',id)}${button('editMeal','编辑记录','primary',id)}</div>`)}
function libRows(){let rows=allFoods().filter(f=>libQuery?f.name.includes(libQuery):f.cat===libCat);return rows.map(f=>`<div class="foodRow">${image(f.pic)}<div class="grow"><b>${esc(f.name)}</b><small>1 ${esc(f.unit)} · ${f.kcal} kcal</small></div>${basket[f.id]?ib('less','Minus','减一份',f.id,'countBtn',15)+`<b>${basket[f.id]}</b>`:''}${ib('more','Plus','添加'+f.name,f.id,'countBtn',16)}</div>`).join('')||`<div class="empty">没有找到食物${button('customFood','自定义食物','secondary')}</div>`}
const selection=()=>allFoods().filter(f=>basket[f.id]);
const libTotal=k=>Math.round(selection().reduce((v,f)=>v+Number(f[k]||0)*basket[f.id],0)*10)/10;
function libBar(){return button('basket',`已选 ${Object.values(basket).reduce((a,b)=>a+b,0)} 份 ${ic('ChevronUp',15)}<small>${libTotal('kcal')} kcal</small>`,'basket')+button('choose','下一步','primary')}
function library(){return `${bar(select(db.classes,draft.meal,'libMeal'),'leaveLib',button('customFood','＋ 自定义','link'))}<label class="search">${ic('Search')}<input type="search" placeholder="搜索食物名称" value="${esc(libQuery)}" id="search"></label><p class="hint">每份热量为示例值，可在下一步修改。</p><div class="lib"><aside>${[...new Set([...foods.map(f=>f.cat),'自定义'])].map(c=>button('category',c,!libQuery&&libCat===c?'on':'',c)).join('')}</aside><div id="foodRows">${libRows()}</div></div><div class="libBar">${libBar()}</div>`}
function showBasket(){sheet('已选食物',selection().map(f=>`<div class="foodRow"><div class="grow">${esc(f.name)}</div>${ib('less','Minus','减一份',f.id,'countBtn',16)}${basket[f.id]}${ib('more','Plus','加一份',f.id,'countBtn',16)}</div>`).join('')+primary('choose','确认 · '+libTotal('kcal')+' kcal'))}
function updateLib(){ $('#foodRows').innerHTML=libRows();$('.libBar').innerHTML=libBar();if($('.sheet'))selection().length?showBasket():closeSheet()}
const mealActions={add:addMenu,manual:()=>{startMeal();go('editor')},shoot:()=>openPic('new',true),album:()=>openPic('new'),attach:()=>openPic('attach'),lasso,togglePic:()=>{readDraft();draft.pic=draft.pic===picOptions.full?(picOptions.selection||picOptions.pic):picOptions.full;render()},unpic:()=>{readDraft();draft.pic='';picOptions=null;render()},saveMeal,inspect,editMeal:id=>{mealOrigin=page;startMeal();draft={...db.meals.find(x=>x.id===id)};go('editor')},deleteMeal:id=>ask('删除饮食记录？','这条记录和对应贴纸会一起移除。','removeMeal',id),removeMeal:id=>{db.meals=db.meals.filter(x=>x.id!==id);save('已删除')},leaveMeal:()=>go((inLibrary||draft.custom)&&mealOrigin!=='profile'?'library':mealOrigin),leaveLib:()=>go(mealOrigin),
 filter:()=>sheet('餐次筛选',[...new Set(['全部',...db.classes,...entries(db,'meals',date).map(x=>x.meal)])].map(v=>pick('mealFilter','Utensils',v,'',v,v===activeType)).join('')),mealFilter:v=>{activeType=v;render()},
 library:()=>{startMeal();libCat='主食';libQuery='';basket={};go('library')},category:v=>{libCat=v;libQuery='';render()},customFood:()=>{draft={custom:true,meal:draft.meal};picOptions=null;go('editor')},more:id=>{basket[id]=Math.min(99,(basket[id]||0)+1);updateLib()},less:id=>{basket[id]--;updateLib()},basket:()=>selection().length?showBasket():toast('先选择食物'),
 choose:()=>{let a=selection();if(!a.length)return toast('请先选择食物');const meal=draft.meal;startMeal();inLibrary=true;draft.meal=meal;draft.name=a.length===1?a[0].name:a[0].name.slice(0,48)+'等'+a.length+'样';draft.pic=a[0].pic;draft.note=a.map(f=>`${f.name} ${basket[f.id]}${f.unit}`).join('、').slice(0,300);for(let k of ['kcal','carb','protein','fat'])draft[k]=libTotal(k);go('editor')}
};
