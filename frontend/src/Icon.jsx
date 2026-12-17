const paths={
  sound:'M11 4 5.5 9H3v6h2.5l5.5 5z M15 8a6 6 0 0 1 0 8 M18 4.5a10 10 0 0 1 0 15',
  quiet:'M11 4 5.5 9H3v6h2.5l5.5 5z M16 10l5 5m0-5-5 5',
  users:'M14 20v-1a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v1 M11.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M16 4.5a3.5 3.5 0 0 1 0 6.5 M17 14a5 5 0 0 1 5 5v1',
  mic:'M9 5a3 3 0 1 1 6 0v7a3 3 0 1 1-6 0z M5 11a7 7 0 0 0 14 0 M12 18v4 M9 22h6',
  muted:'M9 5a3 3 0 0 1 6 0v5 M9 9v3a3 3 0 0 0 5 2 M5 11a7 7 0 0 0 12 5 M19 12v-1 M12 18v4 M9 22h6 M2 2l20 20',
  video:'M2 7q0-2 2-2h9q2 0 2 2v10q0 2-2 2H4q-2 0-2-2z M18 10l4-3v10l-4-3z',
  hangup:'M2 15q-1-2 1-4c4-4 14-4 18 0q2 2 1 4l-1 1-5-2v-2q-4-1-8 0v2l-5 2z',
  check:'M5 12l4 4L19 6',
  x:'M6 6l12 12M18 6 6 18',
  again:'M4 4v6h6 M4 10a8.5 8.5 0 1 1 1 7',
  hint:'M9 17c0-4-4-4-4-8a7 7 0 1 1 14 0c0 4-4 4-4 8z M10 21h4',
  arrow:'M4 12h15 M13 5l7 7-7 7',
  hand:'M8 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-13 4l-4-7q1-3 3-1l2 3z'
}
export default function Icon({name,size=24}){
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={['video','hangup'].includes(name)?'currentColor':'none'}
    stroke="currentColor" strokeWidth={name==='check'?3:2.2} strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}
