const stats=parts=>`<div class="stats">${parts.map(([l,n,u])=>`<div><small>${l}</small><b>${n}</b><small>${u||''}</small></div>`).join('')}</div>`;
function dateControls(name,waterOnly=false){const s=span(date,period),labels={'日':`${date===day()?'今天 · ':''}${md(date)} 周${wd(date)}`,'周':`${md(s[0])} – ${md(s.at(-1))}`,'月':date.slice(0,4)+'年'+Number(date.slice(5,7))+'月','年':date.slice(0,4)+'年'};
 return `${name==='运动'?'<header class="bar"><h2>运动</h2></header>':bar(name)}<div class="seg">${(waterOnly?['日','周','月']:['日','周','月','年']).map(u=>button('period',waterOnly&&u==='日'?'打卡':u,u===period?'on':'',u)).join('')}</div><div class="dateRow">${ib('prev','ChevronLeft','上一周期')}${calendarPicker(labels[period]+ic('ChevronDown',14))}${ib('next','ChevronRight','下一周期')}</div>`}
function dataRange(u=period){return span(date,u).map(d=>({date:d,...totals(db,d)}))}
function plot(data,key,goal,color,heading){
 const line=key==='kg',year=period==='年',unit=line?'kg':key==='count'?'步':'ml';
 const recorded=new Set(db[line?'weight':key==='ml'?'water':'steps'].map(x=>x.date));
 let series=data.map(x=>recorded.has(x.date)?x[key]:null);
 if(year)series=Array.from({length:12},(_,i)=>{
  const days=data.filter(x=>+x.date.slice(5,7)===i+1&&recorded.has(x.date)&&x[key]!=null);
  return days.length?Math.round(sum(days,key)/days.length*10)/10:null;
 });
 const n=series.length,labels=series.map((_,i)=>year?(i+1)+'月':n===7?'周'+wd(data[i].date):i+1);
 const valid=series.filter(v=>v!=null),max=Math.max(...valid,goal,1),lo=line?Math.max(0,Math.min(...valid,goal)-.5):0,hi=max+(line ? .5 : max*.12);
 const stride=280/n,x=i=>38+(i+.5)*stride,y=v=>140-(v-lo)/(hi-lo)*116;
 const points=series.flatMap((v,i)=>v==null?[]:[{cx:x(i),cy:y(v),v,i}]);
 const grids=Array.from({length:5},(_,i)=>{let val=lo+(hi-lo)*i/4,h=y(val);return `<line x1="38" x2="320" y1="${h}" y2="${h}" stroke="#e6eade" stroke-dasharray="3 3"/><text x="32" y="${h+3}" text-anchor="end">${line?val.toFixed(1):Math.round(val)}</text>`}).join('');
 const curve=line?`<polyline points="${points.map(p=>`${p.cx},${p.cy}`).join(' ')}" fill="none" stroke-width="2" stroke="${color}"/>`:'';
 const width=Math.min(14,184/n);
 const marks=points.map(({cx,cy,v,i})=>{
  const when=year?`${labels[i]} · 日均`:md(data[i].date),label=`${when}　${line?Number(v).toFixed(1):fmt(v)} ${unit}`;
  const shape=line?`<circle cx="${cx}" cy="${cy}" r="3.2" stroke="${color}" fill="white" stroke-width="2"/>`:
   `<rect x="${cx-width/2}" y="${cy}" width="${width}" height="${Math.max(0,140-cy)}" rx="3" fill="${color}"/>`;
  return `<g class="plotMark">${shape}<rect class="plotHit" tabindex="0" role="button" aria-label="${label}" data-x="${cx}" data-y="${cy}" x="${cx-stride/2}" y="14" width="${stride}" height="150" fill="transparent"/></g>`;
 }).join('');
 const axis=labels.map((l,i)=>n>12&&i%5?'':`<text text-anchor="middle" x="${x(i)}" y="160">${l}</text>`).join('');
 return `<div class="card panel plot"><div class="row"><h3>${heading}</h3><small>目标 ${fmt(goal)} ${unit}</small></div><div class="plotArea"><svg viewBox="0 0 326 171" role="group" aria-label="${heading}">${grids}<line x1="38" x2="320" y1="${y(goal)}" y2="${y(goal)}" stroke="#edac58" stroke-dasharray="5 4"/>${curve}${axis}${marks}</svg><div class="plotTip" hidden role="tooltip"></div></div>${year?'<small>按月展示有记录日期的日均值</small>':''}</div>`
}
// A whole date column responds, even when the bar is short or the point is tiny.
function hidePlotTip(){
 $('.plotMark.active')?.classList.remove('active');
 const tip=$('.plotTip');if(tip)tip.hidden=true;
}
function showPlotTip(hit){
 hidePlotTip();
 const tip=hit.closest('.plotArea').querySelector('.plotTip');
 hit.parentNode.classList.add('active');tip.textContent=hit.getAttribute('aria-label');
 tip.style.left=`clamp(var(--half), ${hit.dataset.x/326*100}%, 100% - var(--half))`;
 tip.style.top=hit.dataset.y/171*100+'%';tip.hidden=false;
 tip.style.setProperty('--half',Math.ceil(tip.offsetWidth/2)+'px');
}
document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'&&e.target.matches('.plotHit'))showPlotTip(e.target)});
document.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&e.target.matches('.plotHit'))hidePlotTip()});
document.addEventListener('click',e=>e.target.matches('.plotHit')?showPlotTip(e.target):hidePlotTip());
document.addEventListener('focusin',e=>{if(e.target.matches('.plotHit'))showPlotTip(e.target)});
document.addEventListener('focusout',e=>{if(e.target.matches('.plotHit'))hidePlotTip()});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')hidePlotTip();
 if(e.target.matches('.plotHit')&&['Enter',' '].includes(e.key)){e.preventDefault();showPlotTip(e.target)}
});
const stepBurn=n=>Math.round(n*.04);
function sport(){const d=period==='日',arr=dataRange(),steps=sum(arr,'count'),goal=db.goals.count*arr.length,cal=stepBurn(steps),r=steps/goal;
 return dateControls('运动')+`<div class="stack"><section class="card panel"><div class="row"><h2>${d?date===day()?'今日':'当日':'累计'}消耗</h2>${ic('Flame',22)}</div><div class="burn">${ring(r,`<small>估算消耗</small><b>${fmt(cal)}</b><small>kcal</small>`,'#efa345',8)}<div><div class="flex">${ic('Footprints')}步行消耗</div><strong>${fmt(cal)} <small>kcal</small></strong><div class="progress"><i style="width:${Math.min(1,r)*100}%"></i></div><small>按每千步约 40 kcal 估算</small></div></div></section>
 <section class="card panel"><div class="row"><h2>步数</h2>${d?button('steps',ic('PencilLine',16)+' 记录步数','link'):''}</div>${stats([[d?'当日步数':'累计步数',fmt(steps),'步'],['目标步数',fmt(goal),'步'],['完成度',Math.round(r*100),'%']])}</section>
 ${plot(d?dataRange('周'):arr,'count',db.goals.count,'#91b45c',d?'本周步数':'步数趋势')}</div>`}
