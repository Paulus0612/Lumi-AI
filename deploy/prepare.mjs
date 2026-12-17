// Stage only the selected service for an existing Sites checkout. Never copy secrets or runtime state.
import {readFileSync, writeFileSync, cpSync, existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const service = process.argv[2]
if (!['model', 'api', 'web', 'gateway'].includes(service)) throw Error('Use model, api, web or gateway')
const target = resolve(root, '.hosting', service)
const file = name => resolve(target, name)
const read = name => readFileSync(resolve(root,name), 'utf8')
const copy = (source, dest=source) => cpSync(resolve(root,source), file(dest), {recursive:true})
const manifest = file('.openai/hosting.json')
if (!existsSync(manifest)) throw Error('Register or open this Sites project first')
if (service === 'gateway') copy('deploy/gateway.mjs','worker/index.js')
if (service === 'model') {
  const model = JSON.parse(read('model-ai/artifacts/intent.json'))
  writeFileSync(file('worker/index.js'), [
    'const model = '+JSON.stringify(model), read('frontend/src/intent.mjs'), read('deploy/model.mjs')
  ].join('\n'))
}
if (service === 'api') {
  const hosting = JSON.parse(readFileSync(manifest,'utf8'))
  writeFileSync(manifest, JSON.stringify({...hosting,d1:'DB'}, null, 2)+'\n')
  copy('deploy/drizzle','drizzle')
  copy('deploy/api.mjs','worker/index.js')
}
if (service === 'web') {
  for (const path of ['src','public','offline.mjs','index.html','vite.config.js',
      'package.json','package-lock.json','THIRD-PARTY-LICENSES.txt']) copy('frontend/'+path,path)
  copy('deploy/web.mjs','web.mjs')
  copy('deploy/build-web.mjs','build-web.mjs')
  for(const fileName of ['Lumi-AI-Android.apk','Lumi-AI-Windows.exe','SHA256SUMS.txt']){
    copy('releases/'+fileName,'unduh/'+fileName)
  }
  const pkg=JSON.parse(read('frontend/package.json'))
  pkg.scripts={build:'vite build --mode hosted && node offline.mjs && node build-web.mjs',dev:pkg.scripts.dev}
  writeFileSync(file('package.json'),JSON.stringify(pkg,null,2)+'\n')
  writeFileSync(file('.gitignore'),'dist/\nnode_modules/\n.env*\n*.log\n')
}
