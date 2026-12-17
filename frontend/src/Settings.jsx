import {Fragment as ReactFragment,useEffect,useRef,useState} from 'react'
import {installed,hosted,webAddress} from './service.mjs'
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

function Connection({services}){
  const {source,code,count,message,busy,perform}=services
  const [value,setValue]=useState('')
  const connected=count>0
  const normalized=value.replace(/[ -]/g,'').toUpperCase()
  const valid=/^[A-HJ-NP-Z2-9]{12}$/.test(normalized)
  function button(action,label,confirmation){
    return <button type="button" id={'cloud-'+action} disabled={busy} onClick={()=>{
      if(!confirmation||confirm(confirmation))perform(action)
    }}>{label}</button>
  }
  return <section className="connection" id="perangkat">
    <h3>Hubungkan perangkat</h3>
    <p className="service-info">Lumi AI 2.2.0 · {source}</p>
    <strong>{connected?(installed?'Terhubung ke akun pendamping':count+' perangkat terhubung'):'Belum ada perangkat terhubung'}</strong>
    <p>Setelah terhubung, progres kata dari web dan aplikasi digabung otomatis di akun pendamping. Nama, suara dan PIN tidak ikut dikirim.</p>
    {installed&&!connected&&<>
      <p>Buka <a href={webAddress} target={window.LumiAndroid?'_self':'_blank'} rel="noopener noreferrer">web Lumi AI</a> dengan akun pendamping. Di menu Pendamping, pilih <b>Buat kode</b>.</p>
      <form onSubmit={e=>{
        e.preventDefault()
        if(valid&&!busy){perform('pair',normalized);setValue('')}
      }}>
        <label>Kode dari web
          <input id="pair-code" value={value} spellCheck={false} autoComplete="off"
            autoCapitalize="characters" placeholder="XXXX-XXXX-XXXX" maxLength={16}
            onChange={e=>setValue(e.target.value.toUpperCase())}/>
        </label>
        <button id="cloud-pair" disabled={busy||!valid}>Hubungkan dan gabungkan progres</button>
      </form>
    </>}
    {hosted&&<>
      {code&&<div className="pairing">
        <output id="device-code">{code.code.match(/.{4}/g).join('-')}</output>
        Masukkan di menu Pendamping pada satu perangkat tepercaya. Berlaku 5 menit. Rahasiakan kode ini.
      </div>}
      {button('issue',code?'Buat kode baru':'Buat kode')}
    </>}
    <div className="backup">
      {button('check',connected?'Sinkronkan sekarang':'Periksa koneksi')}
      {(connected||code)&&button('unlink',installed?'Lepas perangkat':'Cabut semua akses',
        installed?'Putuskan sinkronisasi perangkat ini? Progres lokal tetap ada.':'Cabut akses semua perangkat dan batalkan kode aktif?')}
    </div>
    {hosted&&<>
      <h3>Cadangan akun</h3>
      <div className="backup">
        {!connected&&button('save','Simpan','Ganti cadangan dengan progres perangkat ini?')}
        {button('restore','Pulihkan')}
        {button('delete','Hapus cadangan','Hapus cadangan dan cabut semua koneksi perangkat? Progres lokal tetap ada.')}
      </div>
    </>}
    <p role="status" id="cloud-status">{busy?'Menghubungkan…':message}</p>
  </section>
}

function Progress({log,save,services}){
  return <>
    <h3>Aktivitas di perangkat ini</h3>
    <p>Kata berbeda yang dicocokkan lewat suara, teks, atau gambar.</p>
    <div id="stats">{Object.entries(topics).map(([name,rows])=>{
      const n=log[name]?.length||0
      return <label key={name}>{name} {n}/{rows.length}<progress max={rows.length} value={n}/></label>
    })}</div>
    {!services.count&&<button id="clear" onClick={()=>{if(confirm('Hapus seluruh progres di perangkat ini?'))save({})}}>Hapus progres</button>}
    {services.count>0&&<p>Lepas koneksi dahulu jika ingin menghapus progres lokal.</p>}
  </>
}

export default function Settings({kind,close,begin,update,settings,config,change,voice,name,log,save,services}){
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
    {parent&&hosted&&<Account/>}
    {parent&&(installed||hosted)&&<Connection services={services}/>}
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
      {parent&&<Progress {...{log,save,services}}/>}
      {parent&&import.meta.env.MODE==='hosted'&&<>
        <h3>Unduh versi 2.2.0</h3>
        <p>Untuk Android 8 ke atas atau Windows dengan Chrome atau Edge. Hubungkan aplikasi memakai kode di atas agar progres ikut tersinkron.</p>
        <div className="account">
          <a href="/unduh/Lumi-AI-Android.apk" download>Android · APK</a>
          <a href="/unduh/Lumi-AI-Windows.exe" download>Windows · EXE</a>
          <a href="/unduh/SHA256SUMS.txt" download>SHA-256</a>
        </div>
      </>}
      <button className="primary" id="close" onClick={close}>Selesai</button>
    </>}
    </Access>
  </dialog>
}
