const scope=self.registration.scope
const prefix='garapon:'+scope+':'
const release='3.0.0'
const build='3.0.0-r6'
const version=prefix+build
const ready=html=>html.includes('<meta name="app-build" content="'+build+'">')&&html.includes('<meta name="app-version" content="'+release+'">')
const files=['./','index.html','settings.html','inventory.html','grades.html','lottery.html','start.html','themes.js','sort.js','style.css','store.js','audio.js','calendar.js','stats.js','app.js','admin.js','odds.js','machine.js','spin.mp3','fall.mp3','tray.mp3','win.mp3','jackpot.mp3','click.mp3','oak.jpg','course.jpg','ball-metal.png','ball-dimple.png','manifest.webmanifest','icon-192.png','icon-512.png']
const pages=files.filter(f=>f==='./'||f.endsWith('.html'))
const paths=new Set(files.map(file=>new URL(file,scope).pathname))
// Keep the last complete offline release until every new resource is available.
self.addEventListener('install',e=>e.waitUntil((async()=>{
 // Check all HTML entry points before activating a partially deployed site.
 const requests=files.map(file=>new Request(new URL(file+'?v='+build,scope),{cache:'reload'}))
 const cache=await caches.open(version)
 await cache.addAll(requests)
 for(const file of pages){
  const request=new URL(file+'?v='+build,scope)
  const page=await cache.match(request)
  if(!page||!ready(await page.text())){
   await caches.delete(version)
   throw Error('Incomplete application update')
  }
 }
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim()
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
})()))
self.addEventListener('message',e=>{
 if(e.data==='garapon:activate')e.waitUntil(self.skipWaiting())
 if(e.data==='garapon:ready'&&e.ports[0])e.waitUntil((async()=>{
  const cache=await caches.open(version)
  const saved=new Set((await cache.keys()).map(r=>new URL(r.url).pathname))
  e.ports[0].postMessage([...paths].every(path=>saved.has(path))?release:null)
 })())
 if(e.data==='garapon:version')e.source?.postMessage({type:'garapon:version',release})
})
async function serve(request,url){
 const cache=await caches.open(version)
 const saved=await cache.match(request,{ignoreSearch:true})
 if(request.mode==='navigate'){
  if(saved&&self.navigator.onLine===false)return saved
  // Use the live page online. Slow connections and deployment errors must
  // still leave a usable offline app, including the original home URL.
  if(!saved)return fetch(request,{cache:'no-store'})
  const abort=new AbortController()
  const timer=setTimeout(()=>abort.abort(),2500)
  try{
   const response=await fetch(request,{cache:'no-store',signal:abort.signal})
   if(response.ok&&response.headers.get('content-type')?.includes('text/html')){
    const html=await response.clone().text()
    const tag=html.match(/<meta name="app-version" content="([\d.]+)"/)
    if(ready(html)||(tag&&tag[1].localeCompare(release,'en',{numeric:true})>0))return response
   }
  }catch{}finally{clearTimeout(timer)}
  return saved
 }
 // A freshly published page can request newer scripts before activation.
 const wanted=url.searchParams.get('v')
 if(wanted&&wanted!==build)return fetch(request)
 return saved||fetch(request)
}
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(scope))return
 const url=new URL(e.request.url)
 if(paths.has(url.pathname))e.respondWith(serve(e.request,url))
})
