import {clean} from './brain.mjs'
export function question(topic,word){
 const noun=topic==='Warna'?'warna '+word:word
 return {text:'Kamu suka '+noun+'?', options:['Suka','Tidak suka','Belum tahu'], noun}
}
export function respond(input,noun){
 const s=clean(input)
 if(/^(aku |saya )?(tidak|nggak|enggak|gak)( suka.*)?$/.test(s))
  return 'Boleh, kok. Kita bisa bilang, “Aku tidak suka '+noun+'.”'
 if(/^(iya|ya|suka|aku suka|saya suka)( .*)?$/.test(s))
  return 'Yuk, ucapkan bersama. Aku suka '+noun+'!'
 if(/^(belum|belum tahu|mungkin)$/.test(s))return 'Tidak apa-apa. Kita bisa bilang, “Aku belum tahu.”'
 return null
}
export function prioritize(rows,seen){
 return [...rows].sort((a,b)=>Number(seen.includes(a[1]))-Number(seen.includes(b[1])))
}
