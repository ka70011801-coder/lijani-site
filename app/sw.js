const V='lijani-win-v18-final-camera';
const FILES=['index.html','./assets/questions0-2c9204fa9812.js','./assets/questions1-fdfaa7ae0972.js','./assets/questions2-c01324258152.js','./assets/questions3-4a67331caf68.js','./assets/questions4-b366b356b4e2.js','./assets/questions5-931b9f466893.js','./assets/questions6-227c12de96f5.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('lijani-win-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const page=e.request.mode==='navigate'&&/^[/]app[/](index[.]html)?$/.test(u.pathname);
  const key=page?'index.html':e.request;
  const immutable=/^[/]app[/](assets|lessons)[/]/.test(u.pathname);
  e.respondWith((async()=>{
    const cache=await caches.open(V);
    const hit=await cache.match(key);
    if(immutable&&hit)return hit;
    try{const res=await fetch(e.request);if(res.ok&&(!page||res.headers.get('content-type')?.includes('text/html')))cache.put(key,res.clone()).catch(()=>{});return res}
    catch(err){if(hit)return hit;throw err}
  })());
});
