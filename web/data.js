const art=Object.fromEntries('logo journal sun haffy bagel beef bun chicken coffee corn eggs greens noodles porridge potato rice sandwich soy'.split(' ').map(n=>[n,`assets/${n}.png`]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const nowTime=()=>`${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`;
const macros=[['carb','碳水', '#92b768','Wheat'],['protein','蛋白质','#efad52','Egg'],['fat','脂肪','#78afcf','Droplet']];
const basicDrinks=[['水','GlassWater','#8ccff3'],['豆浆','Milk','#ffd18e'],['咖啡','Coffee','#c69371']];
// Portions and nutrition are illustrative, editable per serving.
const foods=[
 ['主食','焖肉面','noodles','碗',580,72,26,21],['主食','米饭','rice','碗',232,52,5,1],['主食','冬笋酱肉包','bun','个',227,32,9,7],['主食','玉米','corn','根',137,26,5,2],['主食','小米粥','porridge','碗',110,21,3,1],['主食','全麦贝果','bagel','个',253,49,10,2],['主食','鸡蛋三明治','sandwich','份',326,36,14,14],['主食','馒头','CookingPot','个',223,47,7,1],['主食','鲜肉水饺','Soup','份',420,53,15,16],
 ['肉蛋类','水煮蛋','eggs','个',72,1,6,5],['肉蛋类','酱牛肉','beef','份',192,3,27,8],['肉蛋类','去皮鸡腿','chicken','只',196,0,31,8],['肉蛋类','清蒸鲈鱼','Fish','份',158,2,24,6],['肉蛋类','虾仁','FishSymbol','份',93,1,20,1],
 ['家常菜','清炒白菜','greens','份',96,8,3,6],['家常菜','红烧土豆鸡块','potato','份',345,24,25,16],['家常菜','番茄炒蛋','CookingPot','份',226,10,13,15],['家常菜','麻婆豆腐','Soup','份',260,9,16,18],['家常菜','宫保鸡丁','CookingPot','份',362,18,26,21],['家常菜','凉拌黄瓜','Salad','份',82,7,2,5],
 ['果蔬类','苹果','Apple','个',95,25,0.5,0.3],['果蔬类','香蕉','Banana','根',105,27,1,0.4],['果蔬类','橙子','Citrus','个',62,15,1,0.2],['果蔬类','葡萄','Grape','份',67,17,1,0.3],['果蔬类','胡萝卜','Carrot','根',30,7,1,0.2],
 ['饮品','黑咖啡','coffee','杯',3,0,0.4,0],['饮品','红枣豆浆','soy','杯',135,18,8,4],['饮品','鲜牛奶','Milk','杯',153,12,8,8],['饮品','无糖豆浆','Bean','杯',85,4,8,4],['饮品','拿铁','Coffee','杯',148,14,8,7],['零食','曲奇饼干','Cookie','块',85,10,1,4],['零食','杏仁','Nut','份',116,4,4,10],['零食','酸奶','CupSoda','杯',118,17,5,3]
].map(([cat,name,pic,unit,kcal,carb,protein,fat],i)=>({id:'f'+i,cat,name,pic,unit,kcal,carb,protein,fat}));
function seed(){
 const db={version:1,demo:true,nickname:'Haffy',avatar:'sun',goals:{kcal:1800,ml:2200,count:8000,kg:58,carb:225,protein:90,fat:60},classes:['早餐','午餐','晚餐','加餐'],custom:[],drinks:basicDrinks.slice(),meals:[],steps:[],water:[],weight:[]};
 const add=(k,date,time,x)=>db[k].push({id:uid(),demo:true,date,time,...x});
 for(let i=0;i<14;i++){
  const d=shift(day(),-i);if([9,12].includes(i))continue;
  add('steps',d,'19:30',{count:[5240,8260,6930,4690,8120,4870,9600][i%7]});
  add('weight',d,'07:22',{kg:[61.4,61.6,61.5,61.8,61.9,61.8,62.1][i%7]});
  for(let [t,n,ml] of [['08:05',1,300],['10:06',0,400],['12:30',2,220],['14:15',0,400]])add('water',d,t,{drink:n,ml:ml+i*10});
  const menu=i?[[2,4,9,5,6,3,4][i%7],[10,15,3,14,11,0,15][i%7],[25,2,9,0,5,6,3][i%7]]:[6,0,5];
  menu.forEach((j,n)=>{const {name,kcal,carb,protein,fat,pic}=foods[j];add('meals',d,['08:10','12:30','15:20'][n],{name,kcal,carb,protein,fat,pic,meal:db.classes[[0,1,3][n]],note:i?'':['全麦吐司、鸡蛋、生菜','焖肉、煎蛋、细面','原味全麦贝果 1 个'][n]})})
 }
 return db
}
let storage=null,db;
// A temporary synchronous journal covers the gap between a tap and IndexedDB commit.
// Never store a second persistent copy once the database write has finished.
const pendingKey='hafe-pending-v1';
function pending(){try{return JSON.parse(localStorage.getItem(pendingKey))}catch{return null}}

async function load(){try{
 const r=indexedDB.open('hafe-diary-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('app');
 storage=await new Promise((ok,fail)=>{r.onsuccess=()=>ok(r.result);r.onerror=fail});
 const q=storage.transaction('app').objectStore('app').get('diary');
 const saved=await new Promise((ok,fail)=>{q.onsuccess=()=>ok(q.result);q.onerror=fail});
 const journal=pending();
 if(journal?.data&&journal.stamp>=(saved?.stamp||0)){db=journal.data;persist();return db}
 return saved;
 }catch{storage=null;try{return JSON.parse(localStorage.getItem('hafe-v1'))}catch{return null}}}
function persist(){try{if(!storage){localStorage.setItem('hafe-v1',JSON.stringify(db));return}
 const stamp=db.stamp=Math.max(Date.now(),(Number(db.stamp)||0)+1);
 try{localStorage.removeItem(pendingKey);localStorage.setItem(pendingKey,JSON.stringify({stamp,data:db}))}catch{}
 const t=storage.transaction('app','readwrite');
 t.oncomplete=()=>{if(pending()?.stamp===stamp)localStorage.removeItem(pendingKey)};
 t.onabort=()=>toast('本地存储写入失败，请先导出备份');
 t.objectStore('app').put(db,'diary');
 }catch{toast('未能保存到本地，请导出备份')}}
