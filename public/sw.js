const cacheName='daily-plate-v2';
const assets=['./','./app.js','./manifest.json','./icon.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(assets.map(path=>new Request(path,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await caches.delete('daily-plate-v1');
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method==='GET'&&event.request.url.startsWith(self.registration.scope)){
  event.respondWith(caches.open(cacheName).then(cache=>cache.match(event.request)).then(hit=>hit||fetch(event.request)));
 }
});
