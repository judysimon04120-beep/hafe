// Node 20+; no runtime dependencies, analytics or user data in the publish directory.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const dir=path.join(__dirname,'web'),dist=path.join(__dirname,'dist');
const bytes=file=>fs.readFileSync(path.join(dir,file));
const text=file=>bytes(file).toString('utf8').replace(/^\uFEFF/,'');
const scripts=['icons','core','data','photo','ui','studio','meals','health','pwa','journal','app'].map(n=>n+'.js');
const images='logo journal sun haffy bagel beef bun chicken coffee corn eggs greens noodles porridge potato rice sandwich soy haffy180 haffy192 haffy512 maskable'.split(' ');
const files=['index.html','style.css','manifest.webmanifest',...scripts,...images.map(n=>'assets/'+n+'.png')];
const allowed=new Set([...files,'sw.js','_headers','LICENSE-lucide.txt']);
if(fs.existsSync(dist))for(const f of fs.readdirSync(dist,{recursive:true,withFileTypes:true})){
 const rel=path.relative(dist,path.join(f.parentPath||f.path,f.name)).replaceAll('\\','/');
 if(f.isSymbolicLink()||!(f.isDirectory()?rel==='assets':allowed.has(rel)))throw Error('Unexpected file in dist/: '+rel+'; build in an empty directory.');
}
fs.mkdirSync(path.join(dist,'assets'),{recursive:true});
const version=createHash('sha256').update(text('sw.js'));
for(const file of files){
 const body=file.endsWith('.png')?bytes(file):text(file);
 version.update(file).update(body);fs.writeFileSync(path.join(dist,file),body);
}
const id=version.digest('hex').slice(0,16);
const sw=text('sw.js').replace('__REVISION__',id).replace('/*__FILES__*/[]',JSON.stringify(['./',...files.slice(1)]));
fs.writeFileSync(path.join(dist,'sw.js'),sw);
for(const file of ['_headers','LICENSE-lucide.txt'])fs.writeFileSync(path.join(dist,file),text(file));
// Keep double-click previews self-contained; the worker is HTTPS/localhost only.
const art=Object.fromEntries(images.map(n=>[n,'data:image/png;base64,'+bytes(`assets/${n}.png`).toString('base64')]));
const html=text('index.html').replace('<link rel="manifest" href="manifest.webmanifest">','')
 .replace(/assets\/(\w+)\.png/g,(_,name)=>art[name])
 .replace('<link rel="stylesheet" href="style.css">',()=>`<style>${text('style.css')}</style>`)
 .replace(/<script src="(\w+\.js)"><\/script>/g,(_,file)=>{
  let source=text(file);if(file==='data.js')source='const art='+JSON.stringify(art)+';\n'+source.slice(source.indexOf('\n')+1);
  return `<script>${source}</script>`;
 });
fs.writeFileSync(path.join(__dirname,'HAFE.html'),html+'\n<!--\n'+text('LICENSE-lucide.txt').replaceAll('--','- -')+'\n-->');
console.log(`HAFE ${id}: ${files.length} precached resources; publish dist/ only.`);
