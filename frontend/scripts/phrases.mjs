// Enumerate the lesson's scripted responses without microphone or user data.
import {topics} from '../src/brain.mjs'
import {welcome,answerTurn,finish,advance,friends,previewLine,retryLine} from '../src/lesson.mjs'
import {sentences} from '../src/sentences.mjs'
import {introduction} from '../src/nickname.mjs'

import {voicePrompts,againPrompt,invitation} from '../src/conversation.mjs'
const phrases=new Set()
function add(line){
  for(const part of sentences(line))phrases.add(part)
}
add(finish().line)
add(finish(true).line)
add(retryLine)
add('Senang bertemu denganmu!')
add(againPrompt)
add(invitation)
for (const prompt of Object.values(voicePrompts))add(prompt)
const config={log:{},name:'Lumi',chat:true}
for(const name of Object.keys(friends)){
  add(previewLine(name))
  add(introduction(name).line)
  const start=welcome(name)
  add(start.line)
  for(const text of ['halo','apa kabar','siapa kamu','makasih','kamu lucu','aku sedih','kamu suka apa','bingung','ngobrol','tos','ayo lompat','mengantuk']){
    add(answerTurn(start,text,{...config,name}).line)
  }
}
for(const [topic,rows] of Object.entries(topics)){
  const game={topic,deck:rows.map(card=>({card}))}
  for(const [index,[,word]] of rows.entries()){
    const turn=advance({...game,index:index-1})
    if(index<5)add(turn.line)
    if(index===1)add(advance({...game,index:0},true).line)
    for(const input of ['apa itu '+word,'bantu aku','salah',rows[(index+1)%rows.length][1]]){
      add(answerTurn(turn,input,config).line)
    }
    const follow=answerTurn(turn,word,config)
    add(follow.line)
    for(const input of ['suka','tidak suka','belum tahu','bantu aku']){
      add(answerTurn(follow,input,config).line)
    }
  }
}
console.log(JSON.stringify([...phrases].sort()))
