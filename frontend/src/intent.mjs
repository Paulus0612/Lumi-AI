// Browser-side inference keeps child answers off the application server.
export function classify(model,text){
 const words=new Set((text.toLowerCase().match(/[a-z]+/g)||[]).map(w=>w==='ulangi'?'ulang':w))
 if(!words.size||words.has('jangan')||words.has('bukan'))return 'answer'
 const scores={}
 for(const [label,row] of model.rows){
  const matches=row.filter(i=>words.has(model.vocab[i])).length
  const score=matches/Math.sqrt(row.length*words.size)
  scores[label]=Math.max(scores[label]||0,score)
 }
 const [[best,score],[,second]]=Object.entries(scores).sort((a,b)=>b[1]-a[1])
 return score>=model.threshold && score-second>=model.margin ? best : 'answer'
}
