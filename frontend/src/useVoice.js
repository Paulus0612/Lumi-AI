import {useEffect,useEffectEvent,useRef,useState} from 'react'
import {indonesianVoices,styles} from './voiceConfig.js'
import {playRecording} from './recordings.js'
import {retryLine} from './lesson.mjs'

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
      active.current=null
      fn()
    },delay)
  }

  function speak(line,after,config={style,voiceURI}){
    stop()
    const job={}
    active.current=job
    const {pitch,rate,speed}=styles[config.style]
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
      if(after)later(after,error?Math.min(4500,line.length*55):360)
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
      job.cancelAudio=playRecording(line,speed,started,()=>ended(),()=>{
        if(job.message)ended(true)
        else device()
      },mouth)
    }
    function device(){
      if(!speech||!window.SpeechSynthesisUtterance)return ended(true)
      const msg=new SpeechSynthesisUtterance(line)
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
    if(config.voiceURI&&indonesianVoices().some(v=>v.voiceURI===config.voiceURI))device()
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
      rec.interimResults=false
      rec.continuous=false
      rec.onresult=e=>end('no-speech',e.results[0][0].transcript.trim())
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
    if(sound)speak(game.line,after)
    else if(auto)later(after,advance?2800:150)
    return stop
  },[game,paused,mic,sound,style,voiceURI])

  return {state,notice,voices,preview:speak,stop,mouth}
}
