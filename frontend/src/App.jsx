import {useEffect,useEffectEvent,useRef,useState} from 'react'
import {clean,command,topics} from './brain.mjs'
import {introduction,nicknameFrom} from './nickname.mjs'
import {question} from './dialogue.mjs'
import {friends,friendFrom,previewLine,welcome,prompt,advance,answerTurn,finish} from './lesson.mjs'
import {styleFrom,voicePrompts} from './conversation.mjs'
import {styles,supportsMic} from './voiceConfig.js'
import useVoice from './useVoice.js'
import useServices from './useServices.js'
import {unlockAudio} from './recordings.js'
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
      <p>Mau telepon siapa hari ini?</p>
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
      <p role="status">{voice.notice||(supportsMic?<><Icon name="mic" size={19}/> Setelah tersambung, cukup bicara</>:'Ketuk gambar untuk menjawab')}</p>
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

function Choices({game,answer}){
  const current=game.deck?.[game.index]
  return <>
    {game.followUp?<div id="options">
      {game.followUp.options.map(label=><button key={label} onClick={()=>answer(label)}>{label}</button>)}
    </div>:!current?<div id="topics">
      {Object.entries({Hewan:'🐱',Buah:'🍎',Warna:'🎨',Ngobrol:'💬'}).map(([topic,icon])=>
        <button key={topic} onClick={()=>answer(topic)}><span>{icon}</span>{topic}</button>)}
    </div>:<div id="options">
      {game.stage==='chat'?question(game.topic,current.card[1]).options.map(label=>
        <button key={label} onClick={()=>answer(label)}>{label}</button>):
        current.choices.map(([icon,label])=><button key={label} onClick={()=>answer(label)}>{icon} {label}</button>)}
    </div>}
    <form id="typing" onSubmit={e=>{e.preventDefault();answer(e.target.elements.answer.value)}}>
      <input name="answer" maxLength={100} required placeholder="Ketik jawaban…" aria-label="Jawaban" autoComplete="off"/>
      <button>Kirim</button>
    </form>
  </>
}

function Call({game,name,nickname,voice,mic,issue,answer,next,home,toggleMic,showCamera,interrupted,resume}){
  const [options,setOptions]=useState(false)
  const done=game.stage==='done'
  const answered=game.stage==='answered'
  const listening=voice.state==='listening'
  const speaking=voice.state==='speaking'
  const current=game.deck?.[game.index]
  const picture=game.picture||current?.card[0]
  const manual=!mic||options
  const status=interrupted?'Panggilan dijeda':speaking?name+' sedang bicara':
    listening?voice.hearing?'Aku dengar kamu!':'Giliranmu bicara!':
    answered?'Hebat!':mic?'Sebentar, ya…':'Mikrofon mati'
  const reaction=done?(game.timeout?'wave':'cheer'):game.reaction
  return <section id="game" className={manual?'manual':''} aria-label={'Panggilan dengan '+name}>
    <div className="call-scene">
      <Character key={name+game.line} name={name} mood={voice.state} reaction={reaction}
        wave={reaction==='wave'||reaction==='cheer'} mouth={voice.mouth} closeUp/>
      {picture&&<div key={picture} id="picture">{picture}</div>}
      {showCamera&&<SelfView/>}
      {!done&&<div className={'signal '+voice.state+(voice.hearing?' hearing':'')} role="status">
        <span className="meter" aria-hidden="true"><i/><i/><i/><i/><i/></span>{status}
      </div>}
    </div>
    <div className="speech">
      <h2 aria-live="polite" id="prompt">{voice.caption||<>{game.address&&<span className="address">{game.address} </span>}{game.line}</>}</h2>
      {nickname&&!game.address&&<span className="nickname">Bersama {nickname}</span>}
    </div>
    {(issue||voice.notice)&&<p className="notice" role="alert">{issue||voice.notice}</p>}
    {done?<button id="next" className="primary" onClick={home}>Kembali ke beranda</button>:<>
      {interrupted?<button className="primary" id="resume" onClick={resume}>Lanjut belajar</button>:
        answered?(!mic&&<button id="next" className="primary" onClick={next}>
          {game.index===4?'Selesai':'Lanjut'}</button>):
        manual&&<Choices key={game.line} {...{game,answer}}/>}
      <div className="actions" role="group" aria-label="Kontrol panggilan">
        {!interrupted&&<>
          {supportsMic&&<button id="mic" aria-pressed={mic} onClick={toggleMic}>
            <Icon name={mic?'mic':'muted'}/>{mic?'Bisukan':'Bicara'}</button>}
          {!answered&&mic&&<button id="optionsToggle" aria-expanded={options} onClick={()=>setOptions(!options)}>
            <Icon name="hand"/>{options?'Tutup':'Pilihan'}</button>}
          {manual&&<button id="again" onClick={()=>answer('ulangi')}><Icon name="again"/>Ulangi</button>}
          {manual&&current&&!answered&&<button id="hint" onClick={()=>answer('bantu aku')}><Icon name="hint"/>Bantuan</button>}
        </>}
        <button id="back" onClick={home}><Icon name="hangup" size={29}/>Keluar</button>
      </div>
    </>}
  </section>
}

