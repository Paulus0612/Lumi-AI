import {clean,command,reply,topics} from './brain.mjs'
import {classify} from './intent.mjs'
import {question,respond,prioritize} from './dialogue.mjs'

import {friends,invitation,talkPrompt,againPrompt,converse} from './conversation.mjs'
export {friends}

function shuffle(list){
  const a=[...list]
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}

function deck(topic,seen){
  const rows=topics[topic]
  return prioritize(shuffle(rows),seen).slice(0,5).map(card=>({
    card,choices:shuffle([card,...shuffle(rows.filter(r=>r!==card)).slice(0,2)])
  }))
}

export function topicFrom(input){
  const words=clean(input).replace(/\b(lumi|bimo|miko|aku|saya|mau|ingin|suka|yuk|ayo|kita|belajar|main|tebak|pilih|tentang|topik|yang|ganti|ke|dong|aja|saja|ya)\b/g,' ').trim().replace(/\s+/g,' ')
  if(/^(hewan|binatang)( binatang)?$/.test(words))return 'Hewan'
  if(/^(buah|buah buahan)$/.test(words))return 'Buah'
  if(/^(warna|warna warni)$/.test(words))return 'Warna'
  return null
}

export function friendFrom(input){
  const words=clean(input)
  const match=words.match(/^(?:(?:aku |saya )?(?:mau |ingin )?(?:(?:belajar|main|ngobrol) )?(?:sama |dengan |bareng |pilih |ganti (?:teman )?(?:ke )?)?)(bimo|lumi|miko)(?: dong| saja| aja)?$/)
  return match&&Object.keys(friends).find(name=>name.toLowerCase()===match[1])
}

export const retryLine='Aku masih di sini. Coba bilang sekali lagi, ya.'
export const previewLine=name=>'Halo, aku '+name+'! Yuk, ngobrol dan belajar bersama!'

export function welcome(name,spoken=true){
  const cue=spoken?'Setelah bunyi, giliranmu bicara. ':''
  return {stage:'topic',reaction:'wave',line:'Halo, aku '+name+'! '+cue+'Mau ngobrol? '+invitation}
}
export function finish(timeout=false){
  return {stage:'done',timeout,line:timeout?'Waktunya istirahat. Sampai jumpa lagi!':
    'Hore, lima gambar selesai! Yuk, ceritakan gambar favoritmu ke teman atau keluargamu.'}
}
export function prompt(game){
  if(game.followUp)return game.followUp.text
  if(game.stage==='talk')return againPrompt
  if(game.stage==='topic')return invitation
  if(game.stage==='chat')return question(game.topic,game.deck[game.index].card[1]).text
  return 'Ini '+game.topic.toLowerCase()+' apa?'
}
export function advance(game,team=false){
  const index=game.index+1
  if(index===game.deck.length)return finish()
  const turn={...game,stage:'guess',index,misses:0,reaction:null,picture:null}
  const intro=index===0?'Asyik! ':team?'Giliran teman berikutnya. ':['','Coba lihat! ','Nah, ','Sekarang, ','Terakhir! '][index]
  return {...turn,line:intro+prompt(turn)}
}

export function answerTurn(game,input,{name,model,log,chat,team}){
  const {stage,topic,misses}=game
  const current=game.deck?.[game.index]?.card
  const word=current?.[1]
  const say=(line,reaction=null)=>({...game,line,reaction,picture:null,followUp:null})
  const words=clean(input.slice(0,160))
  const action=command(words)
  const intent=action||(model&&classify(model,words))
  if(intent==='stop')return null
  if(intent==='repeat')return {...game}
  if(intent==='talk'||/^(?:aku mau |ayo |yuk )?(?:ngobrol|mengobrol|cerita)(?: dulu)?$/.test(words)||
    (stage==='topic'&&/^(iya|ya|mau|iya mau|boleh)$/.test(words))){
    return {stage:'talk',line:'Yuk, kita ngobrol! '+talkPrompt,reaction:'wave'}
  }
  if(stage==='chat'){
    const line=respond(words,question(topic,word).noun)
    if(line)return {...say(line,'smile'),stage:'answered'}
  }
  if(game.followUp){
    const line=respond(words,game.followUp.noun)
    if(line)return say(line+' '+againPrompt,'smile')
  }
  const chosen=topicFrom(words)
  if(chosen && (stage==='topic'||stage==='talk'||/\b(ganti|belajar)\b/.test(words))){
    return advance({topic:chosen,deck:deck(chosen,log[chosen]||[]),index:-1})
  }
  const talking=stage==='topic'||stage==='talk'
  const smallTalk=converse(words,name,intent,talking)
  if(smallTalk){
    if(talking&&smallTalk.picture&&chat){
      const followUp=question(smallTalk.topic,smallTalk.word)
      return {...say(smallTalk.line+' '+followUp.text,'smile'),stage:'talk',picture:smallTalk.picture,followUp}
    }
    const follow=smallTalk.reaction==='care'?'':talking?' '+(smallTalk.picture?invitation:'Mau tanya lagi? Atau bilang, belajar hewan!'):' '+prompt(game)
    return {...say(smallTalk.line+follow,smallTalk.reaction),picture:talking?smallTalk.picture:null}
  }
  if(stage==='talk')return say(againPrompt+' '+invitation)
  if(stage==='topic')return say('Bilang ngobrol, hewan, buah, atau warna.')
  if(intent==='next')return advance(game,team)
  if(stage==='chat')return say('Kamu bisa bilang suka, tidak suka, atau belum tahu.')
  const result=reply(topic,current,words.replace(/\b(bimo|miko)\b/g,''))
  if(intent==='help'||(!result.ok&&misses>=1)){
    return say(current[2]+' Ini '+word+'. Yuk, coba ucapkan '+word+'.')
  }
  if(!result.ok)return {...say(result.text,'care'),misses:misses+1}
  const follow=chat?' '+question(topic,word).text:''
  return {...say(result.text+follow,'cheer'),stage:chat?'chat':'answered'}
}