function records(k){const a=entries(db,k,date),w=k==='weight';return `<div class="card panel"><h3>${w?'体重记录':'饮水记录'}</h3>${a.map(m=>button('changeEntry',`<div class="flex">${w?ic('Scale'):ic(db.drinks[m.drink][1])}<div>${w?'体重':esc(db.drinks[m.drink][0])}<small>${m.time}${m.demo?' · 示例':''}</small></div></div><div class="flex">${w?m.kg+' kg':m.ml+' ml'} ${ic('PencilLine',17)}</div>`,'row item',m.id)).join('')||'<p class="hint">当日还没有记录</p>'}</div>`}
function weight(){const d=period==='日',arr=dataRange(),a=arr.map(x=>x.kg).filter(x=>x!=null),goal=db.goals.kg,kg=d?a[0]:a.length?sum(arr,'kg')/a.length:null;
 return dateControls('体重')+`<div class="stack"><div class="card panel">${stats([[d?'当日体重':'平均体重',kg?kg.toFixed(1):'—','kg'],['目标体重',goal.toFixed(1),'kg'],['相差',kg?Math.abs(kg-goal).toFixed(1):'—','kg']])}</div>${d?records('weight')+'<p class="notice">同一天有多次记录时，以最后一次的体重为准。</p>':plot(arr,'kg',goal,'#8daa5b','体重趋势 (kg)')+`<div class="card panel">${stats([['最高体重',a.length?Math.max(...a).toFixed(1):'—','kg'],['最低体重',a.length?Math.min(...a).toFixed(1):'—','kg']])}</div>`}</div>${primary('weigh','＋ 记录体重')}`}
