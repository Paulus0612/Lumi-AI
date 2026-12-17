// Each row contains an illustration, a target, a contextual clue and accepted aliases.
export const topics = {
 Buah:[
 ['🍎','apel','Buah merah yang renyah.','apel merah'],
 ['🍌','pisang','Kulitnya kuning dan bentuknya melengkung.'],
 ['🍊','jeruk','Buah bulat yang bisa diperas jadi jus.','jeruk manis'],
 ['🍇','anggur','Buah kecil yang tumbuh bergerombol.'],
 ['🍉','semangka','Kulitnya hijau dan dagingnya merah.'],
 ['🍓','stroberi','Buah merah dengan bintik kecil.','strawberry|stoberi'],
 ['🍍','nanas','Buah yang punya mahkota daun.'],
 ['🥭','mangga','Buah manis dengan satu biji besar.'],
 ['🍐','pir','Buah yang bagian bawahnya lebih lebar.','pear'],
 ['🥑','alpukat','Daging buahnya hijau lembut.','avokad|alpokat']],
 Hewan:[
 ['🐱','kucing','Hewan ini berbunyi meong.','pus|meong'],
 ['🐶','anjing','Hewan ini menggonggong.','guk guk'],
 ['🐰','kelinci','Telinganya panjang dan suka melompat.'],
 ['🐮','sapi','Hewan ini berbunyi moo.','moo'],
 ['🐘','gajah','Hidungnya panjang, namanya belalai.'],
 ['🐥','ayam','Anaknya berbunyi ciap-ciap.','anak ayam'],
 ['🐟','ikan','Hewan ini berenang dengan sirip.'],
 ['🦆','bebek','Hewan ini bersuara wek-wek.','itik'],
 ['🦋','kupu-kupu','Sayapnya indah dan sering hinggap di bunga.','kupu kupu|kupu'],
 ['🐢','kura-kura','Ada tempurung di punggungnya.','kura kura|kura']],
 Warna:[
 ['🔴','merah','Seperti warna tomat matang.'],['🟡','kuning','Seperti kulit pisang matang.'],
 ['🟢','hijau','Seperti warna daun segar.'],['🔵','biru','Seperti langit yang cerah.'],
 ['🟣','ungu','Seperti warna terong.'],['🟠','jingga','Seperti kulit jeruk.','oranye|oren|orange'],
 ['⚫','hitam','Seperti arang.'],['⚪','putih','Seperti susu.'],
 ['🟤','cokelat','Seperti batang pohon.','coklat'],['🩷','merah muda','Seperti bunga sakura.','pink|merah jambu']]
}
export function clean(s){
 return s.toLowerCase().replace(/[^a-z ]/g,' ').trim().replace(/\s+/g,' ')
}
function features(s){
 const x=new Set()
 for(const word of s.split(' ')){
  const w='^'+word+'$'
  for(let i=0;i<w.length-1;i++) x.add(w.slice(i,i+2))
 }
 return x
}
// Nearest-neighbour classifier, restricted to examples from the active lesson.
const models=Object.fromEntries(Object.entries(topics).map(([topic,rows])=>[topic,
 rows.flatMap(([,label,,aliases=''])=>[label,...aliases.split('|').filter(Boolean)]
 .map(a=>({label,phrase:clean(a),vector:features(clean(a))}))) ]))
export function predict(topic,input){
 const s=clean(input.slice(0,160)).replace(/\b(ini|itu|adalah|aku|suka|namanya|warna|warnanya|buah|hewan|lumi|jawabannya|seekor|sebuah|si|lihat|saya|pilih|yang|ya)\b/g,' ').trim().replace(/\s+/g,' ')
 if(!s || /\b(bukan|tidak|enggak|nggak|atau|dan)\b/.test(s)) return null
 const v=features(s), scores=new Map()
 for(const {label,phrase,vector} of models[topic]){
  if(s===phrase) return label
  if(s.includes(' ') || phrase.includes(' ') || s.length<4) continue
  const matches=[...v].filter(k=>vector.has(k)).length
  scores.set(label,Math.max(scores.get(label)||0,2*matches/(v.size+vector.size)))
 }
 const [a,b]=[...scores].sort((x,y)=>y[1]-x[1])
 return a && a[1]>=.72 && a[1]-(b?.[1]||0)>.14 ? a[0] : null
}
export function reply(topic,row,input){
 const answer=predict(topic,input), word=row[1]
 if(answer===word) return {ok:true,text:'Iya, '+word+'! '+row[2]}
 return {ok:false,text:(answer?'Coba lihat lagi. ':'Aku belum yakin. ')+row[2]+' Coba sebut namanya.'}
}

export function command(input){
 const words=clean(input).replace(/\b(lumi|bimo|miko|tolong|dong)\b/g,'').trim().replace(/\s+/g,' ')
 if(/^(?:(?:aku|saya) )?(?:mau )?(?:keluar|berhenti|selesai|kembali|tutup telepon|sudah cukup|sudah dulu|istirahat|capek|dadah)(?: dulu)?$/.test(words)) return 'stop'
 if(['ulang','ulangi','coba ulangi','ulang lagi','sekali lagi'].includes(words)) return 'repeat'
 if(['bantu','bantu aku','tidak tahu','aku tidak tahu','gak tahu','aku bingung','petunjuk'].includes(words)) return 'help'
 if(['lanjut','lewati','berikutnya','ganti gambar','selanjutnya'].includes(words))return 'next'
 return null
}
