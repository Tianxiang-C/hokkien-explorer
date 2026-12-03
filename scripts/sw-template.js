const PREFIX='hokkien-explorer-public-'
const CACHE=PREFIX+'__REVISION__'
const FILES=__FILES__
const at=p=>new URL(p,self.registration.scope).href
const allowed=new Set(FILES.map(at))
const dictionary=at('data/itaigi.json')
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(at))))
 // Let open clients finish with their current version; activate after they close.
})
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
})
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url),scope=new URL(self.registration.scope)
 if(req.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return
 const relative=url.pathname.slice(scope.pathname.length)
 if(relative==='api'||relative.startsWith('api/'))return
 // Cache only explicitly public, build-produced files. No private API responses, OAuth or arbitrary URLs.
 if(req.mode==='navigate'&&(relative===''||relative==='index.html')&&!url.search){
  event.respondWith(caches.open(CACHE).then(async c=>(await c.match(at('index.html')))||fetch(req)))
 }else if(allowed.has(req.url)||req.url===dictionary){
  event.respondWith(caches.open(CACHE).then(async c=>{
   const cached=await c.match(req);if(cached)return cached
   const r=await fetch(req)
   if(r.ok&&!r.redirected&&r.type==='basic'&&(req.url!==dictionary||r.headers.get('Content-Type')?.includes('json')))await c.put(req,r.clone())
   return r
  }))
 }
})
