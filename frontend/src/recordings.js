import index from './indonesia.json'
import {sentences} from './sentences.mjs'

let context
let pack

function load(){
  if(!pack){
    pack=fetch(new URL('./indonesia.bin',import.meta.url))
      .then(response=>{
        if(!response.ok)throw new Error('Audio missing')
        return response.arrayBuffer()
      })
      .catch(error=>{pack=null;throw error})
  }
  return pack
}

// Decode just this turn. Each byte range is a complete, independent MP3.
export function playRecording(line,speed,onStart,onEnd,onError,mouth){
  const sources=[]
  let stopped=false
  let analyser,frame
  function release(){
    cancelAnimationFrame(frame)
    analyser?.disconnect()
    mouth.current?.removeAttribute('data-sync')
  }
  function cancel(){
    stopped=true
    release()
    for(const source of sources){
      source.onended=null
      source.stop()
      source.disconnect()
    }
  }
  async function play(){
    const ranges=sentences(line).map(part=>index[part])
    if(!ranges.every(Boolean))throw new Error('Missing phrase')
    context??=new AudioContext()
    const [bytes]=await Promise.all([load(),context.resume()])
    if(stopped)return
    const clips=await Promise.all(ranges.map(([start,end])=>context.decodeAudioData(bytes.slice(start,end))))
    if(stopped)return
    // Only measure playback. The analyser never receives microphone input.
    analyser=context.createAnalyser()
    analyser.fftSize=1024
    analyser.connect(context.destination)
    const samples=new Float32Array(analyser.fftSize)
    function animate(){
      analyser.getFloatTimeDomainData(samples)
      let energy=0
      for(const sample of samples)energy+=sample*sample
      const opening=Math.min(1.15,.1+10*Math.sqrt(energy/samples.length))
      mouth.current?.setAttribute('data-sync','')
      mouth.current?.style.setProperty('--opening',opening.toFixed(2))
      frame=requestAnimationFrame(animate)
    }
    let time=context.currentTime
    for(const clip of clips){
      const source=context.createBufferSource()
      source.buffer=clip
      source.playbackRate.value=speed
      source.connect(analyser)
      source.start(time)
      sources.push(source)
      time+=clip.duration/speed
    }
    sources.at(-1).onended=()=>{release();onEnd()}
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)animate()
    onStart()
  }
  play().catch(()=>{
    if(stopped)return
    cancel()
    onError()
  })
  return cancel
}