function glass(){const water=entries(db,'water',date).reverse(),ml=sum(water,'ml'),goal=db.goals.ml;let y=240;
 const layers=water.map((m,i)=>{const h=240*m.ml/Math.max(ml,goal);y-=h;return `<path d="M0 ${y} q55 -9 110 0 t110 0 V245 H0Z" fill="${db.drinks[m.drink][2]}"/>`}).reverse().join('');return `<svg class="glass" viewBox="0 0 220 242"><defs><clipPath id="cup"><path d="M23 0H197Q220 0 218 28L198 213Q196 240 172 240H48Q24 240 22 213L2 28Q0 0 23 0"/></clipPath></defs><g clip-path="url(#cup)"><rect width="220" height="242" fill="#e9edeb"/>${layers}${[[61,207,6],[125,223,4],[157,188,6],[83,148,3],[98,172,5],[140,99,3],[44,124,4]].map(([x,v,r])=>`<circle cx="${x}" cy="${v}" r="${r}" fill="white" opacity=".38"/>`).join('')}<path d="M22 29L32 135" stroke="white" opacity=".45" stroke-width="8" stroke-linecap="round"/></g></svg>`}
function water(){let a=dataRange(),ml=sum(a,'ml'),goal=db.goals.ml;
 if(period!=='日')return dateControls('饮水',true)+`<div class="stack"><div class="card panel">${stats([['总饮水量',fmt(ml),'ml'],['日均饮水',fmt(Math.round(ml/a.length)),'ml'],['达标天数',a.filter(x=>x.ml>=goal).length,'天']])}</div>${plot(a,'ml',goal,'#82c2eb','饮水趋势')}</div>`;
 return dateControls('饮水',true)+`<div class="stack"><div class="center"><div class="bigcal">${fmt(ml)} <small>ml</small></div><small>${ml>=goal?'已达标':`还差 ${fmt(goal-ml)} ml`} · 目标 ${fmt(goal)} ml</small>${glass()}</div><div class="drinks">${db.drinks.map(([n,ico,color],i)=>button('drink',`<span style="color:${color}">${ic(ico,27)}</span>${esc(n)}`,i===drink?'selected':'',i)).join('')}${button('newDrink',ic('Plus',24)+'自定义','')}</div><div class="amounts">${[50,100,300,500].map(v=>button('addWater','＋ '+v+' ml','',v)).join('')}${button('fill','填满')}${button('waterAmount','自定义')}</div>${records('water')}<small class="center">饮水只记容量，热量请在饮食中单独记录。</small></div>`}
