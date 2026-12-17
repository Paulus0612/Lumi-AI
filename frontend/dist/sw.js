
const key="lumi-react-5689f7a3f47e8d0c"
const files=["/","/app.webmanifest","/icon-192.png","/icon-512.png","/index.html","/lumi.svg","/star.svg","/THIRD-PARTY-LICENSES.txt","/assets/fredoka-latin-wght-normal-DM6njrJ3.woff2","/assets/index-BUPr0zU3.css","/assets/index-lDHYQwlM.js","/assets/indonesia-DoIKoGAx.bin","/assets/nunito-latin-wght-normal-BzFMHfZw.woff2"]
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
