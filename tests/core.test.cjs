const test=require('node:test'),a=require('node:assert/strict');
const {day,shift,span,totals,entries,clearDemo}=require('../web/core.js');
const d='2026-12-29', data={meals:[{date:d,time:'08:11',kcal:120,carb:13,demo:true},{date:d,time:'12:03',kcal:320,carb:5},{date:'2026-12-28',kcal:500}],water:[{date:d,ml:250,kcal:30}],weight:[{date:d,time:'21:01',kg:59},{date:d,time:'09:00',kg:60}],steps:[{date:d,count:6000,demo:true}]};
test('local calendar',()=>{a.equal(shift('2026-12-31',1),'2027-01-01');a.equal(shift('2024-03-31',-1,'月'),'2024-02-29');a.equal(span(d,'周')[0],'2026-12-28');a.equal(span(d,'周').at(-1),'2027-01-03');a.equal(span('2024-02-15','月').length,29);a.equal(span(d,'年').length,365)});
test('day totals and latest',()=>{let r=totals(data,d);a.equal(r.kcal,440);a.equal(r.ml,250);a.equal(r.kg,59);a.equal(r.count,6000);a.equal(r.carb,18);a.equal(entries(data,'meals',d)[0].kcal,320);a.equal(totals(data,'2026-12-27').kg,null)});
test('remove only fixtures',()=>{let r=clearDemo(structuredClone(data));a.equal(totals(r,d).kcal,320);a.equal(totals(r,d).count,0);a.equal(totals(r,d).ml,250)});

