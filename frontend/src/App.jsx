import {useEffect,useEffectEvent,useRef,useState} from 'react'
import {topics} from './brain.mjs'
import {question} from './dialogue.mjs'
import {friends,friendFrom,previewLine,welcome,advance,answerTurn,finish} from './lesson.mjs'
import {styles,supportsMic} from './voiceConfig.js'
import useVoice from './useVoice.js'
import Character from './Character.jsx'
import Landscape from './Landscape.jsx'
import Settings from './Settings.jsx'
import Icon from './Icon.jsx'

const progressKey='lumi.progress.v1'
const voiceKey='lumi.voices.v1'
function restore(key){
  try{return JSON.parse(localStorage.getItem(key))||{}}
  catch{return {}}
}
function loadProgress(){
  const data=restore(progressKey)
  return Object.fromEntries(Object.keys(topics).map(k=>[k,Array.isArray(data[k])?data[k]:[]]))
}
function Home({name,choose,begin,voice}){
  return <section id="home">
    <div className="welcome">
      <h1>Halo, aku <span>{name}!</span></h1>
      <p>Yuk, pilih teman belajarmu!</p>
    </div>
    <div className="friends" role="group" aria-label="Pilih teman belajar">
      {Object.keys(friends).map(friend=>{
        const selected=friend===name
        return <button key={friend} className="friend" aria-pressed={selected} onClick={()=>choose(friend)}>
          <Character name={friend} mood={selected?voice.state:'idle'} wave={selected} mouth={selected?voice.mouth:null}/>
          <span className="tag">{selected&&<Icon name="check" size={20}/>}{friend}</span>
        </button>
      })}
    </div>
    <div className="start-area">
      <button className="primary" id="start" onClick={begin}><Icon name="video" size={30}/> Mulai Belajar</button>
      <p role="status">{voice.notice||(supportsMic?<><Icon name="mic" size={19}/> Cukup jawab dengan suara</>:'Ketuk gambar untuk menjawab')}</p>
    </div>
  </section>
}

function SelfView(){
  const video=useRef(null)
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    let closed=false
    const el=video.current
    const stop=stream=>stream?.getTracks().forEach(track=>track.stop())
    async function start(){
      try{
        const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false})
        if(closed)stop(stream)
        else el.srcObject=stream
      }catch{if(!closed)setFailed(true)}
    }
    start()
    return ()=>{
      closed=true
      stop(el.srcObject)
      el.srcObject=null
    }
  },[])
  return failed?<span className="self" role="status">Kamera tidak tersedia</span>:
    <video className="self" ref={video} autoPlay muted playsInline aria-label="Kamera saya"/>
}

function Choices({game,answer,manual}){
  if(game.stage==='topic')return <div id="topics">
    {['Hewan','Buah','Warna'].map(topic=><button key={topic} onClick={()=>answer(topic)}>
      <span>{topic==='Warna'?'🎨':topics[topic][0][0]}</span>{topic}</button>)}
  </div>
  if(!manual)return null
  const current=game.deck[game.index]
  return <>
    <div id="options">
      {game.stage==='chat'?question(game.topic,current.card[1]).options.map(label=>
        <button key={label} onClick={()=>answer(label)}>{label}</button>):
        current.choices.map(([icon,label])=><button key={label} onClick={()=>answer(label)}>{icon} {label}</button>)}
    </div>
    <form id="typing" onSubmit={e=>{e.preventDefault();answer(e.target.elements.answer.value)}}>
      <input name="answer" maxLength={100} required placeholder="Ketik jawaban…" aria-label="Jawaban" autoComplete="off"/>
      <button>Kirim</button>
    </form>
  </>
}

