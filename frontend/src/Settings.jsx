import {Fragment as ReactFragment,useEffect,useRef,useState} from 'react'
import {encodeProgress,mergeProgress} from './progress.mjs'
import {Account,ParentAccess} from './Auth.jsx'
import Icon from './Icon.jsx'
import {topics} from './brain.mjs'
import {previewLine} from './lesson.mjs'
import {styles,supportsMic} from './voiceConfig.js'

function VoicePicker({name,voice,config,change}){
  return <>
    <label className="field">Gaya suara {name}
      <select id="style" value={config.style} onChange={e=>{
        const style=e.target.value
        const next={...config,style}
        change(next)
        voice.preview(previewLine(name),null,next)
      }}>
        {Object.keys(styles).map(s=><option key={s}>{s}</option>)}
      </select>
    </label>
    <label className="field">Suara bahasa Indonesia
      <select id="speaker" disabled={config.style==='Robot'} value={config.style==='Robot'?'':config.voiceURI} onChange={e=>change({voiceURI:e.target.value})}>
        <option value="">Lumi AI (bawaan)</option>
        {voice.voices.map(v=><option value={v.voiceURI} key={v.voiceURI}>{v.name}</option>)}
      </select>
    </label>
    <p>Saat giliranmu, bilang “suara robot” atau “suara lembut”. Robot memakai klip bawaan. Suara lain tersedia sesuai perangkat.</p>
    <button id="preview" onClick={()=>voice.preview(previewLine(name))}>
      <Icon name="sound"/> Dengar suara {name}</button>
    <p role="status">{voice.notice}</p>
  </>
}

function CloudProgress({log,save}){
  const [status,setStatus]=useState('')
  const [busy,setBusy]=useState(false)
  async function sync(method){
    if(method==='PUT'&&!confirm('Ganti cadangan di akun ini dengan progres di perangkat ini?'))return
    if(method==='DELETE'&&!confirm('Hapus cadangan dari akun ini? Progres perangkat tetap ada.'))return
    setBusy(true)
    try{
      const options={method,cache:'no-store'}
      if(method==='PUT'){
        options.headers={'Content-Type':'application/json'}
        options.body=JSON.stringify({words:encodeProgress(log)})
      }
      const res=await fetch('/api/progress',options)
      if(!res.ok)throw Error()
      const data=await res.json()
      if(method==='GET'){
        if(data.words===null)return setStatus('Belum ada cadangan di akun ini.')
        save(mergeProgress(log,data.words))
        setStatus('Progres sudah digabungkan.')
      }else setStatus(method==='PUT'?'Cadangan tersimpan.':'Cadangan terhapus.')
    }catch{setStatus('Cadangan tidak tersedia. Periksa koneksi dan akun pendamping.')}
    finally{setBusy(false)}
  }
  return <>
    <h3>Cadangan akun</h3>
    <p>Opsional. Simpan hanya penanda kata yang sudah cocok ke akun pendamping. Progres perangkat tetap terpisah.</p>
    <div className="backup">{Object.entries({PUT:'Simpan',GET:'Pulihkan',DELETE:'Hapus cadangan'}).map(([method,label])=>
      <button key={method} disabled={busy} onClick={()=>sync(method)}>{label}</button>)}</div>
    <p role="status">{status}</p>
  </>
}

function Progress({log,save}){
  return <>
    <h3>Aktivitas di perangkat ini</h3>
    <p>Kata berbeda yang dicocokkan lewat suara, teks, atau gambar.</p>
    <div id="stats">{Object.entries(topics).map(([name,rows])=>{
      const n=log[name]?.length||0
      return <label key={name}>{name} {n}/{rows.length}<progress max={rows.length} value={n}/></label>
    })}</div>
    <button id="clear" onClick={()=>{if(confirm('Hapus seluruh progres di perangkat ini?'))save({})}}>Hapus progres</button>
    {import.meta.env.MODE==='hosted'&&<CloudProgress {...{log,save}}/>}
  </>
}

