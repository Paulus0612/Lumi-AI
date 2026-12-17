function Cloud({className}){
  return <svg viewBox="0 0 300 126" className={'cloud '+className}>
    <path fill="#e4f7ff" d="M45 120C-15 120-7 70 41 67C47 33 71 27 97 36C125-10 199-7 205 50C226 42 247 50 253 72C302 69 310 119 262 120Z"/>
    <path fill="#fff" d="M45 111C-15 111-7 63 41 61C47 27 71 21 97 30C125-16 199-9 205 44C226 36 247 44 253 66C302 63 310 110 262 111Z"/>
  </svg>
}

function Balloon(){
  return <svg className="balloon" viewBox="0 0 140 185">
    <g transform="rotate(10 70 90)">
      <path stroke="#ae7648" fill="none" strokeWidth="3" d="M51 121L59 151M89 121L81 151M70 125V151"/>
      <path fill="#c27b42" d="M54 149H86L83 168Q70 177 57 168Z"/>
      <rect x="51" y="146" width="38" height="8" rx="4" fill="#ffaa50"/>
      <path fill="#fc8075" d="M55 132C46 111 9 98 9 60C9-11 131-11 131 60C131 98 95 111 85 132Z"/>
      <path fill="#fff7c6" d="M60 132C56 112 31 94 31 58C31-11 109-11 109 58C109 94 84 112 80 132Z"/>
      <path fill="#ffaf37" d="M67 132C66 112 56 94 56 58C56-11 84-11 84 58C84 94 74 112 73 132Z"/>
      <path fill="#ed645e" opacity=".19" d="M55 132C47 116 27 103 16 86Q105 109 127 38C145 84 98 108 85 132Z"/>
      <rect x="51" y="125" width="38" height="9" rx="4" fill="#e56549"/>
      <path d="M21 56Q23 38 41 25" fill="none" stroke="#fff" opacity=".45" strokeWidth="7" strokeLinecap="round"/>
    </g>
  </svg>
}

const flowers=[
  [16,288,1.2],[60,345,.75],[142,312,.86],[77,430,1.3],[210,402,1.2],[274,354,.55],[353,444,.75],
  [469,380,.5],[524,459,1],[935,445,.65],[1027,373,.45],[1139,428,1],[1214,341,.65],[1282,400,1.2],[1400,418,1.55],[1358,330,.75],[1435,280,.88]
]
function Meadow(){
  return <svg className="meadow" preserveAspectRatio="none" viewBox="0 0 1440 460">
    <defs>
      <linearGradient id="hill" x2="0" y2="1"><stop stopColor="#92e6b6"/><stop offset="1" stopColor="#42c5a4"/></linearGradient>
      <linearGradient id="grass" x2="0" y2="1"><stop stopColor="#d9f99c"/><stop offset=".5" stopColor="#b7f18a"/><stop offset="1" stopColor="#82e296"/></linearGradient>
      <linearGradient id="leaf" x2="0" y2="1"><stop stopColor="#7cdf89"/><stop offset="1" stopColor="#35be87"/></linearGradient>
      <g id="tree">
        <path d="M-45-78C-45-133-27-174 0-174S46-129 46-78C46-19-45-19-45-78" fill="url(#leaf)"/>
        <path d="M0 0V-109M0-72L-15-87M0-92L12-105" stroke="#3ca680" strokeWidth="7" fill="none" strokeLinecap="round"/>
        <ellipse cx="-16" cy="-139" rx="9" ry="14" fill="#9def94" transform="rotate(30 -16 -139)"/>
      </g>
      <g id="daisy">
        <path d="M0 0q-7 15 0 44" fill="none" stroke="#41b17f" strokeWidth="4"/>
        <path fill="#3dbc7e" d="M-1 38Q-23 36-20 19Q-5 21-1 38M-3 32Q3 12 16 12Q15 27-3 32"/>
        {[0,72,144,216,288].map(n=><ellipse key={n} rx="8" ry="10" cy="-10" fill="currentColor" transform={'rotate('+n+')'}/>)}
        <circle r="7" fill="#ffb734"/><circle r="5" fill="#ffdb44" cy="-1"/>
      </g>
      <path id="tuft" d="M-14 0Q-15-14-3 0Q-2-24 2 0Q17-18 11 0" fill="#64d586"/>
      <g id="edge">
        <use href="#tree" transform="translate(56 215) scale(1.12)"/>
        <use href="#tree" transform="translate(138 211) scale(.68)"/>
        <path fill="#75d992" d="M0 130Q40 104 61 162Q111 137 122 177Q177 151 201 219L0 248Z"/>
        <path fill="#51cc93" d="M0 137Q36 119 52 176Q98 146 114 206L0 254Z"/>
      </g>
    </defs>
    <path fill="#a2e9de" d="M0 129Q168-10 301 74Q467 185 626 131T939 104Q1110 86 1190 48T1440 77V413H0Z"/>
    <path fill="url(#hill)" d="M0 53Q134 39 308 148Q479 223 705 161Q916 113 1060 152Q1136 171 1250 100T1440 67V414H0Z"/>
    <use href="#edge"/><use href="#edge" transform="translate(1440 20) scale(-1 1)"/>
    <path fill="#a5ec88" d="M0 190Q168 152 424 231H1000Q1230 162 1440 181V400H0Z"/>
    <path fill="url(#grass)" d="M0 241Q718 112 1440 240V460H0Z"/>
    <path fill="#93e77b" opacity=".64" d="M0 234Q364 267 516 472H0ZM1440 258Q1156 237 953 461H1440Z"/>
    {Array.from({length:54},(_,i)=><g key={i} transform={'translate('+((i*271)%1440)+' '+(225+((i*i*57)%240))+')'}>
      {i%3?<ellipse fill="#ffffb0" rx={i%2?5:3} ry="3"/>:<use href="#tuft"/>}
    </g>)}
    {flowers.map(([x,y,s],i)=><use key={i} href="#daisy" color={['#fff','#fff077','#ff8ead','#fff','#fff'][i%5]}
      transform={'translate('+x+' '+y+') rotate('+(i%2?-15:14)+') scale('+s+')'}/>)}
  </svg>
}

export default function Landscape(){
  return <div className="landscape" aria-hidden="true">
    <div className="rainbow">
      <svg viewBox="0 0 300 160">{['#ff959b','#ffbb7e','#ffe787','#89e3ad','#77c9ff','#b597fa'].map((c,i)=>{
        const r=140-13*i
        return <circle key={c} cx="150" cy="158" r={r} stroke={c} strokeWidth="14" fill="none"/>
      })}</svg>
      <Cloud className="right-arc"/>
    </div>
    <Cloud className="left-arc"/><Cloud className="high"/><Cloud className="far"/>
    <Cloud className="east"/><Balloon/>
    <Meadow/>
    {['one','two','three','four','five','six'].map(cls=><i key={cls} className={'spark '+cls}/>)}
  </div>
}
