import {clean,command,topics} from './brain.mjs'
import {converse,styleFrom} from './conversation.mjs'
import {friendFrom,topicFrom} from './lesson.mjs'

export function introduction(name){
  return {stage:'topic',askingName:true,reaction:'wave',
    line:'Halo, aku '+name+'! Setelah bunyi, giliranmu bicara. Aku boleh panggil kamu siapa?'}
}

export function nicknameFrom(input,asking=false){
  const value=input.trim().toLocaleLowerCase('id-ID').replace(/[.!?]+$/u,'').trim()
  const prefix=/^(?:(?:nama(?:ku| saya| aku| panggilan saya| panggilanku)|panggil (?:aku|saya)|ganti nama(?: jadi| ke)?|aku bernama|namanya)\s+)/u
  if(!asking&&!prefix.test(value))return null
  const word=value.replace(prefix,'').replace(/\s+(aja|saja|dong|ya)$/u,'')
  if(!/^\p{L}[\p{L}'-]{0,17}\p{L}$/u.test(word))return null
  if(command(word)||friendFrom(word)||topicFrom(word)||styleFrom(word)||converse(word,'Lumi'))return null
  if(/^(aku|nama|saya|belajar|ngobrol|mengobrol|main|mau|boleh|ya|iya|tidak|gak|nggak|jangan|lewat|skip|apa|siapa|tolong|bingung|alamat|nomor|rumah|sekolah|suka|yuk|mulai|cerita|coba|suara|ulang|halo|hai|makasih)$/.test(clean(word)))return null
  if(Object.values(topics).some(rows=>rows.some(row=>row[1]===word)))return null
  return word.charAt(0).toLocaleUpperCase('id-ID')+word.slice(1)
}
