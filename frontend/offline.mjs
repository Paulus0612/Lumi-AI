import {copyFileSync,readdirSync,writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
copyFileSync('THIRD-PARTY-LICENSES.txt','dist/THIRD-PARTY-LICENSES.txt')
const files=readdirSync('dist',{recursive:true,withFileTypes:true})
 .filter(f=>f.isFile() && f.name!=='sw.js')
 .map(f=>(f.parentPath+'/'+f.name).replaceAll('\\','/').replace(/^dist/,''))
const hash=createHash('sha256')
for(const path of files) hash.update(readFileSync('dist'+path))
const key='lumi-react-'+hash.digest('hex').slice(0,16)
writeFileSync('dist/sw.js',`
const key=${JSON.stringify(key)}
const files=${JSON.stringify(['/',...files])}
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
`)
