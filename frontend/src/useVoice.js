import {useEffect,useRef,useState} from 'react'

export default function useVoice(sound){
  const [state,setState]=useState('idle')
  const [notice,setNotice]=useState('')
  const active=useRef(null)
  const speech=window.speechSynthesis

  function stop(){
    const old=active.current
    active.current=null
    clearTimeout(old?.timer)
    old?.recognition?.abort()
    speech?.cancel()
    setState('idle')
    setNotice('')
  }

  useEffect(()=>{
    const hide=()=>{if(document.hidden)stop()}
    document.addEventListener('visibilitychange',hide)
    window.addEventListener('pagehide',stop)
    return ()=>{
      document.removeEventListener('visibilitychange',hide)
      window.removeEventListener('pagehide',stop)
      stop()
    }
  },[])

  function speak(line){
    stop()
    if(!sound)return
    if(!speech)return setNotice('Suara belum tersedia di peramban ini.')
    const msg=new SpeechSynthesisUtterance(line)
    active.current=msg
    msg.lang='id-ID'
    msg.rate=.88
    msg.pitch=1.15
    const local=speech.getVoices().find(v=>v.lang.startsWith('id'))
    if(local)msg.voice=local
    msg.onstart=()=>{if(active.current===msg)setState('speaking')}
    msg.onend=msg.onerror=e=>{
      if(active.current!==msg)return
      active.current=null
      setState('idle')
      if(e.error)setNotice('Periksa suara bahasa Indonesia di perangkat.')
    }
    speech.speak(msg)
  }

  function listen(onAnswer){
    if(active.current?.recognition)return stop()
    stop()
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
    if(!Recognition)return setNotice('Pengenalan suara tidak tersedia. Pilih gambar atau ketik jawaban.')
    const recognition=new Recognition()
    recognition.lang='id-ID'
    recognition.interimResults=false
    recognition.continuous=false
    const session={recognition}
    active.current=session
    function end(note){
      if(active.current!==session)return
      stop()
      setNotice(note)
    }
    recognition.onresult=e=>{
      if(active.current!==session)return
      const value=e.results[0][0].transcript
      stop()
      onAnswer(value)
    }
    recognition.onerror=()=>end('Suara belum terbaca. Coba lagi atau pilih gambar.')
    recognition.onend=()=>end('Ketuk Bicara untuk mencoba lagi.')
    try{
      session.timer=setTimeout(()=>end('Ketuk Bicara untuk mencoba lagi.'),9000)
      setState('listening')
      setNotice('Lumi mendengarkan…')
      recognition.start()
    }catch{end('Periksa izin mikrofon di peramban.')}
  }
  return {state,notice,stop,speak,listen}
}
