const prefix='garapon:'+self.registration.scope+':'
const version=prefix+'2.3.0'
const files=['./','index.html','settings.html','inventory.html','grades.html','lottery.html','sort.js','style.css','store.js','audio.js','stats.js','app.js','admin.js','machine.js','spin.mp3','fall.mp3','tray.mp3','win.mp3','jackpot.mp3','click.mp3','oak.jpg','course.jpg','manifest.webmanifest','icon-192.png','icon-512.png']
// Fetch a complete release before replacing the older offline shell.
// No forced page reloads: in-progress draws and unsaved edits must not be interrupted.
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(files.map(file=>new Request(new URL(file,self.registration.scope),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))
 e.respondWith(caches.open(version).then(async cache=>await cache.match(e.request,{ignoreSearch:true})||fetch(e.request)))
})
