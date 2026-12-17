import {useEffect,useRef,useState} from 'react'
import {topics,reply,command} from './brain.mjs'
import {classify} from './intent.mjs'
import {question,respond,prioritize} from './dialogue.mjs'
import useVoice from './useVoice.js'

const key='lumi.progress.v1'
function restore(){
  try{
    const data=JSON.parse(localStorage.getItem(key))
    return Object.fromEntries(Object.keys(topics).map(k=>[k,Array.isArray(data?.[k])?data[k]:[]]))
  }catch{return {}}
}
function shuffle(list){
  const a=[...list]
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
function createDeck(topic,seen){
  const rows=topics[topic]
  return prioritize(shuffle(rows),seen).slice(0,5).map(card=>({
    card,choices:shuffle([card,...shuffle(rows.filter(r=>r!==card)).slice(0,2)])
  }))
}
function Home({start,mode,setMode,chat,setChat,voice}){
  return <section id="home">
    <div className="hero">
      <img src="/lumi.svg" alt="Lumi, kelinci putih"/>
      <div><small>Teman bicara si kecil</small><h1>Halo, aku Lumi!</h1>
        <p>Yuk, bermain tebak gambar dan belajar bicara bersama.</p>
        <button id="hello" onClick={()=>voice.speak('Halo, aku Lumi! Aku teman belajar berbasis AI. Yuk, belajar bicara bersama!')}>Dengar suara Lumi ♫</button>
        <small role="status">{voice.notice}</small>
      </div>
    </div>
    <div className="row"><h2>Pilih permainan</h2>
      <select id="mode" aria-label="Tempat belajar" value={mode} onChange={e=>setMode(e.target.value)}>
        <option>Di rumah</option><option>Di TK</option>
      </select>
    </div>
    <label className="chat"><input id="chat" type="checkbox" checked={chat} onChange={e=>setChat(e.target.checked)}/> Tambahkan obrolan setelah menebak</label>
    <div id="topics">{Object.entries(topics).map(([name,rows])=>
      <button key={name} onClick={()=>start(name)}><span>{rows[0][0]}</span>{name}<small>{rows.length} kata</small></button>
    )}</div>
    <p className="note">Bermainlah bersama orang tua atau guru. Satu sesi berisi 5 gambar.</p>
  </section>
}
function Parent({dialog,allow,setAllow,sound,setSound,duration,setDuration,log,save}){
  return <dialog id="settings" ref={dialog} aria-labelledby="title">
    <h2 id="title">Untuk pendamping</h2>
    <p>Dampingi anak selama bermain. Hindari menyebutkan informasi pribadi. Lumi hanya mengenali jawaban latihan dan tidak menilai kemampuan bicara anak.</p>
    <label><input type="checkbox" id="allow" checked={allow} onChange={e=>setAllow(e.target.checked)}/> Saya pendamping dan mengizinkan mikrofon untuk sesi ini.</label>
    <p>Layanan suara peramban dapat memproses audio secara daring. Gunakan gambar jika tidak setuju. Aplikasi tidak menyimpan audio atau transkrip.</p>
    <label><input type="checkbox" id="sound" checked={sound} onChange={e=>setSound(e.target.checked)}/> Suara Lumi</label>
    <label>Durasi sesi berikutnya <select id="duration" value={duration} onChange={e=>setDuration(Number(e.target.value))}>
      {[3,5,10].map(n=><option key={n}>{n}</option>)}</select> menit</label>
    <h3>Aktivitas di perangkat ini</h3>
    <p>Kata berbeda yang dicocokkan lewat suara, teks, atau gambar.</p>
    <div id="stats"><div id="bars">{Object.entries(topics).map(([name,rows])=>{
      const n=log[name]?.length||0
      return <label key={name}>{name} {n}/{rows.length}<progress max={rows.length} value={n}/></label>
    })}</div></div>
    <button id="clear" onClick={()=>{if(confirm('Hapus seluruh progres di perangkat ini?'))save({})}}>Hapus progres</button>{' '}
    <button id="close" className="primary" onClick={()=>dialog.current.close()}>Selesai</button>
  </dialog>
}

export default function App(){
  const [mode,setMode]=useState('Di rumah')
  const [chat,setChat]=useState(false)
  const [sound,setSound]=useState(true)
  const [allow,setAllow]=useState(false)
  const [duration,setDuration]=useState(5)
  const [log,setLog]=useState(restore)
  const [error,setError]=useState('')
  const [game,setGame]=useState(null)
  const [left,setLeft]=useState(0)
  const [input,setInput]=useState('')
  const model=useRef(null)
  const dialog=useRef(null)
  const voice=useVoice(sound)
  const team=mode==='Di TK'
  const current=game?.deck[game.index]
  const done=game?.stage==='done'
  const answered=game?.stage==='answered'

  useEffect(()=>{
    fetch('/api/model').then(r=>r.json()).then(m=>{
      if(m.version===1 && m.rows?.length && m.vocab?.length)model.current=m
    }).catch(()=>{})
    const reset=()=>setAllow(false)
    window.addEventListener('pagehide',reset)
    return ()=>window.removeEventListener('pagehide',reset)
  },[])

  useEffect(()=>{
    if(!game||done)return
    const timer=setInterval(()=>{
      const seconds=Math.ceil((game.deadline-Date.now())/1000)
      setLeft(seconds)
      if(seconds<=0){
        clearInterval(timer)
        finish(true)
      }
    },500)
    return ()=>clearInterval(timer)
  },[game?.deadline,done,sound])

  function save(data){
    setLog(data)
    try{localStorage.setItem(key,JSON.stringify(data));setError('')}
    catch{setError('Progres hanya berlaku sampai halaman ditutup.')}
  }
  function parent(){
    voice.stop()
    dialog.current.showModal()
  }
  function home(){
    voice.stop()
    setAllow(false)
    setGame(null)
    setInput('')
  }
  function show(patch,line){
    setGame(prev=>({...prev,...patch,line}))
    voice.speak(line)
  }
  function finish(timeout){
    setAllow(false)
    show({stage:'done',timeout},timeout?'Yuk, istirahat dulu. Coba cari benda di sekitarmu bersama pendamping.':
      'Hore, lima gambar selesai! Yuk, ceritakan gambar favoritmu kepada '+(team?'temanmu.':'keluargamu.'))
  }
  function turn(session,index){
    setInput('')
    const intro=index&&team?'Giliran teman berikutnya. ':''
    show({...session,index,stage:'guess',misses:0,timeout:false},intro+'Ini '+session.topic.toLowerCase()+' apa?')
  }
  function start(topic){
    setLeft(duration*60)
    turn({topic,deck:createDeck(topic,log[topic]||[]),deadline:Date.now()+duration*60000},0)
  }
  function next(){
    if(done)return home()
    if(game.index===game.deck.length-1)return finish(false)
    turn(game,game.index+1)
  }
  function hint(){
    const [,word,clue]=current.card
    show({},game.stage==='chat'?'Pilih yang kamu rasakan. '+question(game.topic,word).text:
      clue+' Ini '+word+'. Yuk, coba ucapkan '+word+'.')
  }
  function answer(value){
    if(done||answered)return
    setInput('')
    const {topic,stage,misses}=game
    const word=current.card[1]
    const follow=question(topic,word)
    if(stage==='chat'){
      const line=respond(value,follow.noun)
      if(line)return show({stage:'answered'},line)
    }
    const action=command(value)||(model.current && classify(model.current,value))
    if(action==='stop')return home()
    if(action==='repeat')return voice.speak(game.line)
    if(action==='help')return hint()
    if(stage==='chat')return show({},'Kamu bisa pilih suka, tidak suka, atau belum tahu.')
    const result=reply(topic,current.card,value)
    if(!result.ok)return misses>=1?hint():show({misses:misses+1},result.text)
    save({...log,[topic]:[...new Set([...(log[topic]||[]),word])]})
    show({stage:chat?'chat':'answered'},result.text+(chat?' '+follow.text:''))
  }
  return <div className={voice.state}>
    <header><strong><img src="/lumi.svg" alt=""/>Lumi AI</strong><button id="parent" onClick={parent}>Pendamping</button></header>
    <main>
      {error&&<p role="alert">{error}</p>}
      {!game?<Home {...{start,mode,setMode,chat,setChat,voice}}/>:
      <section id="game">
        <div className="row"><button id="back" onClick={home}>‹ Beranda</button>
          <b id="progress">{game.topic} · {game.index+1}/5</b>
          <button id="again" onClick={()=>voice.speak(game.line)}>Ulangi ↻</button></div>
        {!done&&<div id="clock">{Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</div>}
        <div className="stage"><img alt="Lumi" src="/lumi.svg"/><div id="picture">{done?(game.timeout?'🌤️':'🌟'):current.card[0]}</div></div>
        <h2 aria-live="polite" id="prompt">{game.line}</h2>
        {!done&&!answered&&<div id="options">
          {game.stage==='chat'?question(game.topic,current.card[1]).options.map(label=>
            <button key={label} onClick={()=>answer(label)}>{label}</button>):
            current.choices.map(([icon,label])=><button key={label} onClick={()=>answer(label)}>{icon} {label}</button>)}
        </div>}
        <p id="status" role="status">{voice.notice}</p>
        {done||answered?<button id="next" className="primary" onClick={next}>
          {done?'Kembali ke beranda':game.index===4?'Selesai ✓':team?'Giliran teman →':'Lanjut →'}</button>:
        <>
          <div className="actions">
            <button id="mic" className="primary" onClick={()=>allow?voice.listen(answer):parent()}>{voice.state==='listening'?'Berhenti':'Bicara'}</button>
            <button id="hint" onClick={hint}>Bantu aku</button>
          </div>
          <form id="typing" onSubmit={e=>{e.preventDefault();answer(input)}}>
            <input value={input} onChange={e=>setInput(e.target.value)} maxLength={100} required placeholder="Atau ketik jawaban…" aria-label="Jawaban" autoComplete="off"/>
            <button>Kirim</button>
          </form>
        </>}
      </section>}
    </main>
    <Parent {...{dialog,allow,setAllow,sound,setSound,duration,setDuration,log,save}}/>
  </div>
}
