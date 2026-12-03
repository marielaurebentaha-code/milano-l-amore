// Milano l'amore : hors ligne. Coquille en cache, carte et polices gardées après le premier affichage.
const SHELL="milan-shell-v1", RT="milan-runtime-v1";
const LOCAL=["./","index.html","manifest.webmanifest","milan-a-deux.ics","icon-180.png","icon-192.png","icon-512.png"];
const CDN=["https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css","https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"];
self.addEventListener("install",e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(SHELL);await c.addAll(LOCAL);
    const r=await caches.open(RT);await Promise.all(CDN.map(u=>r.add(u).catch(()=>{})));
    self.skipWaiting();
  })());
});
self.addEventListener("activate",e=>{
  e.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k!==SHELL&&k!==RT).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch",e=>{
  const req=e.request;if(req.method!=="GET")return;
  const url=new URL(req.url);
  if(url.origin===location.origin){
    // réseau d'abord pour recevoir les mises à jour du programme, cache si hors ligne
    e.respondWith((async()=>{
      try{const res=await fetch(req);const c=await caches.open(SHELL);c.put(req,res.clone());return res}
      catch(_){return (await caches.match(req,{ignoreSearch:true}))||(await caches.match("index.html"))}
    })());
    return;
  }
  // carte, bibliothèque de carte, polices : cache d'abord
  if(/tile\.openstreetmap\.org|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.hostname)){
    e.respondWith((async()=>{
      const hit=await caches.match(req);if(hit)return hit;
      try{const res=await fetch(req);const c=await caches.open(RT);c.put(req,res.clone());return res}
      catch(_){return new Response("",{status:504})}
    })());
  }
});
