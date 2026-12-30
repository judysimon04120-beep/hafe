// The release builder inserts a unique revision and a list of static URLs.
const PREFIX='hafe-shell-v1-'+encodeURIComponent(self.registration.scope)+'-';
const NAME=PREFIX+'__REVISION__';
const FILES=/*__FILES__*/[];
const base=self.registration.scope;
const urls=new Set(FILES.map(f=>new URL(f,base).href));
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  // A missing file can be returned as index.html by a SPA host. Reject that
  // release rather than caching an HTML response as a script or an image.
  if(!FILES.length)throw new Error('Run node build.cjs and serve dist/.');
  const cache=await caches.open(NAME);
  const results=await Promise.allSettled(FILES.map(async file=>{
   const response=await fetch(new URL(file,base),{cache:'reload',credentials:'omit'});
   const type=response.headers.get('content-type')||'';
   const expected=file==='./'?/text\/html/i:file.endsWith('.js')?/javascript/i:file.endsWith('.css')?/text\/css/i:file.endsWith('.png')?/image\/png/i:/json|manifest/i;
   if(!response.ok||!expected.test(type)||response.redirected)throw new Error('Missing resource: '+file);
   await cache.put(new URL(file,base).href,response);
  }));
  const failure=results.find(r=>r.status==='rejected');
  if(failure){await caches.delete(NAME);throw failure.reason}
 })());
 // No skipWaiting: never replace an active editor's scripts mid-session.
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==NAME)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);url.search='';url.hash='';
 const key=url.href===base+'index.html'?base:url.href;
 if(!urls.has(key))return;
 event.respondWith((async()=>{
  const cache=await caches.open(NAME);
  return await cache.match(key)||fetch(request);
 })());
});
