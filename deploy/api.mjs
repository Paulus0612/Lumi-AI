const json = (data,status=200) => Response.json(data, {status,headers:{'Cache-Control':'no-store'}})

async function modelRequest(request, env, path) {
  const headers = {'OAI-Sites-Authorization':'Bearer '+env.SERVICE_TOKEN}
  const options = {method:request.method, headers, redirect:'manual', signal:AbortSignal.timeout(8000)}
  if (request.method === 'POST') {
    headers['Content-Type']='application/json'
    options.body = request.body
  }
  if(!env.SERVICE_ORIGIN || !env.SERVICE_TOKEN) throw Error('Missing configuration')
  const response = await fetch(new URL(path,env.SERVICE_ORIGIN),options)
  if(!response.ok) console.error('Model status',response.status,response.headers.get('content-type'))
  if (!response.headers.get('content-type')?.includes('application/json')) throw Error('Model unavailable')
  return json(await response.json(),response.status)
}

const validWords=value=>Number.isInteger(value)&&value>=0&&value<2**30
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
async function digest(value){
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))))
}
const mergeSQL=' ON CONFLICT(account_hash) DO UPDATE SET words=lesson_progress.words | excluded.words RETURNING words'

async function device(request,db,path){
  if(request.method!=='POST')return json({error:'Metode tidak tersedia'},405)
  const data=await request.json().catch(()=>null)
  const now=Date.now()
  const denied=()=>json({error:'Izin tidak berlaku'},401)
  if(path==='/api/device/pair'){
    if(typeof data?.code!=='string'||!/^[A-HJ-NP-Z2-9]{12}$/.test(data.code)||Object.keys(data).length!==1)return denied()
    const token=hex(crypto.getRandomValues(new Uint8Array(32)))
    const expiresAt=now+90*86400000
    // Only one concurrent redemption can match the pending row.
    const row=await db.prepare("UPDATE device_links SET token_hash=?, kind='device', expires_at=? WHERE token_hash=? AND kind='code' AND expires_at>? RETURNING expires_at")
      .bind(await digest(token),expiresAt,await digest(data.code),now).first()
    return row?json({token,expiresAt}):denied()
  }
  if(typeof data?.token!=='string'||!/^[a-f0-9]{64}$/.test(data.token))return denied()
  const hash=await digest(data.token)
  if(path==='/api/device/unlink'){
    await db.prepare("DELETE FROM device_links WHERE kind='device' AND token_hash=?").bind(hash).run()
    return json({ok:true})
  }
  if(path!=='/api/device/sync')return json({error:'Tidak ditemukan'},404)
  if(!validWords(data.words)||Object.keys(data).length!==2)return json({error:'Progres tidak valid'},422)
  // Check authorization and merge in a single operation to prevent lost updates.
  const row=await db.prepare("INSERT INTO lesson_progress(account_hash,words) SELECT account_hash,? FROM device_links WHERE token_hash=? AND kind='device' AND expires_at>?"+mergeSQL)
    .bind(data.words,hash,now).first()
  return row?json(row):denied()
}

async function devices(request,db,id){
  const now=Date.now()
  if(request.method==='GET'){
    const row=await db.prepare("SELECT COUNT(*) AS count FROM device_links WHERE account_hash=? AND kind='device' AND expires_at>?").bind(id,now).first()
    return json(row)
  }
  if(request.method==='DELETE'){
    await db.prepare('DELETE FROM device_links WHERE account_hash=?').bind(id).run()
    return json({ok:true})
  }
  if(request.method!=='POST')return json({error:'Metode tidak tersedia'},405)
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const code=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>alphabet[b&31]).join('')
  const expiresAt=now+300000
  await db.batch([
    db.prepare("DELETE FROM device_links WHERE expires_at<=? OR (account_hash=? AND kind='code')").bind(now,id),
    db.prepare("INSERT INTO device_links (token_hash,account_hash,kind,expires_at) VALUES (?,?,'code',?)").bind(await digest(code),id,expiresAt)
  ])
  return json({code,expiresAt})
}

async function progress(request, db, path) {
  // Only the private web worker supplies this identifier.
  const id = request.headers.get('X-Lumi-Account')
  if (!/^[a-f0-9]{64}$/.test(id || '')) return json({error:'Akun diperlukan'},403)
  if (path==='/api/devices')return devices(request,db,id)
  if (request.method === 'GET') {
    const row = await db.prepare('SELECT words FROM lesson_progress WHERE account_hash=?').bind(id).first()
    return json({words:row?.words ?? null})
  }
  if (request.method === 'DELETE') {
    await db.batch([
      db.prepare('DELETE FROM device_links WHERE account_hash=?').bind(id),
      db.prepare('DELETE FROM lesson_progress WHERE account_hash=?').bind(id)
    ])
    return json({ok:true})
  }
  if (request.method === 'PUT' || request.method === 'PATCH') {
    const body = await request.json().catch(()=>null)
    if (!validWords(body?.words) || Object.keys(body).length!==1)
      return json({error:'Progres tidak valid'},422)
    if(request.method==='PATCH'){
      const merged=await db.prepare("INSERT INTO lesson_progress(account_hash,words) SELECT ?,? WHERE EXISTS (SELECT 1 FROM device_links WHERE account_hash=? AND kind='device' AND expires_at>?)"+mergeSQL)
        .bind(id,body.words,id,Date.now()).first()
      return merged?json(merged):json({error:'Tidak ada perangkat'},409)
    }
    await db.prepare('INSERT INTO lesson_progress (account_hash,words) VALUES (?,?) ON CONFLICT(account_hash) DO UPDATE SET words=excluded.words').bind(id,body.words).run()
    return json({ok:true})
  }
  return json({error:'Metode tidak tersedia'},405)
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname
    try {
      if(path.startsWith('/api/device/'))return await device(request,env.DB,path)
      if (path==='/api/progress'||path==='/api/devices') return await progress(request,env.DB,path)
      if (request.method==='GET' && (path==='/' || path==='/api/health')) {
        const [model,db] = await Promise.all([
          modelRequest(request,env,'/api/health').then(r=>r.json()).catch(()=>null),
          env.DB.prepare('SELECT 1 FROM lesson_progress LIMIT 1').first().then(()=>true).catch(()=>false)
        ])
        const ok = !!model?.ok && db
        return json({service:'lumi-api',ok,database:db,model_version:model?.model_version,samples:model?.samples},ok?200:503)
      }
      if ((path==='/api/model' && request.method==='GET') ||
          (path==='/api/predict' && request.method==='POST')) return await modelRequest(request,env,path)
      return json({error:'Tidak ditemukan'},404)
    } catch (error) {
      console.error('Service unavailable',error.name)
      return json({error:'Layanan belum tersedia'},503)
    }
  }
}
