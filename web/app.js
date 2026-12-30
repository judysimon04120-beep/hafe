const views={home,editor:mealForm,library,sport,water,weight,calendar,profile,detail};
const actions={...mealActions,...healthActions,...journalActions,home:()=>go('home'),sport:()=>go('sport'),profile:()=>go('profile'),calendar:()=>go('calendar'),day:v=>{date=v;activeType='全部';render()},close:closeSheet,back:()=>go('home')};
document.addEventListener('click',e=>{if(e.target.matches('[data-date]')&&e.target.showPicker){try{e.target.showPicker()}catch{}return}let b=e.target.closest('[data-act]');if(!b)return;e.preventDefault();actions[b.dataset.act](b.dataset.v)});
document.addEventListener('input',e=>{if(e.target.id==='search'){libQuery=e.target.value.trim();updateLib()}});
document.addEventListener('change',e=>{let f=e.target;if(f.hasAttribute('data-date')&&f.value){date=f.value;activeType='全部';render()}
 if(f.name==='libMeal')draft.meal=f.value;if(['camera','gallery'].includes(f.id))readPic(f.files[0]);if(f.id==='importer'&&f.files[0])restore(f.files[0])});
document.addEventListener('submit',e=>{e.preventDefault();e.target.querySelector('.primary')?.click()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('.sheet'))closeSheet()});
let lastToday=day();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&lastToday!==day()){if(date===lastToday&&['home','sport','calendar','water','weight'].includes(page)&&!$('.sheet')){date=day();render()}lastToday=day()}});
(async()=>{let saved=await load();db=saved||seed();if(!saved)persist();render()})();
