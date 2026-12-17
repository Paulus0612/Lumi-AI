import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import api from '../deploy/api.mjs'
import web from '../deploy/web.mjs'
import gateway from '../deploy/gateway.mjs'
import {topics} from '../frontend/src/brain.mjs'
import {encodeProgress,mergeProgress} from '../frontend/src/progress.mjs'

test('semua kata memiliki posisi cadangan tetap',()=>{
  const all=Object.fromEntries(Object.entries(topics).map(([topic,rows])=>[topic,rows.map(row=>row[1])]))
  assert.equal(encodeProgress(all),2**30-1)
  assert.deepEqual(mergeProgress({},encodeProgress(all)),all)
  assert.deepEqual(mergeProgress({Hewan:['ikan']},1<<10).Hewan,['ikan','kucing'])
  assert.throws(()=>mergeProgress({},2**30))
})

function database(t){
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  for(const migration of ['0000_progress','0001_devices'])
    db.exec(readFileSync(new URL('../deploy/drizzle/'+migration+'.sql',import.meta.url),'utf8'))
  return {db,batch(stmts){return stmts.map(s=>s.run())},prepare(sql){
    const stmt=db.prepare(sql)
    return {bind(...args){return {first:()=>stmt.get(...args),run:()=>stmt.run(...args)}}}
  }}
}

test('cadangan hanya untuk akun aktif, mendukung baca, ubah dan hapus',async t=>{
  const DB=database(t)
  const env={SERVICE_TOKEN:'test-token',SERVICE_ORIGIN:'https://api.test'}
  const site='https://web.test'
  const call=(method,user,data,origin=site)=>{
    const headers={origin,'X-Lumi-Account':'fake'}
    if(user)headers['oai-authenticated-user-id']=user
    return web.fetch(new Request(site+'/api/progress',{method,headers,body:JSON.stringify(data)}),env)
  }
  const mock=t.mock.method(globalThis,'fetch',async (url,options)=>{
    const request=new Request(url,options)
    assert.equal(url.origin,env.SERVICE_ORIGIN)
    assert.equal(request.headers.get('OAI-Sites-Authorization'),'Bearer test-token')
    assert.equal(request.headers.get('oai-authenticated-user-id'),null)
    assert.match(request.headers.get('X-Lumi-Account'),/^[a-f0-9]{64}$/)
    return api.fetch(request,{DB})
  })
  assert.equal((await call('GET')).status,403)
  assert.equal((await call('PUT','one',{words:2},'https://elsewhere.test')).status,403)
  assert.equal(mock.mock.callCount(),0)
  const read=async id=>(await (await call('GET',id)).json()).words
  for(const data of [{words:-1},{words:2**30},{words:1.5},{words:1,text:'hello'}])
    assert.equal((await call('PUT','one',data)).status,422)
  assert.equal(await read('one'),null)
  assert.equal((await call('PUT','one',{words:1024})).status,200)
  assert.equal(await read('one'),1024)
  assert.equal(await read('two'),null)
  await call('PUT','one',{words:0})
  assert.equal(await read('one'),0)
  await call('DELETE','one')
  assert.equal(await read('one'),null)
})

test('kode sekali pakai, dua perangkat, akun terpisah dan pencabutan akses',async t=>{
  const DB=database(t)
  const env={SERVICE_TOKEN:'unit',SERVICE_ORIGIN:'https://private.test'}
  const parent='https://web.test'
  const origin='https://appassets.androidplatform.net'
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    const request=new Request(url,options)
    assert.equal(request.headers.get('OAI-Sites-Authorization'),'Bearer unit')
    return api.fetch(request,{DB})
  })
  const dashboard=(path,method='GET',body,user='one')=>web.fetch(new Request(parent+'/api/'+path,
    {method,headers:{origin:parent,'oai-authenticated-user-id':user},body:JSON.stringify(body)}),env)
  const issue=async user=>(await (await dashboard('devices','POST',undefined,user)).json()).code
  const client=(action,data,from=origin)=>gateway.fetch(new Request('https://gateway.test/api/device/'+action,{
    method:'POST',headers:{origin:from,'X-Lumi-Account':'a'.repeat(64)},body:JSON.stringify(data)
  }),env)
  const pair=async code=>(await (await client('pair',{code})).json()).token
  const sync=async (token,words)=>(await (await client('sync',{token,words})).json()).words
  assert.equal((await dashboard('devices','POST',undefined,'')).status,403)
  const replaced=await issue()
  const valid=await issue()
  assert.equal((await client('pair',{code:replaced})).status,401)
  assert.equal((await client('pair',{code:valid},'https://bad.test')).status,403)
  const [one,two]=await Promise.all([pair(valid),pair(valid)])
  assert.equal([one,two].filter(Boolean).length,1)
  const token=one||two
  const second=await pair(await issue())
  const other=await pair(await issue('two'))
  assert.equal((await (await dashboard('devices')).json()).count,2)
  assert.equal(await sync(token,1),1)
  assert.equal(await sync(second,4),5)
  assert.equal(await sync(other,8),8)
  assert.equal((await (await dashboard('progress','PATCH',{words:2})).json()).words,7)
  assert.equal(await sync(token,1),7)
  assert.equal((await client('sync',{token,words:4,text:'unexpected'})).status,422)
  assert.equal((await client('unlink',{token})).status,200)
  assert.equal((await client('sync',{token,words:1})).status,401)
  await dashboard('devices','DELETE')
  assert.equal((await client('sync',{token:second,words:1})).status,401)
  const expired=await issue()
  DB.db.exec("UPDATE device_links SET expires_at=0 WHERE kind='code'")
  assert.equal((await client('pair',{code:expired})).status,401)
  assert.equal(await sync(other,0),8)
  await dashboard('progress','DELETE',undefined,'two')
  assert.equal((await client('sync',{token:other,words:0})).status,401)
  const forbidden=await gateway.fetch(new Request('https://gateway.test/api/progress'),env)
  assert.equal(forbidden.status,404)
})