function Call({game,name,voice,mic,issue,answer,next,home,toggleMic,showCamera,interrupted,resume}){
  const [options,setOptions]=useState(false)
  const done=game.stage==='done'
  const answered=game.stage==='answered'
  const listening=voice.state==='listening'
  const speaking=voice.state==='speaking'
  const current=game.deck?.[game.index]
  const pick=game.stage==='topic'
  const manual=options||!mic
  let status=mic?'Tunggu sebentar…':'Pilih jawabanmu'
  if(speaking)status=name+' sedang bicara'
  if(listening)status='Giliranmu bicara!'
  if(answered&&!speaking)status='Hebat!'
  return <section id="game" aria-label={'Panggilan dengan '+name}>
    <div className="call-scene">
      <Character name={name} mood={voice.state} wave={pick||done||answered||game.stage==='chat'} mouth={voice.mouth}/>
      {current&&<div key={current.card[1]} id="picture">{current.card[0]}</div>}
      {showCamera&&<SelfView/>}
    </div>
    <div className="speech">
      <h2 aria-live="polite" id="prompt">{game.line}</h2>
      {!done&&<div className={'signal '+voice.state} role="status">
        <span className="meter" aria-hidden="true"><i/><i/><i/><i/><i/></span>
        {interrupted?'Panggilan dijeda':status}
      </div>}
    </div>
    {(issue||voice.notice)&&<p className="notice" role="alert">{issue||voice.notice}</p>}
    {done?<button id="next" className="primary" onClick={home}>Kembali ke beranda</button>:<>
      {interrupted?<button className="primary" id="resume" onClick={resume}>Lanjut belajar</button>:
        answered?(!mic&&<button id="next" className="primary" onClick={next}>
          {game.index===4?'Selesai':'Lanjut'} <Icon name="arrow"/></button>):
        <Choices key={game.line} {...{game,answer,manual}}/>}
      <div className="actions">
        {!interrupted&&<>
          {supportsMic&&<button id="mic" aria-pressed={mic} onClick={toggleMic}>
            <Icon name={mic?'mic':'muted'}/>{mic?'Bisukan':'Bicara'}</button>}
          <button id="again" onClick={()=>answer('ulangi')}><Icon name="again"/>Ulangi</button>
          {current&&!answered&&<>
            <button id="hint" onClick={()=>answer('bantu aku')}><Icon name="hint"/>Bantuan</button>
            {mic&&<button aria-pressed={options} onClick={()=>setOptions(!options)}><Icon name="hand"/>Pilihan</button>}
          </>}
        </>}
        <button id="back" onClick={home}><Icon name="hangup" size={27}/>Keluar</button>
      </div>
    </>}
  </section>
}

