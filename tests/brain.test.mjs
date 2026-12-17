import test from 'node:test'
import assert from 'node:assert/strict'
import {topics,predict,reply,command} from '../frontend/src/brain.mjs'
for(const [name,rows] of Object.entries(topics)){
 test(name+' mengenali semua label dan variasi',()=>{
  assert.equal(new Set(rows.map(r=>r[1])).size,10)
  for(const row of rows){
   for(const phrase of [row[1],...(row[3]||'').split('|').filter(Boolean)]){
    assert.equal(predict(name,'Ini '+phrase.toUpperCase()+'!'),row[1])
   }
   for(const other of rows) assert.equal(reply(name,row,other[1]).ok,other===row)
  }
 })
}
test('menolak jawaban ambigu dan di luar materi',()=>{
 for(const phrase of ['bukan apel','apel atau pir','<script>','', '08123456789','semangka dan pisang','kucing']){
  assert.equal(predict('Buah',phrase),null)
  assert.ok(!reply('Buah',topics.Buah[0],phrase).ok)
 }
})
test('mengenali salah transkripsi ringan dan warna yang mirip',()=>{
 assert.equal(predict('Buah','semangkaa'),'semangka')
 assert.equal(predict('Warna','merah muda'),'merah muda')
 assert.equal(predict('Warna','Merah!'),'merah')
})
test('instruksi percakapan',()=>{
 assert.equal(command('Aku mau berhenti!'),'stop')
 assert.equal(command('bantu aku'),'help')
 assert.equal(command('ulangi'),'repeat')
 assert.equal(command('aku suka apel'),null)
})
import {readFileSync} from 'node:fs'
import {classify} from '../frontend/src/intent.mjs'
test('model browser untuk semua contoh evaluasi',()=>{
 const data=name=>JSON.parse(readFileSync(new URL('../model-ai/'+name+'.json',import.meta.url)))
 const model=data('artifacts/intent')
 for(const [intent,phrases] of Object.entries(data('data/test'))){
  for(const phrase of phrases)assert.equal(classify(model,phrase),intent,phrase)
 }
 for(const rows of Object.values(topics))for(const row of rows){
  assert.equal(classify(model,row[1]),'answer')
 }
})

import {prioritize,respond} from '../frontend/src/dialogue.mjs'
test('Preferensi dan urutan materi',()=>{
 assert.match(respond('tidak suka','apel'),/tidak suka apel/)
 assert.match(respond('suka','apel'),/Aku suka apel/)
 assert.equal(respond('alamat saya','apel'),null)
 assert.equal(prioritize([[1,'apel'],[2,'pir']],['apel'])[0][1],'pir')
})

import {answerTurn,welcome,topicFrom,friendFrom,advance} from '../frontend/src/lesson.mjs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

test('memilih topik dan memandu percakapan dengan suara',()=>{
 const config={name:'Miko',chat:true,log:{}}
 const say=(turn,text)=>answerTurn(turn,text,config)
 const opening=welcome(config.name)
 assert.equal(friendFrom('Aku mau belajar sama Miko'),'Miko')
 assert.equal(friendFrom('Lumi, aku mau keluar'),null)
 assert.equal(topicFrom('Aku mau belajar buah-buahan, Miko!'),'Buah')
 assert.equal(topicFrom('Hewan atau warna?'),null)
 assert.equal(topicFrom('buah apel'),null)
 assert.equal(say(opening,'keluar'),null)
 const game=say(opening,'Miko, aku mau belajar binatang')
 assert.equal(game.topic,'Hewan')
 assert.equal(game.deck.length,5)
 assert.match(say(game,'siapa kamu').line,/Miko, si kucing/)
 assert.equal(say(game,'ulangi').line,game.line)
 assert.equal(say(game,'ganti ke warna').topic,'Warna')
 assert.equal(say(game,'lanjut').index,1)
 const word=game.deck[0].card[1]
 const follow=say(game,word)
 assert.equal(follow.stage,'chat')
 assert.equal(say(follow,'aku tidak suka').stage,'answered')
 assert.equal(say(follow,'Miko aku mau keluar'),null)
 assert.equal(advance({...game,index:4}).stage,'done')
 assert.match(say(game,'bantu aku').line,new RegExp(word))
 assert.ok(!say(game,'alamatku di suatu tempat').line.includes('alamatku'))
})

import {styleFrom} from '../frontend/src/conversation.mjs'
import {nicknameFrom} from '../frontend/src/nickname.mjs'
test('nama hanya diambil saat perkenalan atau koreksi eksplisit',()=>{
 for(const phrase of ['Davin','namaku davin','nama saya DAVIN','panggil aku Davin ya'])
   assert.equal(nicknameFrom(phrase,true),'Davin')
 assert.equal(nicknameFrom('panggil aku Dinda'),'Dinda')
 assert.equal(nicknameFrom('Davin'),null)
 for(const phrase of ['keluar','lewati','alamat rumah saya','12345','lumi','buah','ngobrol','ganti ke Miko','<nama>'])
   assert.equal(nicknameFrom(phrase,true),null)
})
test('percakapan, emosi, gerak dan gaya suara',()=>{
 const model=JSON.parse(readFileSync(new URL('../model-ai/artifacts/intent.json',import.meta.url)))
 const say=(game,phrase)=>answerTurn(game,phrase,{model,name:'Lumi',log:{},chat:true})
 const talk=say(welcome('Lumi'),'aku mau ngobrol aja')
 assert.equal(talk.stage,'talk')
 assert.equal(say(talk,'lambaikan tangan dong').reaction,'wave')
 assert.equal(say(talk,'ayo kita melompat').reaction,'cheer')
 assert.equal(say(talk,'aku sedih').reaction,'care')
 const animal=say(talk,'apa itu gajah')
 assert.equal(animal.picture,'🐘')
 assert.match(animal.line,/Kamu suka gajah/)
 assert.match(say(animal,'tidak suka').line,/tidak suka gajah/)
 assert.equal(say(animal,'tunjukkan apel').picture,'🍎')
 assert.equal(say(talk,'belajar buah').topic,'Buah')
 assert.equal(say(talk,'akhiri panggilan'),null)
 assert.equal(styleFrom('ganti suara jadi robot'),'Robot')
 assert.equal(styleFrom('Lumi bicara pelan'),'Lembut')
 assert.equal(styleFrom('jangan ganti ke robot'),null)
})

test('setiap kalimat latihan memiliki klip bahasa Indonesia',()=>{
 const path=relative=>new URL('../frontend/'+relative,import.meta.url)
 const phrases=JSON.parse(execFileSync(process.execPath,[fileURLToPath(path('scripts/phrases.mjs'))]))
 const index=JSON.parse(readFileSync(path('src/indonesia.json')))
 const pack=readFileSync(path('src/indonesia.bin'))
 for(const phrase of phrases){
  assert.ok(index[phrase],phrase)
  const [start,end]=index[phrase]
  assert.ok(start>=0 && end<=pack.length && end>start,phrase)
  assert.equal(pack[start],0xff)
 }
})
