const cacheName='daily-plate-v1';
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(['./','./app.js','./manifest.json','./icon.png']))));
self.addEventListener('fetch',event=>{
 if(event.request.method==='GET' && new URL(event.request.url).origin===location.origin)
 event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request)));
});
