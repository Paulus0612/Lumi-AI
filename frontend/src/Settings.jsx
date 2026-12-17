import {useEffect,useRef} from 'react'
import Icon from './Icon.jsx'
import {topics} from './brain.mjs'
import {previewLine} from './lesson.mjs'
import {styles,supportsMic} from './voiceConfig.js'

function VoicePicker({name,voice,config,change}){
  return <>
    <label className="field">Gaya suara {name}
      <select id="style" value={config.style} onChange={e=>change({style:e.target.value})}>
        {Object.keys(styles).map(s=><option key={s}>{s}</option>)}
      </select>
    </label>
    <label className="field">Suara bahasa Indonesia
      <select id="speaker" value={config.voiceURI} onChange={e=>change({voiceURI:e.target.value})}>
        <option value="">Lumi AI (bawaan)</option>
        {voice.voices.map(v=><option value={v.voiceURI} key={v.voiceURI}>{v.name}</option>)}
      </select>
    </label>
    <p>Gaya mengubah tinggi nada dan kecepatan. Suara tambahan mengikuti perangkat.</p>
    <button id="preview" onClick={()=>voice.preview(previewLine(name))}>
      <Icon name="sound"/> Dengar suara {name}</button>
    <p role="status">{voice.notice}</p>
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
  function toggle(key,label,disabled=false){
    return <label className="toggle">
      <input type="checkbox" id={key} checked={settings[key]} disabled={disabled}
        onChange={e=>update({[key]:e.target.checked})}/>{label}
    </label>
  }
  return <dialog id="settings" ref={dialog} aria-labelledby="title" onCancel={close}>
    <button className="round dismiss" aria-label="Tutup" onClick={close}><Icon name="x"/></button>
    <h2 id="title">{consent?'Izin pendamping':parent?'Untuk pendamping':'Suara '+name}</h2>
    {(consent||parent)&&<>
      <p>{name} akan mengajak anak bercakap-cakap dalam latihan singkat. Dampingi anak dan hindari menyebut informasi pribadi.</p>
      <p>Mikrofon mendengarkan otomatis setiap giliran. Layanan suara peramban bisa memproses audio secara daring. Lumi AI tidak menyimpan audio atau transkrip.</p>
      {!supportsMic&&<p role="status">Peramban ini belum mendukung input suara. Main dengan gambar atau teks, ya.</p>}
    </>}
    {consent&&<div className="consent">
      {supportsMic&&<button className="primary" id="approve" onClick={()=>begin(true)}><Icon name="mic"/> Saya izinkan untuk sesi ini</button>}
      <button id="manual" onClick={()=>begin(false)}>Main tanpa mikrofon</button>
    </div>}
    {parent&&<>
      {toggle('allow','Saya pendamping dan mengizinkan mikrofon untuk sesi ini.',!supportsMic)}
      {toggle('camera','Tampilkan kamera depan di layar ini selama sesi.')}
      <p>Kamera bersifat opsional. Video hanya tampil di perangkat ini tanpa dikirim atau direkam.</p>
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
      <button className="primary" id="close" onClick={close}>Selesai</button>
    </>}
  </dialog>
}
