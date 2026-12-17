import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {encodeProgress,mergeProgress} from './progress.mjs'
import {hosted,installed,rememberDevice,request,restoreDevice,validModel} from './service.mjs'

export default function useServices(log,save){
  const model=useRef(null)
  const [source,setSource]=useState('Memeriksa model…')
  const [count,setCount]=useState(0)
  const [message,setMessage]=useState('')
  const [code,setCode]=useState(null)
  const [busy,setBusy]=useState(false)
  const token=useRef(null)
  const active=useRef(false)
  const session=useRef(0)
  const syncing=useRef(false)
  const latest=useRef(0)
  const words=encodeProgress(log)
  const current=useRef({log,save,words})
  useLayoutEffect(()=>{current.current={log,save,words}},[log,save,words])

  async function refreshModel(){
    try{
      const m=await request('model')
      if(!validModel(m))throw Error()
      model.current=m
      setSource('Model v'+m.version+' · '+m.rows.length+' contoh'+(installed?' dari server':''))
    }catch{
      setSource(model.current?'Mode luring · model di perangkat':'Model tidak tersedia · latihan dasar')
    }
  }

  function merge(bits){
    const state=current.current
    const combined=mergeProgress(state.log,bits)
    if(encodeProgress(combined)!==state.words)state.save(combined)
  }
  async function sync(){
    if(!active.current||syncing.current)return
    const id=session.current
    const words=current.current.words
    syncing.current=true
    try{
      const data=installed?await request('device/sync','POST',{token:token.current,words}):
        await request('progress','PATCH',{words})
      if(id!==session.current)return
      merge(data.words)
      latest.current=data.words
      setMessage('Tersinkron pukul '+new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}))
    }catch(error){
      if(id!==session.current)return
      if(error.status===401||error.status===409){
        clearSession()
        if(installed)await rememberDevice(null).catch(()=>{})
        setMessage('Koneksi perangkat berakhir. Pasangkan kembali untuk melanjutkan.')
      }else setMessage('Progres masih di perangkat. Akan dicoba lagi saat terhubung.')
    }finally{
      syncing.current=false
      if(id===session.current&&current.current.words!==words&&current.current.words!==latest.current)sync()
    }
  }

  function clearSession(){
    session.current++
    token.current=null
    active.current=false
    setCount(0)
    setCode(null)
  }

  async function checkLinks(){
    if(!hosted)return
    const id=session.current
    const {count:n}=await request('devices')
    if(id!==session.current||!Number.isInteger(n))return
    const wasActive=active.current
    setCount(n)
    active.current=n>0
    if(n>0)await sync()
    else if(wasActive)setMessage('Semua koneksi perangkat sudah berakhir.')
    return n
  }

  useEffect(()=>{
    if(installed){
      fetch('/api/model').then(r=>r.json()).then(local=>{
        if(!model.current&&validModel(local)){
          model.current=local
          setSource('Model bawaan · '+local.rows.length+' contoh')
        }
      }).catch(()=>{})
      restoreDevice().then(grant=>{
        if(!grant||session.current)return
        token.current=grant.token
        active.current=true
        setCount(1)
        sync()
      }).catch(()=>setMessage('Izin perangkat tidak terbaca. Pasangkan ulang.'))
    }else if(hosted)checkLinks().catch(()=>{})
    refreshModel()
    if(!installed&&!hosted)return
    const online=()=>{refreshModel();resume()}
    const resume=()=>{
      if(document.hidden)return
      if(hosted)checkLinks().catch(()=>{})
      else sync()
    }
    window.addEventListener('online',online)
    document.addEventListener('visibilitychange',resume)
    const timer=setInterval(resume,60000)
    return ()=>{
      clearInterval(timer)
      window.removeEventListener('online',online)
      document.removeEventListener('visibilitychange',resume)
    }
  },[])

  useEffect(()=>{
    if(!count||latest.current===words)return
    const timer=setTimeout(sync,500)
    return ()=>clearTimeout(timer)
  },[words,count])

  useEffect(()=>{
    if(!code)return
    const timer=setInterval(async()=>{
      if(Date.now()>=code.expiresAt)return setCode(null)
      const n=await checkLinks().catch(()=>null)
      if(n!==null&&n>code.before)setCode(null)
    },5000)
    return ()=>clearInterval(timer)
  },[code])

  async function perform(action,value){
    if(busy)return
    setBusy(true)
    try{
      if(action==='issue'){
        const before=await checkLinks()
        const pending=await request('devices','POST')
        setCode({...pending,before})
        setMessage('')
      }else if(action==='pair'){
        const grant=await request('device/pair','POST',{code:value})
        if(!/^[0-9a-f]{64}$/.test(grant.token))throw Error()
        try{await rememberDevice(grant)}catch(error){
          await request('device/unlink','POST',{token:grant.token}).catch(()=>{})
          throw error
        }
        session.current++
        token.current=grant.token
        active.current=true
        setCount(1)
        await sync()
      }else if(action==='unlink'||action==='delete'){
        if(installed){
          await request('device/unlink','POST',{token:token.current})
          await rememberDevice(null)
        }else await request(action==='delete'?'progress':'devices','DELETE')
        clearSession()
        setMessage(action==='delete'?'Cadangan dihapus. Perangkat dilepas.':'Koneksi dilepas. Progres lokal tetap ada.')
      }else if(action==='save'){
        if(await checkLinks())return
        await request('progress','PUT',{words:current.current.words})
        setMessage('Cadangan tersimpan.')
      }else if(action==='restore'){
        const data=await request('progress')
        if(data.words===null)return setMessage('Belum ada cadangan.')
        merge(data.words)
        setMessage('Progres sudah digabungkan.')
      }else{
        await refreshModel()
        if(hosted){
          if(!await checkLinks())setMessage('Akun pendamping terhubung. Belum ada perangkat aktif.')
        }else if(active.current)await sync()
        else setMessage('Masukkan kode dari web untuk menyinkronkan progres.')
      }
    }catch(error){
      setMessage(action==='pair'&&[400,401].includes(error.status)?
        'Kode salah, sudah digunakan, atau kedaluwarsa. Buat kode baru di web.':
        'Belum berhasil. Cek internet dan akun pendamping lalu coba lagi.')
    }finally{setBusy(false)}
  }
  return {model,source,count,message,code,busy,perform}
}
