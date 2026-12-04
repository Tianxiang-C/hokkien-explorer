const PREFIX='hokkien-explorer-public-'
const CACHE=PREFIX+'__REVISION__'
const FILES=__FILES__
const at=p=>new URL(p,self.registration.scope).href
const allowed=new Set(FILES.map(at))
const dictionaries=new Set([at('data/itaigi.json'),at('data/basic-vocabulary-1956.json'),at('data/official-dictionary.json')])
const home=at('')
const safe=r=>r&&r.ok&&!r.redirected&&r.type==='basic'
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const c=await caches.open(CACHE)
  for(const url of allowed){
   const r=await fetch(new Request(url,{cache:'reload',redirect:'error'}))
   if(!safe(r))throw Error('Unsafe public asset')
   await c.put(url,r)
  }
  await self.skipWaiting()
 })())
})
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
})
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url),scope=new URL(self.registration.scope)
 if(req.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return
 const relative=url.pathname.slice(scope.pathname.length)
 if(relative==='api'||relative.startsWith('api/'))return
 // OAuth navigation and redirects stay on the network. Only the canonical home may fall back to a clean offline response.
 if(req.mode==='navigate'){
  if(req.url!==home)return
  event.respondWith(fetch(req).catch(async()=>{
   const c=await caches.open(CACHE),r=await c.match(home)
   if(safe(r))return r
   return new Response('Offline',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})
  }))
  return
 }
 if(allowed.has(req.url)||dictionaries.has(req.url)){
  event.respondWith(caches.open(CACHE).then(async c=>{
   const cached=await c.match(req);if(safe(cached))return cached
   const r=await fetch(req)
   if(safe(r)&&(!dictionaries.has(req.url)||r.headers.get('Content-Type')?.includes('json')))await c.put(req,r.clone())
   return r
  }))
 }
})