let changing;
function entryForm(k,id){let m=db[k].find(x=>x.id===id)||(k==='steps'&&entries(db,k,date)[0])||{date,time:nowTime()};changing={k,id:m.id};let w=k==='water',s=k==='steps';sheet((m.id?'修改':'记录')+({weight:'体重',water:'饮水',steps:'步数'})[k],`<form id="recordForm">${w?`<label class="field"><span>饮品</span>${select(db.drinks.map(x=>x[0]),db.drinks[m.drink??drink][0],'drink')}</label>`:''}${field('日期','date',m.date,'date','required '+(s?'readonly':''))}${s?'':field('时间','time',m.time,'time','required')}${num(w?'饮水量 (ml)':s?'步数 (步)':'体重 (kg)','amount',m.ml??m.count??m.kg,true)}<div class="split">${m.id?button('deleteEntry','删除','secondary red'):''}${primary('saveEntry')}</div></form>`)}
function saveEntry(){const f=$('#recordForm');if(!f.reportValidity())return;let {k,id}=changing,v=Object.fromEntries(new FormData(f)),n=+v.amount;if((k!=='steps'&&n<=0)||(k!=='weight'&&!Number.isInteger(n))||(k==='weight'&&(n>1000||n<.1)))return toast(k==='weight'?'请输入有效的体重':'请输入有效的整数');
 let m={id:id||uid(),date:v.date,time:v.time||nowTime()};if(k==='water'){m.ml=n;drink=m.drink=db.drinks.findIndex(a=>a[0]===v.drink)}else if(k==='weight')m.kg=Math.round(n*10)/10;else m.count=n;
 db[k]=db[k].filter(x=>x.id!==id);db[k].push(m);date=m.date;period='日';save('已记录')}
const drinksIcons=['GlassWater','Milk','Coffee','CupSoda','Wine','Martini','Citrus','Grape','Cherry','IceCreamBowl'],drinkColors=['#8ccff3','#ffd18e','#c69371','#9fc683','#e19b90','#90c9c1','#f4b751','#aa92d7','#e892a9','#eec1a5'];
function newDrink(){sheet('自定义饮品',`<form id="beverage">${field('饮品名称','name','','text','placeholder="例如：柠檬茶" required')}<p class="hint">选择图标</p><div class="icoGrid">${drinksIcons.map((s,i)=>`<label><input type="radio" name="ico" value="${i}" ${i===3?'checked':''}><span style="color:${drinkColors[i]}">${ic(s,28)}</span></label>`).join('')}</div>${primary('saveDrink','添加饮品')}</form>`)}
function addWater(ml){if(+ml<=0)return toast('已经达到饮水目标啦');db.water.push({id:uid(),date,time:nowTime(),ml:+ml,drink});save('已记录 '+ml+' ml '+db.drinks[drink][0])}
const healthActions={water:()=>go('water'),weight:()=>go('weight'),period:u=>{period=u;render()},prev:()=>{date=shift(date,-1,period);render()},next:()=>{date=shift(date,1,period);render()},steps:()=>entryForm('steps'),weigh:()=>entryForm('weight'),drink:i=>{drink=+i;$('.drinks .selected').classList.remove('selected');$('.drinks').children[drink].classList.add('selected')},newDrink,saveDrink:()=>{const f=$('#beverage');let v=new FormData(f),n=v.get('name').trim(),i=+v.get('ico');if(!n||n.length>10||db.drinks.some(x=>x[0]===n))return toast('请输入不重复的饮品名，最多 10 字');drink=db.drinks.push([n,drinksIcons[i],drinkColors[i]])-1;save('已添加 '+n);$('.drinks').scrollLeft=$('.drinks').scrollWidth},addWater,fill:()=>addWater(db.goals.ml-totals(db,date).ml),waterAmount:()=>entryForm('water'),changeEntry:id=>entryForm(page,id),saveEntry,deleteEntry:()=>ask('删除这条记录？','删除后将重新计算当日数据。','confirmDelete'),confirmDelete:()=>{const {k,id}=changing;db[k]=db[k].filter(x=>x.id!==id);save('已删除')}};
