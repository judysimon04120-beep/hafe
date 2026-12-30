// All photo processing stays in this tab. Only the chosen sticker is saved.
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function cropAlpha(c){
 const w=c.width,h=c.height,p=c.getContext('2d').getImageData(0,0,w,h).data;
 let left=w,right=-1,top=h,bottom=-1;
 for(let i=0;i<w*h;i++)if(p[i*4+3]>5){
  const x=i%w,y=Math.floor(i/w);if(x<left)left=x;if(x>right)right=x;if(y<top)top=y;bottom=y;
 }
 if(right<left)return null;
 const cropped=canvas(right-left+1,bottom-top+1);
 cropped.getContext('2d').drawImage(c,-left,-top);return cropped;
}
function cutout(c){
 const w=c.width,h=c.height,n=w*h,ctx=c.getContext('2d',{willReadFrequently:true});
 if(Math.min(w,h)<32)return null;
 const image=ctx.getImageData(0,0,w,h),p=image.data;
 const rim=[];
 for(let x=0;x<w;x++)rim.push(x,n-w+x);
 for(let y=1;y<h-1;y++)rim.push(y*w,y*w+w-1);
 // Transparent artwork already has a mask. For photos, require one consistent
 // backdrop instead of treating every color along the four edges as removable.
 if(rim.filter(i=>p[i*4+3]<20).length>.1*rim.length)return c;
 const quantile=(a,f)=>a.sort((a,b)=>a-b)[Math.floor(f*a.length)];
 const [r,g,b]=[0,1,2].map(k=>quantile(rim.map(i=>p[i*4+k]),.5));
 const distance=i=>Math.max(Math.abs(p[4*i]-r),Math.abs(p[4*i+1]-g),Math.abs(p[4*i+2]-b));
 const spread=quantile(rim.map(distance),.9);
 if(spread>42)return null;
 const limit=Math.min(53,Math.max(14,spread*1.3+7));
 const state=new Uint8Array(n),queue=new Int32Array(n);let head=0,tail=0;
 function add(i,from){
  if(state[i])return;
  if(from!==undefined&&p[4*i+3]>20){
   if(distance(i)>limit)return;
   for(let k=0;k<3;k++)if(Math.abs(p[i*4+k]-p[from*4+k])>16)return;
  }
  state[i]=1;queue[tail++]=i;
 }
 function flood(background){
  while(head<tail){
   const i=queue[head++],x=i%w,from=background?i:undefined;
   if(x)add(i-1,from);if(x<w-1)add(i+1,from);if(i>=w)add(i-w,from);if(i<n-w)add(i+w,from);
  }
 }
 for(const i of rim)add(i,i);
 flood(true);
 if(tail<.12*n||tail>.94*n)return null;
 // Keep one coherent subject. Reject uncertain multi-object or broken masks
 // rather than silently removing a second dish or saving scattered fragments.
 let main=null,other=0;
 for(let i=0;i<n;i++)if(!state[i]){
  head=tail=0;add(i);flood(false);
  if(!main||tail>main.length){other+=main?.length||0;main=queue.slice(0,tail)}else other+=tail;
 }
 if(!main||main.length<.06*n||other>.08*main.length)return null;
 let left=w,right=0,top=h,bottom=0;
 for(const i of main){
  state[i]=2;const x=i%w,y=Math.floor(i/w);
  left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 if(left<2||right>w-3||top<2||bottom>h-3||main.length<.42*(right-left+1)*(bottom-top+1))return null;
 // A small outward margin protects light edges. A summed area table smooths
 // the contour without resampling the food itself or blurring its texture.
 const stride=w+1,sums=new Uint32Array(stride*(h+1));
 for(let y=0;y<h;y++){
  let row=0;for(let x=0;x<w;x++){
   if(state[y*w+x]===2)row++;
   sums[(y+1)*stride+x+1]=sums[y*stride+x+1]+row;
  }
 }
 const radius=Math.max(2,Math.round(Math.min(w,h)*.007)),area=(2*radius+1)**2;
 let perimeter=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=Math.max(0,x-radius),b=Math.min(w,x+radius+1),u=Math.max(0,y-radius)*stride,v=Math.min(h,y+radius+1)*stride;
  const coverage=(sums[v+b]-sums[u+b]-sums[v+a]+sums[u+a])/area;
  const i=(y*w+x)*4+3;p[i]*=Math.min(1,Math.max(0,(coverage-.16)*6));
  if(x&&((p[i]>127)!==(p[i-4]>127)))perimeter++;
  if(y&&((p[i]>127)!==(p[i-4*w]>127)))perimeter++;
 }
 if(perimeter>3.6*(right-left+bottom-top))return null;
 const masked=canvas(w,h);masked.getContext('2d').putImageData(image,0,0);return masked;
}
function outlinedImage(c,rounded=false){
 const w=c.width,h=c.height,r=Math.max(3,Math.round(Math.max(w,h)*.023)),b=r+3;
 const out=canvas(w+2*b,h+2*b),g=out.getContext('2d');
 if(rounded){
  g.fillStyle='white';g.beginPath();g.roundRect(b-r,b-r,w+2*r,h+2*r,Math.min(w,h)*.08+r);g.fill();
  g.beginPath();g.roundRect(b,b,w,h,Math.min(w,h)*.08);g.clip();
 }else{
  for(let i=0;i<48;i++){const t=i*Math.PI/24;g.drawImage(c,b+r*Math.cos(t),b+r*Math.sin(t))}
  g.globalCompositeOperation='source-in';g.fillStyle='white';g.fillRect(0,0,out.width,out.height);g.globalCompositeOperation='source-over';
 }
 g.drawImage(c,b,b);return out;
}
function outline(c,rounded=false){
 return outlinedImage(c,rounded).toDataURL('image/webp',.92);
}
async function processPhoto(file,isAvatar){
 const url=URL.createObjectURL(file),img=new Image();
 try{
  img.src=url;await img.decode();const f=Math.min(1,(isAvatar?250:960)/Math.max(img.width,img.height));
  const original=canvas(Math.max(1,Math.round(img.width*f)),Math.max(1,Math.round(img.height*f)));
  const g=original.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(img,0,0,original.width,original.height);
  if(isAvatar)return original.toDataURL('image/jpeg',.88);
  const subject=cutout(original),cropped=cropAlpha(subject||original);
  if(!cropped)throw Error('Empty image');
  // An iOS cutout already has transparency. Keep an unoutlined variant too.
  const full=subject===original?cropped.toDataURL('image/webp',.92):outline(original,true);
  return {original,full,pic:subject?outline(cropped):full,cut:!!subject,mask:subject||original,border:true,transparent:subject===original};
 }finally{URL.revokeObjectURL(url)}
}
