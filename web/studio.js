// A lasso is an upper bound, not the final edge. Flood in from the line,
// stopping at local colour edges or a large drift from the seed. Never
// choose a single largest object: keep separated dishes on the same plate.
function snapInside(ctx,w,h){
 const image=ctx.getImageData(0,0,w,h),p=image.data,n=w*h;
 const seen=new Uint8Array(n),q=new Int32Array(n),seed=new Int32Array(n);
 let end=0,total=0;
 for(let i=0;i<n;i++){
  if(!p[i*4+3])continue;
  total++;
  if(i<w||i>=n-w||i%w===0||i%w===w-1||!p[4*i-1]||!p[4*i+7]||!p[4*(i-w)+3]||!p[4*(i+w)+3]){
   q[end++]=i;seen[i]=1;seed[i]=i;
  }
 }
 const delta=(i,j)=>Math.max(Math.abs(p[4*i]-p[4*j]),Math.abs(p[4*i+1]-p[4*j+1]),Math.abs(p[4*i+2]-p[4*j+2]));
 function visit(i,j){
  if(seen[j]||!p[j*4+3]||delta(i,j)>22||delta(seed[i],j)>60)return;
  q[end++]=j;seen[j]=1;seed[j]=seed[i];
 }
 for(let k=0;k<end;k++){
  const i=q[k];if(i%w)visit(i,i-1);if(i%w<w-1)visit(i,i+1);
  if(i>=w)visit(i,i-w);if(i<n-w)visit(i,i+w);
 }
 // Unclear boundary: leave the user's selection intact instead of losing food.
 if(!total||end>total*.84||end<total*.025)return false;
 // A few isolated crumbs of background texture should not expand the crop.
 // Mark tiny islands only, never discard a second substantial item.
 const minimum=Math.max(4,Math.round(total*.0003));
 function join(i){if(!seen[i]&&p[i*4+3]){seen[i]=2;q[end++]=i}}
 for(let start=0;start<n;start++){
  if(seen[start]||!p[start*4+3])continue;
  end=0;join(start);
  for(let k=0;k<end;k++){
   const i=q[k];if(i%w)join(i-1);if(i%w<w-1)join(i+1);
   if(i>=w)join(i-w);if(i<n-w)join(i+w);
  }
  if(end<minimum)for(let k=0;k<end;k++)seen[q[k]]=1;
 }

 // Keep a narrow margin and soften the outer edge of the foreground.
 for(let i=w+1;i<n-w-1;i++){
  if(seen[i]!==1||!p[4*i+3])continue;
  let near=0;
  for(let j=i-w;j<=i+w;j+=w)for(let k=j-1;k<=j+1;k++)if(seen[k]===2)near++;
  p[4*i+3]*=Math.min(1,near/8);
 }
 for(let i=0;i<n;i++)if(i<=w||i>=n-w-1||i%w===0||i%w===w-1)p[4*i+3]=0;
 ctx.putImageData(image,0,0);return true;
}
function stickerStudio(options){
 clearTimeout(timer);$('#toast').classList.remove('show');
 const photo=options.original,w=photo.width,h=photo.height;
 const initial=draft.pic===options.full&&!options.saved&&!options.transparent?photo:options.mask||photo;
 const layer=canvas(w,h),ctx=layer.getContext('2d',{willReadFrequently:true});
 const choices=[['snap','Sparkles','智能圈选'],['free','PenLine','自由圈选'],['erase','Eraser','擦除'],['restore','Undo2','恢复']];
 sheet('调整贴纸',`<div class="stage stars"><canvas id="lasso" width="${w}" height="${h}" aria-label="贴纸编辑区，双指缩放和平移"></canvas></div>
 <div class="studioBar"><button id="undoMask" aria-label="撤销">${ic('Undo2')}</button><button id="redoMask" aria-label="重做">${ic('Undo2')}</button><button id="fitView">100%</button><button id="resetMask">原图</button><button id="showSticker">${ic('Sparkles',15)} 预览</button></div>
 <div class="studioModes">${choices.map(([key,icon,label])=>`<button data-mode="${key}">${ic(icon,21)}${label}</button>`).join('')}</div>
 <div class="studioHint"><span id="toolHint"></span><label id="sizeControl" hidden>笔刷大小 <input id="brush" type="range" min="5" max="80" value="28"></label></div>
 <div class="studioFooter"><label><input id="border" type="checkbox" ${options.border?'checked':''}> 贴纸白边</label><button class="primary" id="applySticker">使用贴纸</button></div>`);
 $('.sheet').classList.add('studio');
 $('.studio h2').insertAdjacentHTML('afterend','<small class="zoomTip">双指缩放、移动</small>');
 const board=$('#lasso'),g=board.getContext('2d'),border=$('#border'),preview=$('#showSticker');
 const source=photo.getContext('2d').getImageData(0,0,w,h);
 let zoom=1,dx=0,dy=0,mode,view=false,stroke=null,pinch=null;
 const touches=new Map(),undo=[],redo=[];
 function loadLayer(c){ctx.clearRect(0,0,w,h);ctx.drawImage(c,0,0)}
 loadLayer(initial);
 // Store one alpha byte per pixel, never an RGBA canvas for each undo step.
 function capture(){
  const pixels=ctx.getImageData(0,0,w,h).data,a=new Uint8ClampedArray(w*h);
  for(let i=0;i<a.length;i++)a[i]=pixels[4*i+3];return a;
 }
 function recover(a){for(let i=0;i<a.length;i++)source.data[4*i+3]=a[i];ctx.putImageData(source,0,0)}
 function remember(a){undo.push(a);if(undo.length>12)undo.shift();redo.length=0}
 function rewind(from,to){if(!from.length||touches.size)return;to.push(capture());recover(from.pop());display(false)}
 function sticker(){const crop=cropAlpha(layer);return crop&&border.checked?outlinedImage(crop):crop}
 function paint(){
  $('#undoMask').disabled=!undo.length;$('#redoMask').disabled=!redo.length;
  g.clearRect(0,0,w,h);
  if(view){
   const result=sticker();
   if(result){const k=.92*Math.min(w/result.width,h/result.height);g.drawImage(result,(w-result.width*k)/2,(h-result.height*k)/2,result.width*k,result.height*k);return}
   view=false;toast('贴纸已擦空，请撤销或恢复');
  }
  g.globalAlpha=.17;g.drawImage(photo,0,0);g.globalAlpha=1;g.drawImage(layer,0,0);
 }
 function transform(){
  const a=board.clientWidth*(zoom-1)/2,b=board.clientHeight*(zoom-1)/2;
  dx=Math.max(-a,Math.min(a,dx));dy=Math.max(-b,Math.min(b,dy));
  board.style.transform=view?'none':`translate(${dx}px,${dy}px) scale(${zoom})`;
  $('#fitView').textContent=Math.round(zoom*100)+'%';
 }
 function display(on){
  view=on;paint();transform();preview.innerHTML=view?'返回编辑':ic('Sparkles',15)+' 预览';
  $('.studio').classList.toggle('previewing',view);preview.setAttribute('aria-pressed',String(view));
 }
 function tool(key){
  mode=key;display(false);
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===key));
  const brush=key==='erase'||key==='restore';$('#sizeControl').hidden=!brush;$('#toolHint').hidden=brush;
  $('#toolHint').textContent=key==='snap'?'在食物或餐盘外留一点空隙画圈，自动贴边':'沿轮廓画圈，保留圈内所有内容';
 }
 board.style.setProperty('--ratio',w/h);
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>tool(b.dataset.mode);
 $('#undoMask').onclick=()=>rewind(undo,redo);$('#redoMask').onclick=()=>rewind(redo,undo);
 $('#resetMask').onclick=()=>{remember(capture());loadLayer(photo);display(false)};
 $('#fitView').onclick=()=>{zoom=1;transform()};
 preview.onclick=()=>display(!view);border.onchange=()=>display(true);
 board.onclick=()=>{if(view)display(false)};
 const place=e=>{
  const b=board.getBoundingClientRect();return {x:(e.clientX-b.left)*w/b.width,y:(e.clientY-b.top)*h/b.height,k:w/b.width};
 };
 function mark(point){
  const {x,y,k}=point,prev=stroke.last||point;
  if(mode==='erase'||mode==='restore'){
   const size=(Number($('#brush').value)+(mode==='restore'?2:0))*k;
   ctx.save();ctx.lineWidth=size;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(prev.x,prev.y);ctx.lineTo(x+.001,y);
   if(mode==='erase')ctx.globalCompositeOperation='destination-out';
   else ctx.strokeStyle=ctx.createPattern(photo,'no-repeat');
   ctx.stroke();ctx.restore();paint();
   g.beginPath();g.arc(x,y,size/2,0,Math.PI*2);g.lineWidth=1.5*k;g.strokeStyle='#506d33';g.stroke();
  }else{
   stroke.path.lineTo(x,y);stroke.area+=prev.x*y-prev.y*x;
   g.clearRect(0,0,w,h);g.drawImage(photo,0,0);g.lineJoin='round';
   g.strokeStyle='#577033';g.lineWidth=4*k;g.stroke(stroke.path);g.strokeStyle='#fff';g.lineWidth=2*k;g.stroke(stroke.path);
  }
  stroke.last=point;
 }
 function finish(){
  const {first,last,path,before,area}=stroke;stroke=null;
  if(mode==='snap'||mode==='free'){
   if(Math.abs(area+last.x*first.y-last.y*first.x)<.001*w*h){paint();toast('请绕着食物画一圈');return}
   path.closePath();ctx.clearRect(0,0,w,h);ctx.save();ctx.clip(path);ctx.drawImage(photo,0,0);ctx.restore();
   if(mode==='snap'&&!snapInside(ctx,w,h))toast('边缘不明显，已保留圈选范围');
   if(!cropAlpha(layer)){recover(before);paint();toast('圈内没有食物，请重画');return}
  }
  remember(before);paint();
 }
 function pair(){
  const [a,b]=touches.values(),box=$('.stage').getBoundingClientRect();
  return {x:(a.clientX+b.clientX-box.left-box.right)/2,y:(a.clientY+b.clientY-box.top-box.bottom)/2,d:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)),zoom,dx,dy};
 }
 function cancelStroke(){if(stroke){recover(stroke.before);stroke=null;paint()}}
 board.onpointerdown=e=>{
  if(view||e.button!==0||touches.size>=2)return;
  board.setPointerCapture(e.pointerId);touches.set(e.pointerId,e);
  if(touches.size===2){cancelStroke();pinch=pair();return}
  const first=place(e);stroke={first,path:new Path2D(),area:0,before:capture()};stroke.path.moveTo(first.x,first.y);mark(first);
 };
 board.onpointermove=e=>{
  if(!touches.has(e.pointerId))return;touches.set(e.pointerId,e);
  if(touches.size===2){
   const t=pair();zoom=Math.max(1,Math.min(5,pinch.zoom*t.d/pinch.d));
   dx=t.x-(pinch.x-pinch.dx)*zoom/pinch.zoom;dy=t.y-(pinch.y-pinch.dy)*zoom/pinch.zoom;transform();
  }else if(stroke)mark(place(e));
 };
 board.onpointerup=e=>{if(touches.delete(e.pointerId)&&stroke){mark(place(e));finish()}};
 board.onpointercancel=board.onlostpointercapture=e=>{if(touches.delete(e.pointerId))cancelStroke()};
 $('#applySticker').onclick=()=>{
  if(touches.size)return;
  const result=sticker();if(!result)return toast('请先恢复一部分图片');
  options.mask=layer;options.border=border.checked;draft.pic=options.selection=result.toDataURL('image/webp',.92);
  render();toast('贴纸已更新');
 };
 tool(options.transparent||options.saved?'erase':'snap');
}
