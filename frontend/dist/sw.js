
const key="lumi-react-f45c981a3de96296"
const files=["/","/app.webmanifest","/icon-192.png","/icon-512.png","/index.html","/lumi.svg","/assets/index-7q_NAt-j.js","/assets/index-DxEMThy7.css"]
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(key)
 await cache.addAll(files)
 await cache.add('/api/model').catch(()=>{})
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys()){
  if(name.startsWith('lumi-') && name!==key) await caches.delete(name)
 }
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(url.origin!==location.origin || e.request.method!=='GET')return
 if(files.includes(url.pathname)||url.pathname==='/api/model')
  e.respondWith(fetch(e.request).catch(async()=>await caches.match(url.pathname)||Response.error()))
})
