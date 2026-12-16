const CACHE='speedfeet-beta-regate-3405';
const CORE=['./','./index.html','./styles.css?v=3405','./regatta.css?v=3405','./regatta-core.js?v=3405','./regatta-demo.js?v=3405','./regatta.js?v=3405','./regatta-audio.js?v=3405','./regatta-photo.js?v=3405','./demo-rade-ign.jpg?v=3405','./vendor/leaflet/leaflet.js?v=3405','./vendor/leaflet/leaflet.css?v=3405','./navigation-store.js?v=3405','./app.js?v=3405','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
const coreURLs=new Set(CORE.map(x=>new URL(x,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(list=>Promise.all(list.filter(k=>k.startsWith('speedfeet-beta-regate-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 if(e.request.mode==='navigate'){
    e.respondWith(fetch(e.request).catch(()=>caches.open(CACHE).then(c=>c.match('./index.html'))));return;
 }
 if(coreURLs.has(e.request.url))e.respondWith(caches.open(CACHE).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)));
});
