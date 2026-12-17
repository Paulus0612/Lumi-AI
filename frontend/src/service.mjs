export const installed=import.meta.env.MODE==='packaged'
export const hosted=import.meta.env.MODE==='hosted'
export const webAddress='https://lumi-belajar-paulus0612.vinc-9215.chatgpt.site/#perangkat'
const base=installed?'https://lumi-device-paulus0612.vinc-9215.chatgpt.site':''
export async function request(path,method='GET',body){
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),14000)
  try{
    const response=await fetch(base+'/api/'+path,{
      method,signal:controller.signal,cache:'no-store',redirect:'error',
      credentials:installed?'omit':'same-origin',referrerPolicy:installed?'no-referrer':'same-origin',
      headers:body?{'Content-Type':'application/json'}:{},body:JSON.stringify(body)
    })
    if(!response.ok)throw Object.assign(new Error('Layanan tidak tersedia'),{status:response.status})
    return await response.json()
  }finally{clearTimeout(timer)}
}

// Only the individual device credential is persisted, never a Sites service secret.
async function storage(mode,operation){
  const db=await new Promise((resolve,reject)=>{
    const open=indexedDB.open('lumi.device',1)
    open.onupgradeneeded=()=>open.result.createObjectStore('access')
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>resolve(open.result)
  })
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('access',mode)
      const result=operation(tx.objectStore('access'))
      tx.oncomplete=()=>resolve(result.result)
      tx.onabort=()=>reject(tx.error)
    })
  }finally{db.close()}
}

export async function rememberDevice(grant){
  if(!grant)return storage('readwrite',s=>s.delete('grant'))
  const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const bytes=new TextEncoder().encode(JSON.stringify(grant))
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes)
  await storage('readwrite',s=>s.put({key,iv,encrypted},'grant'))
}
export async function restoreDevice(){
  const record=await storage('readonly',s=>s.get('grant'))
  if(!record)return null
  const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:record.iv},record.key,record.encrypted)
  return JSON.parse(new TextDecoder().decode(data))
}

export function validModel(model){
  return model?.version===1&&model.vocab?.length>0&&model.rows?.length>0&&
    Array.isArray(model.vocab)&&Array.isArray(model.rows)&&Number.isFinite(model.threshold)&&
    Number.isFinite(model.margin)&&new Set(model.rows.map(row=>row[0])).size>=2&&
    model.rows.every(([name,index])=>typeof name==='string'&&Array.isArray(index)&&index.length>0&&
      index.every(i=>Number.isInteger(i)&&typeof model.vocab[i]==='string'))
}
