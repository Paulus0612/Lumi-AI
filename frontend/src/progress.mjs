// Stable bit positions for the first 30 lesson cards. Never reuse an existing position.
const vocabulary={
  Buah:'apel pisang jeruk anggur semangka stroberi nanas mangga pir alpukat'.split(' '),
  Hewan:'kucing anjing kelinci sapi gajah ayam ikan bebek kupu-kupu kura-kura'.split(' '),
  Warna:['merah','kuning','hijau','biru','ungu','jingga','hitam','putih','cokelat','merah muda']
}
export function encodeProgress(log){
  let bits=0
  Object.entries(vocabulary).forEach(([topic,words],t)=>words.forEach((word,i)=>{
    if(log[topic]?.includes(word))bits|=1<<(10*t+i)
  }))
  return bits
}
export function mergeProgress(log,bits){
  if(!Number.isInteger(bits)||bits<0||bits>=2**30)throw Error('Progres tidak valid')
  const merged={...log}
  Object.entries(vocabulary).forEach(([topic,words],t)=>{
    const known=words.filter((_,i)=>bits&(1<<(10*t+i)))
    merged[topic]=[...new Set([...(log[topic]||[]),...known])]
  })
  return merged
}