const defaults={duration:5,sound:true,allow:false,camera:false,mode:'Di rumah',chat:true}
export default function App(){
  const [name,setName]=useState('Lumi')
  const [nickname,setNickname]=useState('')
  const [settings,setSettings]=useState(defaults)
  const [log,setLog]=useState(loadProgress)
  const [preferences,setPreferences]=useState(()=>restore(voiceKey))
  const [error,setError]=useState('')
  const [game,setGame]=useState(null)
  const [deadline,setDeadline]=useState(0)
  const [left,setLeft]=useState(0)
  const [modal,setModal]=useState(()=>import.meta.env.MODE==='hosted'&&location.hash==='#perangkat'?'parent':'')
  const [interrupted,setInterrupted]=useState(false)
  const [mic,setMic]=useState(false)
  const [issue,setIssue]=useState('')
  const services=useServices(log,data=>save(progressKey,data))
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
    if(sound)unlockAudio()
    open('')
    update({allow:approved})
    if(!game){
      setLeft(duration*60)
      setDeadline(Date.now()+duration*60000)
      setGame(approved?introduction(name):welcome(name,false))
    }
  }
  function toggleMic(){
    voice.stop()
    if(!allow)return open('consent')
    setIssue('')
    setMic(!mic)
  }
  function end(result){
    voice.stop()
    setNickname('')
    resetMedia()
    setDeadline(0)
    setGame(result)
    if(!result)setInterrupted(false)
  }
  function next(){
    const result=advance(game,team)
    if(result.stage==='done')return end(result)
    setGame({...result,address:nickname&&result.index===3?nickname+',':null})
  }
  function answer(value){
    if(!game||done||paused)return
    if(game.stage==='answered')return setGame({...game})
    if(command(value)==='stop')return end(null)
    if(command(value)==='repeat')return setGame({...game})
    const called=nicknameFrom(value,game.askingName)
    if(called){
      setNickname(called)
      return setGame({...game,askingName:false,reaction:'wave',address:'Hai, '+called+'!',
        line:game.askingName?'Senang bertemu denganmu! Mau ngobrol? '+prompt(game):prompt(game)})
    }
    if(game.askingName&&/^(lewat|lewati|skip|tidak|nggak|tidak mau|tanpa nama)$/.test(clean(value)))
      return setGame(welcome(name,false))
    const friend=friendFrom(value)
    if(friend){
      setName(friend)
      return setGame(game.stage==='topic'?welcome(friend,mic):
        {...game,address:nickname?'Hai, '+nickname+'!':null,reaction:'wave',line:'Halo, aku '+friend+'! '+prompt(game)})
    }
    const style=styleFrom(value)
    if(style){
      save(voiceKey,{...preferences,[name]:{...config,style}})
      return setGame({...game,askingName:false,address:null,reaction:'smile',line:voicePrompts[style]+' '+prompt(game)})
    }
    const result=answerTurn(game,value,{name,log,chat,team,model:services.model.current})
    if(!result||result.stage==='done')return end(result)
    const praise=game.stage==='guess'&&['chat','answered'].includes(result.stage)
    if(praise){
      const {topic,deck,index}=game
      save(progressKey,{...log,[topic]:[...new Set([...(log[topic]||[]),deck[index].card[1]])]})
    }
    const enteringTopic=result.index===0&&!game.deck
    const address=nickname&&(praise?'Hebat, '+nickname+'!':result.stage==='talk'||enteringTopic?nickname+',':'')
    setGame({...result,askingName:false,address})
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
        <Call {...{game,name,nickname,voice,mic,issue,answer,next,toggleMic,interrupted}} home={()=>end(null)}
          showCamera={camera&&!done&&!paused} resume={()=>setInterrupted(false)}/>}
    </main>
    {modal&&<Settings kind={modal} close={()=>open('')} {...{name,begin,settings,update,config,voice,log,services}}
      save={data=>save(progressKey,data)} change={patch=>save(voiceKey,{...preferences,[name]:{...config,...patch}})}/>}
  </div>
}
