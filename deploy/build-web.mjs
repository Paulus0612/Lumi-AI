// Vite and offline.mjs have finished building the PWA. Package it as Worker assets.
import {mkdirSync, copyFileSync, cpSync, renameSync} from 'node:fs'
renameSync('dist','client-build')
mkdirSync('dist/server',{recursive:true})
mkdirSync('dist/.openai',{recursive:true})
renameSync('client-build','dist/client')
// App installers must not be part of the PWA offline cache.
cpSync('unduh','dist/client/unduh',{recursive:true})
copyFileSync('web.mjs','dist/server/index.js')
copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
