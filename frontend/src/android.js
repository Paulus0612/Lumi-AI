// The native recognizer is available only inside the bundled Android WebView.
if(import.meta.env.MODE==='packaged'&&window.LumiAndroid?.available()){
  let active,serial=0
  window.SpeechRecognition=class {
    start(){
      active=this
      this.id=++serial
      window.LumiAndroid.listen(this.id)
    }
    abort(){
      if(active!==this)return
      active=null
      window.LumiAndroid.cancel(this.id)
    }
  }
  window.onLumiSpeech=(id,event,value)=>{
    if(!active||active.id!==id)return
    if(event==='speech')active.onspeechstart?.()
    if(event==='result')active.onresult?.({results:[[{transcript:value}]]})
    if(event==='error')active.onerror?.({error:value})
  }
}
