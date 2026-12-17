import {useEffect,useEffectEvent,useRef,useState} from 'react'
import {indonesianVoices,styles} from './voiceConfig.js'
import {playRecording,turnCue} from './recordings.js'
import {retryLine} from './lesson.mjs'
let greetingId=0

const errors={
  'not-allowed':'Izin mikrofon ditolak. Pendamping bisa mengubah izin di peramban.',
  'service-not-allowed':'Layanan pengenalan suara diblokir.',
  'audio-capture':'Mikrofon tidak ditemukan atau sedang dipakai.',
  network:'Pengenalan suara perlu koneksi. Coba periksa jaringan.',
  'language-not-supported':'Peramban ini belum mengenali bahasa Indonesia.'
}

// Only one utterance, recognition attempt or timer owns a turn at a time.
export default function useVoice({game,paused,mic,sound,style,voiceURI,onAnswer,onNext,onFailure}){
  const [state,setState]=useState('idle')
  const [hearing,setHearing]=useState(false)
  const [caption,setCaption]=useState('')
  const [notice,setNotice]=useState('')
  const [voices,setVoices]=useState(indonesianVoices)
  const active=useRef(null)
  const mouth=useRef(null)
  const speech=window.speechSynthesis
  const answer=useEffectEvent(onAnswer)
  const next=useEffectEvent(onNext)
  const fail=useEffectEvent(onFailure)

  function stop(){
    const old=active.current
    active.current=null
    clearTimeout(old?.timer)
    old?.cancelAudio?.()
    if(old?.recognition)old.recognition.abort()
    if(old?.message)speech.cancel()
    setState('idle')
    setNotice('')
    setHearing(false)
    setCaption('')
  }
  useEffect(()=>{
    const update=()=>setVoices(indonesianVoices())
    speech?.addEventListener?.('voiceschanged',update)
    return ()=>{
      speech?.removeEventListener?.('voiceschanged',update)
      stop()
    }
  },[])

  function later(fn,delay){
    const job={}
    active.current=job
    job.timer=setTimeout(()=>{
      if(active.current!==job)return
      job.cancelAudio?.()
      active.current=null
      fn()
    },delay)
  }

  function speak(line,after,config={style,voiceURI},address=''){
    stop()
    const job={}
    active.current=job
    const effect=styles[config.style]||styles.Ceria
    const {pitch,rate}=effect
    if(line===retryLine)setCaption(line)
    function ended(error=false){
      if(active.current!==job)return
      clearTimeout(job.timer)
      active.current=null
      setState('idle')
      if(error){
        job.cancelAudio?.()
        if(job.message)speech.cancel()
        setNotice('Suara belum terdengar. Cek volume dan suara bahasa Indonesia di perangkat.')
      }
      if(after){
        later(after,error?Math.min(4500,line.length*55):360)
        if(!error&&game?.stage!=='answered')active.current.cancelAudio=turnCue()
      }
    }
    function started(){
      if(active.current!==job)return
      clearTimeout(job.timer)
      job.timer=setTimeout(()=>ended(true),Math.max(12000,line.length*165))
      setState('speaking')
    }
    function recording(){
      if(active.current!==job)return
      clearTimeout(job.timer)
      job.timer=setTimeout(()=>ended(true),10000)
      job.cancelAudio=playRecording(line,effect,started,()=>ended(),()=>{
        if(job.message)ended(true)
        else device()
      },mouth)
    }
    function device(){
      if(!speech||!window.SpeechSynthesisUtterance)return ended(true)
      const msg=new SpeechSynthesisUtterance(address?address+' '+line:line)
      job.message=msg
      const selected=indonesianVoices().find(v=>v.voiceURI===config.voiceURI)
      Object.assign(msg,{lang:'id-ID',pitch,rate})
      if(selected)msg.voice=selected
      msg.onstart=started
      msg.onend=()=>ended()
      msg.onerror=()=>job.cancelAudio?ended(true):recording()
      clearTimeout(job.timer)
      job.timer=setTimeout(()=>ended(true),4500)
      try{speech.speak(msg)}catch{msg.onerror()}
    }
    // Names are dynamic. Speak only the short address before the local clips.
    function nameFirst(){
      const id=++greetingId
      let complete=false
      const resume=()=>{
        if(complete||active.current!==job)return
        complete=true
        clearTimeout(job.timer)
        job.cancelAudio?.()
        recording()
      }
      job.timer=setTimeout(resume,4500)
      try{
        setState('speaking')
        if(window.LumiAndroid){
          window.onLumiName=token=>{if(token===id)resume()}
          job.cancelAudio=()=>{delete window.onLumiName;window.LumiAndroid.quiet()}
          window.LumiAndroid.say(id,address,pitch,rate)
        }else{
          const msg=new SpeechSynthesisUtterance(address)
          const local=indonesianVoices().find(v=>v.localService)
          if(local)msg.voice=local
          Object.assign(msg,{lang:'id-ID',pitch,rate,onend:resume,onerror:resume})
          job.cancelAudio=()=>{msg.onend=null;msg.onerror=null;speech.cancel()}
          speech.speak(msg)
        }
      }catch{resume()}
    }
    if(config.style!=='Robot'&&config.voiceURI&&indonesianVoices().some(v=>v.voiceURI===config.voiceURI))device()
    else if(address&&(window.LumiAndroid||speech&&window.SpeechSynthesisUtterance))nameFirst()
    else recording()
  }

  function listen(attempt=0){
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
    const job={}
    active.current=job
    function end(reason,value){
      if(active.current!==job)return
      active.current=null
      clearTimeout(job.timer)
      job.recognition?.abort()
      setState('idle')
      setHearing(false)
      if(value)return answer(value)
      if(reason==='no-speech' && attempt===0){
        const retry=()=>listen(1)
        if(sound)speak(retryLine,retry)
        else later(retry,500)
        return
      }
      fail(errors[reason]||'Aku belum mendengar. Coba nyalakan mikrofon lagi atau pilih jawaban.')
    }
    try{
      const rec=new Recognition()
      job.recognition=rec
      rec.lang='id-ID'
      rec.interimResults=true
      rec.continuous=false
      rec.onspeechstart=()=>{if(active.current===job)setHearing(true)}
      rec.onresult=e=>{
        if(active.current!==job)return
        const row=e.results[e.resultIndex||0]
        if(row?.isFinal===false){setHearing(true);return}
        end('no-speech',row?.[0]?.transcript?.trim())
      }
      rec.onerror=e=>end(e.error)
      rec.onend=()=>end('no-speech')
      job.timer=setTimeout(()=>end('no-speech'),15000)
      setState('listening')
      rec.start()
    }catch{end('not-allowed')}
  }

  useEffect(()=>{
    if(!game||paused)return
    stop()
    const auto=mic&&game.stage!=='done'
    const advance=game.stage==='answered'
    const after=auto?()=>advance?next():listen():null
    if(sound)speak(game.line,after,undefined,game.address)
    else if(auto)later(after,advance?2800:150)
    return stop
  },[game,paused,mic,sound,style,voiceURI])

  return {state,hearing,caption:state==='speaking'?caption:'',notice,voices,preview:speak,stop,mouth}
}
