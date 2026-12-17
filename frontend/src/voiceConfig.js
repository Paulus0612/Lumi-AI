export const styles={
  Ceria:{pitch:1.25,rate:.92,speed:1.13},
  Hangat:{pitch:.88,rate:.82,speed:.94},
  Lincah:{pitch:1.48,rate:1.02,speed:1.23},
  Lembut:{pitch:1.06,rate:.75,speed:1.02}
}

export const supportsMic=Boolean(window.SpeechRecognition||window.webkitSpeechRecognition)

export function indonesianVoices(){
  const voices=window.speechSynthesis?.getVoices()||[]
  return voices.filter(v=>/^id([-_]|$)/i.test(v.lang)).sort((a,b)=>Number(b.localService)-Number(a.localService))
}