export default function Settings({kind,close,begin,update,settings,config,change,voice,name,log,save}){
  const dialog=useRef(null)
  useEffect(()=>{
    const el=dialog.current
    el.showModal()
    return ()=>el.close()
  },[])
  const consent=kind==='consent'
  const parent=kind==='parent'
  const Access=parent&&import.meta.env.MODE==='packaged'?ParentAccess:ReactFragment
  function toggle(key,label,disabled=false){
    return <label className="toggle">
      <input type="checkbox" id={key} checked={settings[key]} disabled={disabled}
        onChange={e=>update({[key]:e.target.checked})}/>{label}
    </label>
  }
  return <dialog id="settings" ref={dialog} aria-labelledby="title" onCancel={close}>
    <button className="round dismiss" aria-label="Tutup" onClick={close}><Icon name="x"/></button>
    <h2 id="title">{consent?'Izin pendamping':parent?'Untuk pendamping':'Suara '+name}</h2>
    <Access>
    {parent&&import.meta.env.MODE==='hosted'&&<Account/>}
    {(consent||parent)&&<>
      <p>{name} akan menanyakan nama panggilan untuk sesi ini. Sebut satu kata atau katakan “lewati”. Nama tidak masuk ke cadangan.</p>
      <p>Mikrofon mendengarkan otomatis setiap giliran. Layanan suara perangkat bisa memproses audio secara daring. Lumi AI tidak menyimpan audio atau transkrip.</p>
      {!supportsMic&&<p role="status">Peramban ini belum mendukung input suara. Main dengan gambar atau teks, ya.</p>}
    </>}
    {consent&&<>
      {toggle('camera','Tampilkan kamera depan di perangkat ini saja.')}
      <div className="consent">
      {supportsMic&&<button className="primary" id="approve" onClick={()=>begin(true)}><Icon name="mic"/> Saya izinkan untuk sesi ini</button>}
      <button id="manual" onClick={()=>begin(false)}>Main tanpa mikrofon</button>
    </div></>}
    {parent&&<>
      {toggle('allow','Saya pendamping dan mengizinkan mikrofon untuk sesi ini.',!supportsMic)}
      {toggle('camera','Tampilkan kamera depan di layar ini selama sesi.')}
      <p>Kamera bersifat opsional. Video hanya tampil di perangkat ini tanpa dikirim atau direkam.</p>
      <p>Coba katakan “ngobrol”, “siapa kamu”, “ayo lompat”, “ganti ke Bimo”, “bantu aku”, “ulangi”, atau “keluar”.</p>
      {toggle('chat','Tanya apa yang anak sukai setelah menebak.')}
      <label className="field">Tempat belajar
        <select id="mode" value={settings.mode} onChange={e=>update({mode:e.target.value})}>
          <option>Di rumah</option><option>Di TK</option>
        </select>
      </label>
      <label className="field">Durasi sesi berikutnya
        <select id="duration" value={settings.duration} onChange={e=>update({duration:Number(e.target.value)})}>
          {[3,5,10].map(n=><option key={n} value={n}>{n} menit</option>)}
        </select>
      </label>
      <h3>Suara {name}</h3>
    </>}
    {!consent&&<>
      {toggle('sound','Bacakan jawaban '+name)}
      <VoicePicker {...{name,voice,config,change}}/>
      {parent&&<Progress {...{log,save}}/>}
      {parent&&import.meta.env.MODE==='hosted'&&<>
        <h3>Unduh aplikasi uji</h3>
        <p>Untuk Android 8 ke atas atau Windows dengan Chrome atau Edge. Aplikasi menyimpan progres di perangkat ini.</p>
        <div className="account">
          <a href="/unduh/Lumi-AI-Android.apk" download>Android · APK</a>
          <a href="/unduh/Lumi-AI-Windows.exe" download>Windows · EXE</a>
        </div>
      </>}
      <button className="primary" id="close" onClick={close}>Selesai</button>
    </>}
    </Access>
  </dialog>
}
