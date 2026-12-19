const prefix='garapon:'+self.registration.scope+':'
const version=prefix+'2.0.2'
const files=['./','index.html','settings.html','style.css','store.js','audio.js','stats.js','app.js','admin.js','machine.js','spin.mp3','fall.mp3','tray.mp3','win.mp3','jackpot.mp3','click.mp3','oak.jpg','course.jpg','manifest.webmanifest','icon-192.png','icon-512.png']
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(cache=>cache.addAll(files))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))
 e.respondWith(caches.open(version).then(async cache=>await cache.match(e.request,{ignoreSearch:true})||fetch(e.request)))
})
