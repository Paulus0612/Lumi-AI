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
export function playRecording(line,speed,onStart,onEnd,onError){
  const sources=[]
  let stopped=false
  function cancel(){
    stopped=true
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
    let time=context.currentTime
    for(const clip of clips){
      const source=context.createBufferSource()
      source.buffer=clip
      source.playbackRate.value=speed
      source.connect(context.destination)
      source.start(time)
      sources.push(source)
      time+=clip.duration/speed
    }
    sources.at(-1).onended=onEnd
    onStart()
  }
  play().catch(()=>{
    if(stopped)return
    cancel()
    onError()
  })
  return cancel
}
