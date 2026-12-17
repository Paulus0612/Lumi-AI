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
