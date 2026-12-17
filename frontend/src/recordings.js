import index from './indonesia.json'
import {sentences} from './sentences.mjs'

let context
let pack

// Short, quiet two-note cue. It finishes before the recognizer starts.
export function turnCue(){
  if(context?.state!=='running')return
  const gain=context.createGain()
  gain.connect(context.destination)
  const start=context.currentTime
  for(const [delay,pitch] of [[0,587],[.095,784]]){
    const note=context.createOscillator()
    const at=start+delay
    note.frequency.value=pitch
    note.connect(gain)
    gain.gain.setValueAtTime(0,at)
    gain.gain.linearRampToValueAtTime(.045,at+.009)
    gain.gain.exponentialRampToValueAtTime(.0001,at+.085)
    note.start(at)
    note.stop(at+.09)
  }
  return ()=>gain.disconnect()
}

// Called from the adult's gesture, including when speech uses a device voice.
export function unlockAudio(){
  try{
    context??=new AudioContext()
    context.resume().catch(()=>{})
  }catch{/* The speech synthesis fallback can still work. */}
}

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
export function playRecording(line,effect,onStart,onEnd,onError,mouth){
  const sources=[]
  let stopped=false
  const {speed,tone,robot}=effect
  let analyser,frame,filter,oscillator,modulator
  function release(){
    cancelAnimationFrame(frame)
    oscillator?.stop()
    oscillator?.disconnect()
    modulator?.disconnect()
    filter?.disconnect()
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
    // Each voice gets a different timbre. Robot adds gentle amplitude modulation.
    filter=context.createBiquadFilter()
    filter.type='highshelf'
    filter.frequency.value=1800
    filter.gain.value=tone
    if(robot){
      modulator=context.createGain()
      modulator.gain.value=.73
      oscillator=context.createOscillator()
      oscillator.frequency.value=39
      const depth=context.createGain()
      depth.gain.value=.38
      oscillator.connect(depth).connect(modulator.gain)
      oscillator.start()
      filter.connect(modulator).connect(analyser)
    }else filter.connect(analyser)
    const samples=new Float32Array(analyser.fftSize)
    function animate(){
      analyser.getFloatTimeDomainData(samples)
      let energy=0
      for(const sample of samples)energy+=sample*sample
      const opening=Math.min(1.15,.21+9.5*Math.sqrt(energy/samples.length))
      mouth.current?.setAttribute('data-sync','')
      mouth.current?.style.setProperty('--opening',opening.toFixed(2))
      frame=requestAnimationFrame(animate)
    }
    let time=context.currentTime
    for(const clip of clips){
      const source=context.createBufferSource()
      source.buffer=clip
      source.playbackRate.value=speed
      source.connect(filter)
      source.start(time)
      sources.push(source)
      time+=clip.duration/speed+effect.gap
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
