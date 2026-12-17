export const styles={
  Ceria:{pitch:1.25,rate:.92,speed:1.13,tone:2,gap:.12},
  Hangat:{pitch:.88,rate:.82,speed:.94,tone:-2.5,gap:.18},
  Lincah:{pitch:1.48,rate:1.02,speed:1.23,tone:3.5,gap:.1},
  Lembut:{pitch:1.06,rate:.75,speed:1.01,tone:-4,gap:.28},
  Robot:{pitch:.95,rate:.85,speed:1.04,tone:1,gap:.2,robot:true}
}

export const supportsMic=Boolean(window.LumiAndroid?.available()||window.SpeechRecognition||window.webkitSpeechRecognition)

export function indonesianVoices(){
  const voices=window.speechSynthesis?.getVoices()||[]
  return voices.filter(v=>/^id([-_]|$)/i.test(v.lang)).sort((a,b)=>Number(b.localService)-Number(a.localService))
}