const defaults={duration:5,sound:true,allow:false,camera:false,mode:'Di rumah',chat:true}
export default function App(){
  const [name,setName]=useState('Lumi')
  const [settings,setSettings]=useState(defaults)
  const [log,setLog]=useState(loadProgress)
  const [preferences,setPreferences]=useState(()=>restore(voiceKey))
  const [error,setError]=useState('')
  const [game,setGame]=useState(null)
  const [deadline,setDeadline]=useState(0)
  const [left,setLeft]=useState(0)
  const [modal,setModal]=useState('')
  const [interrupted,setInterrupted]=useState(false)
  const [mic,setMic]=useState(false)
  const [issue,setIssue]=useState('')
  const model=useRef(null)
  const {duration,sound,allow,camera,chat,mode}=settings
  const team=mode==='Di TK'
  const done=game?.stage==='done'
  const paused=Boolean(modal)||interrupted
  const preference=preferences[name]
  const config={
    style:styles[preference?.style]?preference.style:friends[name].style,
    voiceURI:preference?.voiceURI||''
  }
  const voice=useVoice({game,paused,mic,sound,...config,onAnswer:answer,onNext:next,
    onFailure:message=>{setMic(false);setIssue(message)}})

  const hide=useEffectEvent(()=>{
    voice.stop()
    if(game&&!done)setInterrupted(true)
  })
  useEffect(()=>{
    fetch('/api/model').then(r=>r.json()).then(m=>{
      if(m.version===1&&m.rows?.length&&m.vocab?.length)model.current=m
    }).catch(()=>{})
    const visibility=()=>{if(document.hidden)hide()}
    const leave=()=>{hide();resetMedia()}
    document.addEventListener('visibilitychange',visibility)
    window.addEventListener('pagehide',leave)
    return ()=>{
      document.removeEventListener('visibilitychange',visibility)
      window.removeEventListener('pagehide',leave)
    }
  },[])

  useEffect(()=>{
    if(!deadline)return
    const timer=setInterval(()=>{
      const seconds=Math.ceil((deadline-Date.now())/1000)
      setLeft(Math.max(0,seconds))
      if(seconds<=0){
        clearInterval(timer)
        end(finish(true))
      }
    },500)
    return ()=>clearInterval(timer)
  },[deadline])

  function save(key,data){
    if(key===progressKey)setLog(data)
    else setPreferences(data)
    try{localStorage.setItem(key,JSON.stringify(data));setError('')}
    catch{setError('Perubahan hanya berlaku sampai halaman ditutup.')}
  }
  function update(patch){
    setSettings(prev=>({...prev,...patch}))
    if('allow' in patch){setMic(patch.allow);setIssue('')}
  }
  function resetMedia(){
    update({allow:false,camera:false})
  }
  function open(kind){
    voice.stop()
    setModal(kind)
  }
  function choose(friend){
    voice.stop()
    setName(friend)
    if(sound){
      const pref=preferences[friend]
      voice.preview(previewLine(friend),null,
        {style:pref?.style||friends[friend].style,voiceURI:pref?.voiceURI})
    }
  }
  function begin(approved){
    open('')
    update({allow:approved})
    if(!game){
      setLeft(duration*60)
      setDeadline(Date.now()+duration*60000)
      setGame(welcome(name))
    }
  }
  function toggleMic(){
    if(!allow)return open('consent')
    setIssue('')
    setMic(!mic)
  }
  function end(result){
    voice.stop()
    resetMedia()
    setDeadline(0)
    setGame(result)
    if(!result)setInterrupted(false)
  }
  function next(){
    const result=advance(game,team)
    if(result.stage==='done')return end(result)
    setGame(result)
  }
  function answer(value){
    if(!game||done||paused)return
    if(game.stage==='answered')return setGame({...game})
    if(game.stage==='topic'){
      const friend=friendFrom(value)
      if(friend){
        setName(friend)
        return setGame(welcome(friend))
      }
    }
    const result=answerTurn(game,value,{name,log,chat,team,model:model.current})
    if(!result||result.stage==='done')return end(result)
    if(game.stage==='guess'&&['chat','answered'].includes(result.stage)){
      const {topic,deck,index}=game
      save(progressKey,{...log,[topic]:[...new Set([...(log[topic]||[]),deck[index].card[1]])]})
    }
    setGame(result)
  }

  return <div className={'app '+(game?'calling':'landing')}>
    <Landscape/>
    <header>
      {game&&!done?<div className="live">
        <b><i/>{name}</b>
        <span id="clock">{Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</span>
        {game.topic&&<b id="progress">{game.topic} · {game.index+1}/5</b>}
      </div>:<div className="logo"><img src="/star.svg" alt=""/>Lumi <span>AI</span></div>}
      <div className="tools">
        <button id="audio" aria-label="Atur suara" onClick={()=>open('voice')}>
          <Icon name={sound?'sound':'quiet'}/><span>Suara</span></button>
        <button id="parent" aria-label="Pendamping" onClick={()=>open('parent')}>
          <Icon name="users"/><span>Pendamping</span></button>
      </div>
    </header>
    <main>
      {error&&<p role="alert">{error}</p>}
      {!game?<Home {...{name,choose,voice}} begin={()=>allow?begin(true):open('consent')}/>:
        <Call {...{game,name,voice,mic,issue,answer,next,toggleMic,interrupted}} home={()=>end(null)}
          showCamera={camera&&!done&&!paused} resume={()=>setInterrupted(false)}/>}
    </main>
    {modal&&<Settings kind={modal} close={()=>open('')} {...{name,begin,settings,update,config,voice,log}}
      save={data=>save(progressKey,data)} change={patch=>save(voiceKey,{...preferences,[name]:{...config,...patch}})}/>}
  </div>
}
