const pad=n=>String(n).padStart(2,'0');
function day(t=new Date()){return `${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}`}
const local=d=>new Date(d+'T12:00:00');
function shift(d,n,unit='日'){
 let t=local(d),v=t.getDate();
 if(unit==='月'||unit==='年'){
  t.setDate(1);t.setMonth(t.getMonth()+n*(unit==='年'?12:1));
  t.setDate(Math.min(v,new Date(t.getFullYear(),t.getMonth()+1,0).getDate()));
 }else t.setDate(v+n*(unit==='周'?7:1));return day(t)
}
function span(d,u){let t=local(d),m=t.getMonth(),y=t.getFullYear(),start=d,n=1;
 if(u==='周'){start=shift(d,-((t.getDay()+6)%7));n=7}
 if(u==='月'){start=d.slice(0,7)+'-01';n=new Date(y,m+1,0).getDate()}
 if(u==='年'){start=y+'-01-01';n=new Date(y,1,29).getMonth()===1?366:365}
 return Array.from({length:n},(_,i)=>shift(start,i))}
const collections=['meals','water','weight','steps'];
function entries(db,k,d){return db[k].filter(x=>x.date===d).reverse().sort((a,b)=>b.time?.localeCompare(a.time)||0)}
const sum=(a,key)=>Math.round(a.reduce((r,x)=>r+Number(x[key]||0),0)*10)/10;
function totals(db,d){const meals=entries(db,'meals',d);return {meals,kcal:sum(meals,'kcal'),carb:sum(meals,'carb'),protein:sum(meals,'protein'),fat:sum(meals,'fat'),ml:sum(entries(db,'water',d),'ml'),kg:entries(db,'weight',d)[0]?.kg??null,count:entries(db,'steps',d)[0]?.count??0}}
function clearDemo(db){for(let k of collections)db[k]=db[k].filter(x=>!x.demo);db.demo=false;return db}
if(typeof module!=='undefined')module.exports={day,shift,span,totals,entries,clearDemo};
