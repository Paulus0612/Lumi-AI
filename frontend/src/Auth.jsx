import {useEffect,useState} from 'react'
import './auth.css'

const key='lumi.guardian.v1'
const encode=bytes=>btoa(String.fromCharCode(...bytes))
async function derive(pin,salt){
  const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits'])
  const bits=await crypto.subtle.deriveBits({
    name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:new TextEncoder().encode(salt)
  },material,256)
  return encode(new Uint8Array(bits))
}

function PinForm({onSuccess,change=false}){
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [creating]=useState(()=>{
    try{return !localStorage.getItem(key)}catch{return false}
  })
  async function submit(e){
    e.preventDefault()
    if(busy)return
    const form=e.currentTarget
    const data=new FormData(form)
    setBusy(true)
    setMessage('')
    try{
      const account=JSON.parse(localStorage.getItem(key))
      if(creating&&account)throw Error()
      if(!creating){
        if(account.until>Date.now())return setMessage('Tunggu sebentar sebelum mencoba lagi.')
        const signature=await derive(data.get('pin'),account.salt)
        if(signature!==account.signature){
          const failures=(account.failures||0)+1
          const until=failures>=5?Date.now()+30000:0
          localStorage.setItem(key,JSON.stringify({...account,failures,until}))
          form.reset()
          return setMessage(until?'PIN belum cocok. Coba lagi dalam 30 detik.':'PIN belum cocok. Coba lagi.')
        }
      }
      if(creating||change){
        if(data.get('newPin')!==data.get('confirm'))return setMessage('Kedua PIN baru harus sama.')
        const salt=encode(crypto.getRandomValues(new Uint8Array(16)))
        const signature=await derive(data.get('newPin'),salt)
        localStorage.setItem(key,JSON.stringify({salt,signature}))
      }else localStorage.setItem(key,JSON.stringify({salt:account.salt,signature:account.signature}))
      form.reset()
      onSuccess()
    }catch{setMessage('PIN tidak dapat diperiksa. Pastikan penyimpanan aplikasi aktif.')}
    finally{setBusy(false)}
  }
  const field=(name,label)=><label>{label}
    <input name={name} type="password" inputMode="numeric" pattern="[0-9]{6}" required
      minLength={6} maxLength={6} autoComplete={name==='pin'?'current-password':'new-password'}/>
  </label>
  return <form className="pin" onSubmit={submit}>
    <h2>{creating?'Buat PIN pendamping':change?'Ubah PIN':'Masuk sebagai pendamping'}</h2>
    {!change&&<p>{creating?'Buat PIN 6 angka untuk membuka pengaturan pendamping di perangkat ini. Simpan PIN di tempat aman.':'Masukkan PIN 6 angka untuk membuka pengaturan.'}</p>}
    {!creating&&field('pin',change?'PIN lama':'PIN pendamping')}
    {(creating||change)&&<>{field('newPin','PIN baru')}{field('confirm','Ulangi PIN')}</>}
    {message&&<p role="alert">{message}</p>}
    <button className="primary" disabled={busy}>{busy?'Sebentar…':creating?'Buat PIN dan masuk':change?'Simpan PIN':'Masuk'}</button>
  </form>
}

export function ParentAccess({children}){
  const [unlocked,setUnlocked]=useState(false)
  if(!unlocked)return <PinForm onSuccess={()=>setUnlocked(true)}/>
  return <><Account lock={()=>setUnlocked(false)}/>{children}</>
}

export function Account({lock}){
  const [changing,setChanging]=useState(false)
  const [status,setStatus]=useState('loading')
  useEffect(()=>{
    if(import.meta.env.MODE!=='hosted')return
    const controller=new AbortController()
    fetch('/api/account',{signal:controller.signal,cache:'no-store'})
      .then(r=>r.json()).then(data=>setStatus(data.signedIn?'active':'login'))
      .catch(()=>{if(!controller.signal.aborted)setStatus('offline')})
    return ()=>controller.abort()
  },[])
  if(lock)return <section className="account">
    <button onClick={lock}>Kunci pengaturan</button>
    <button onClick={()=>setChanging(!changing)}>{changing?'Batal':'Ubah PIN'}</button>
    {changing&&<PinForm change onSuccess={()=>{setChanging(false);setStatus('changed')}}/>}
    {!changing&&status==='changed'&&<span role="status">PIN sudah diubah.</span>}
  </section>
  if(import.meta.env.MODE!=='hosted')return null
  return <section className="account">
    {status==='active'?<>Akun ChatGPT aktif<a href="/signout-with-chatgpt" target="_top">Keluar akun</a></>:
      status==='login'?<a href="/signin-with-chatgpt?return_to=/" target="_top">Masuk dengan ChatGPT</a>:
      status==='offline'?'Akun tidak dapat diperiksa saat luring.':'Memeriksa akun…'}
  </section>
}
