import {clean,command,reply,topics} from './brain.mjs'
import {classify} from './intent.mjs'
import {question,respond,prioritize} from './dialogue.mjs'

export const friends={
  Bimo:{animal:'beruang',style:'Hangat'},
  Lumi:{animal:'kelinci',style:'Ceria'},
  Miko:{animal:'kucing',style:'Lincah'}
}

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

function chatReply(words,name,topic){
  const s=words.replace(/\b(lumi|bimo|miko)\b/g,'').trim()
  if(/^(halo|hai|hai juga|halo juga|selamat (pagi|siang|sore|malam))$/.test(s))return 'Hai juga! Senang sekali bisa ngobrol denganmu.'
  if(/^(apa kabar|bagaimana kabarmu|kamu apa kabar)$/.test(s))return 'Aku senang karena kita bisa bermain bersama!'
  if(/^(kamu siapa|siapa kamu|siapa nama kamu|siapa namamu|namamu siapa)$/.test(s))return 'Aku '+name+', si '+friends[name].animal+'. Aku teman belajar dari komputer.'
  if(/^(terima kasih|makasih)( ya)?$/.test(s))return 'Sama-sama!'
  if(/^(aku (senang|suka kamu)|kamu lucu)$/.test(s))return 'Asyik, aku juga senang bermain denganmu!'
  if(/^aku (lagi )?(sedih|takut)$/.test(s))return 'Yuk, cerita ke orang tua atau gurumu. Bilang berhenti kalau mau istirahat.'
  if(s==='kamu suka apa')return {Bimo:'Aku suka madu!',Lumi:'Aku suka melompat!',Miko:'Aku suka bermain bola!'}[name]
  if(topic){
    const match=s.match(/^(?:apa itu|seperti apa) (.+)$/)
    const row=match&&topics[topic].find(([,word])=>clean(word)===match[1])
    if(row)return row[1]+'? '+row[2]
  }
}

export const retryLine='Aku masih di sini. Coba bilang sekali lagi, ya.'
export const previewLine=name=>'Halo, aku '+name+'! Yuk, ngobrol dan belajar bersama!'
const invitation='Mau belajar hewan, buah, atau warna?'
export function welcome(name){
  return {stage:'topic',line:'Halo, aku '+name+'! '+invitation}
}
export function finish(timeout=false){
  return {stage:'done',timeout,line:timeout?'Waktunya istirahat. Sampai jumpa lagi!':
    'Hore, lima gambar selesai! Yuk, ceritakan gambar favoritmu ke teman atau keluargamu.'}
}
function prompt(game){
  if(game.stage==='topic')return invitation
  if(game.stage==='chat')return question(game.topic,game.deck[game.index].card[1]).text
  return 'Ini '+game.topic.toLowerCase()+' apa?'
}
export function advance(game,team=false){
  const index=game.index+1
  if(index===game.deck.length)return finish()
  const turn={...game,stage:'guess',index,misses:0}
  const intro=index===0?'Asyik! ':team?'Giliran teman berikutnya. ':['','Coba lihat! ','Nah, ','Sekarang, ','Terakhir! '][index]
  return {...turn,line:intro+prompt(turn)}
}

export function answerTurn(game,input,{name,model,log,chat,team}){
  const {stage,topic,misses}=game
  const current=game.deck?.[game.index]?.card
  const word=current?.[1]
  const say=line=>({...game,line})
  const words=clean(input.slice(0,160))
  const action=command(words)
  if(action==='stop')return null
  if(action==='repeat')return say(game.line)
  if(stage==='chat'){
    const line=respond(words,question(topic,word).noun)
    if(line)return {...game,stage:'answered',line}
  }
  const chosen=topicFrom(words)
  if(chosen && (stage==='topic'||words.includes('ganti'))){
    return advance({topic:chosen,deck:deck(chosen,log[chosen]||[]),index:-1})
  }
  const smallTalk=chatReply(words,name,topic)
  if(smallTalk)return say(smallTalk+' '+prompt(game))
  const intent=action||(model&&classify(model,words))
  if(intent==='stop')return null
  if(intent==='repeat')return say(game.line)
  if(stage==='topic')return say('Sebut satu saja. Hewan, buah, atau warna?')
  if(intent==='next')return advance(game,team)
  if(stage==='chat')return say('Kamu bisa bilang suka, tidak suka, atau belum tahu.')
  const result=reply(topic,current,words.replace(/\b(bimo|miko)\b/g,''))
  if(intent==='help'||(!result.ok&&misses>=1)){
    return say(current[2]+' Ini '+word+'. Yuk, coba ucapkan '+word+'.')
  }
  if(!result.ok)return {...game,misses:misses+1,line:result.text}
  const follow=chat?' '+question(topic,word).text:''
  return {...game,stage:chat?'chat':'answered',line:result.text+follow}
}
