import {clean,topics} from './brain.mjs'

export const friends={
  Bimo:{animal:'beruang',style:'Hangat',likes:'Aku suka madu!',move:'Aku beruang. Aku suka bergoyang ke kiri dan ke kanan!'},
  Lumi:{animal:'kelinci',style:'Ceria',likes:'Aku suka melompat!',move:'Aku kelinci. Lihat, aku melompat tinggi!'},
  Miko:{animal:'kucing',style:'Lincah',likes:'Aku suka bermain bola!',move:'Meong! Aku menari sambil menggoyangkan ekorku!'}
}
export const invitation='Mau belajar hewan, buah, atau warna?'
export const talkPrompt='Hari ini kamu merasa senang, sedih, atau mengantuk?'
export const againPrompt='Kamu mau tanya apa? Coba bilang, apa itu gajah?'
export const voicePrompts={
  Ceria:'Hore! Sekarang suaraku ceria.',
  Lembut:'Aku akan bicara dengan lembut.',
  Hangat:'Ini suara hangatku.',
  Lincah:'Yuhu! Suaraku lincah sekali!',
  Robot:'Bip, bip! Sekarang aku jadi robot.'
}
export function styleFrom(value) {
  const match=clean(value).match(/^(?:(?:lumi|bimo|miko|tolong|coba|pakai|ubah|ganti|jadi|ke|lebih|yang|suara|suaramu|suaranya|bicara|aku|mau) )+(ceria|hangat|lembut|pelan|lincah|robot)(?: dong| ya)?$/)
  return match && (match[1]==='pelan'?'Lembut':Object.keys(voicePrompts).find(k=>k.toLowerCase()===match[1]))
}

// Answers are composed from reviewed lines. Never speak back arbitrary transcripts.
export function converse(input,name,intent,casual=false){
  const s=clean(input).replace(/\b(lumi|bimo|miko)\b/g,'').trim().replace(/\s+/g,' ')
  const friend=friends[name]
  const reply=(line,reaction='smile')=>({line,reaction})
  if(/^(halo|hai|hai juga|halo juga|selamat (pagi|siang|sore|malam))$/.test(s))
    return reply('Hai juga! Senang sekali bisa ngobrol denganmu.','wave')
  if(/^(apa kabar|bagaimana kabarmu|kamu apa kabar|gimana kabarnya)$/.test(s))
    return reply('Aku senang karena kita bisa bermain bersama!')
  if(/^(kamu siapa|siapa kamu|siapa nama kamu|siapa namamu|namamu siapa|kenalan yuk)$/.test(s)||intent==='meet')
    return reply('Aku '+name+', si '+friend.animal+'. Aku teman belajar dari komputer.','wave')
  if(/^(terima kasih|makasih)( ya)?$/.test(s))return reply('Sama-sama!')
  if(/^(?:aku |aku lagi )?(senang|bahagia|suka kamu|gembira|senang sekali)$/.test(s)||s==='kamu lucu')
    return reply('Asyik, aku juga senang bermain denganmu!','cheer')
  if(/^(?:aku |aku lagi )?(sedih|takut|marah|kesal)$/.test(s))
    return reply('Yuk, cerita ke orang tua atau gurumu. Bilang berhenti kalau mau istirahat.','care')
  if(/^(aku )?(mengantuk|ngantuk)$/.test(s))
    return reply('Kalau mengantuk, kita bisa istirahat. Bilang keluar untuk selesai, ya.','care')
  if(s==='kamu suka apa'||intent==='favorite')return reply(friend.likes)
  if(/^(?:(?:coba|ayo|yuk|bisa|kamu) )*(?:lompat|melompat|menari|joget)(?: dong| yuk)?$/.test(s)||intent==='cheer')
    return reply(friend.move,'cheer')
  if(/^(?:tos|melambai|lambaikan tangan)(?: dulu| yuk| dong)?$/.test(s)||intent==='wave')
    return reply('Tos! Lihat tanganku!','wave')
  const match=s.match(/^(?:apa itu|itu apa|seperti apa|apa warna|apa ciri|ceritakan tentang|suara|bagaimana suara|gimana suara|tunjukkan|lihat|aku mau lihat) (.+?)(?: itu| dong)?$|^(.+) itu apa$/)
  const subject=match ? (match[1]||match[2]) : casual && s
  if(subject){
    for(const [topic,rows] of Object.entries(topics)){
      const row=rows.find(r=>[r[1],...(r[3]||'').split('|')].some(a=>clean(a)===subject))
      if(row)return {...reply(row[1]+'? '+row[2]),picture:row[0],topic,word:row[1]}
    }
  }
}
