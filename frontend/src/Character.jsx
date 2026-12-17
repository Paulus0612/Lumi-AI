import './characters.css'

const fur={
  Lumi:['#fff','#fffdf6','#ffe2d4','#ecc9c1'],
  Bimo:['#f8b770','#e89350','#c26a36','#aa582e'],
  Miko:['#ffce6a','#ffae40','#ec7731','#df702e']
}
const scarves={Lumi:['#b095ff','#8858f9','#6035d2'],Bimo:['#74d8ff','#3a9aff','#3164c8'],Miko:['#64ebca','#23c599','#12977b']}

function Paint({name}){
  const [light,mid,dark]=fur[name]
  const [top,scarf,edge]=scarves[name]
  return <defs>
    <radialGradient id={name+'fur'} cx=".44" cy=".28" r=".73">
      <stop stopColor={light}/><stop offset=".71" stopColor={mid}/><stop offset="1" stopColor={dark}/>
    </radialGradient>
    <linearGradient id={name+'scarf'} x2="0" y2="1">
      <stop stopColor={top}/><stop offset=".5" stopColor={scarf}/><stop offset="1" stopColor={edge}/>
    </linearGradient>
    <radialGradient id={name+'pink'} cy=".72" r=".7">
      <stop stopColor="#ffd4c0"/><stop offset=".69" stopColor="#ffaca6"/><stop offset="1" stopColor="#fb868e"/>
    </radialGradient>
    <linearGradient id={name+'eye'} x2="0" y2="1">
      <stop stopColor="#281833"/><stop offset=".74" stopColor="#462742"/><stop offset="1" stopColor="#915143"/>
    </linearGradient>
    <radialGradient id={name+'blush'}>
      <stop stopColor="#ff8390"/><stop offset=".62" stopColor="#ff8a8f" stopOpacity=".86"/><stop offset="1" stopColor="#ff9894" stopOpacity="0"/>
    </radialGradient>
    <linearGradient id={name+'gold'} x2="0" y2="1">
      <stop stopColor="#fff892"/><stop offset="1" stopColor="#ffb313"/>
    </linearGradient>
  </defs>
}

function Ear({name}){
  if(name==='Lumi')return <g transform="rotate(-12 132 118)">
    <ellipse cx="131" cy="80" rx="35" ry="73"/>
    <ellipse cx="131" cy="81" rx="20" ry="56" fill="url(#Lumipink)" stroke="none"/>
    <path d="M108 53Q111 32 125 22" stroke="#fff" strokeWidth="6" fill="none"/>
  </g>
  if(name==='Bimo')return <>
    <circle cx="84" cy="122" r="51"/><circle cx="84" cy="123" r="32" fill="#a84d2a" stroke="none"/>
    <circle cx="86" cy="129" r="29" fill="url(#Bimopink)" stroke="none"/>
  </>
  return <>
    <path d="M61 184Q31 27 83 62Q135 89 158 130Z"/>
    <path d="M73 157Q54 60 80 80Q116 105 128 129Z" fill="url(#Mikopink)" stroke="none"/>
  </>
}

function Paw({raised,cream}){
  return raised?<g transform="translate(14 5)"><g className="wave">
    <path d="M230 302Q265 284 282 252C303 216 345 239 324 281Q301 329 240 343Z"/>
    <g stroke="none" fill={cream?'#ff9b9c':'#a85440'}>
      <ellipse cx="302" cy="271" rx="12" ry="10"/>
      <circle cx="292" cy="257" r="4"/><circle cx="306" cy="251" r="4.5"/><circle cx="318" cy="260" r="4"/>
    </g>
  </g></g>:<ellipse cx="244" cy="314" rx="27" ry="44" transform="rotate(-34 244 314)"/>
}

function Face({name,wave,mood,mouth}){
  const bunny=name==='Lumi', cat=name==='Miko'
  return <g className="head">
    <g className="ears">
      <g className="ear"><Ear name={name}/></g>
      <g transform="translate(360 0) scale(-1 1)"><g className="ear other"><Ear name={name}/></g></g>
    </g>
    <path d="M52 208C52 139 103 98 180 98C257 98 308 139 308 208C308 265 250 286 180 286C110 286 52 265 52 208Z"/>
    <g stroke="none">
      {cat&&<>
        <path fill="#f27631" d="M168 98Q180 167 192 98Q179 96 168 98M137 104Q152 151 155 100ZM205 100Q208 151 223 104Z"/>
        <path fill="#fff4d9" d="M56 230Q68 202 117 211C161 219 155 169 180 169S199 219 243 211Q292 202 304 230Q281 286 180 285Q79 286 56 230"/>
      </>}
      {name==='Bimo'&&<ellipse cx="180" cy="235" rx="58" ry="40" fill="#ffdfae"/>}
      {[-1,1].map(side=><g key={side} transform={'translate(180 0) scale('+side+' 1)'}>
        <path className="brow" d="M43 165Q54 156 66 162" fill="none" stroke={bunny?'#bc847b':'#823c29'} strokeWidth="5"/>
        <ellipse cx="84" cy="226" rx="29" ry="16" fill={'url(#'+name+'blush)'}/>
        <path d="M77 223l-3 5m12-5-3 5m12-5-3 5" stroke="#ffe0cc" strokeWidth="2.6" opacity=".78"/>
        <path className="smiling-eye" d="M37 202Q55 175 73 202" stroke="#472139" strokeWidth="8" fill="none"/>
        <g className="eye">
          <ellipse cx="55" cy="201" rx="17.8" ry="22" fill={'url(#'+name+'eye)'} stroke="#3d2337" strokeWidth="1.6"/>
          <circle cx={55-side*5} cy="192" r="6.4" fill="#fff"/>
          <circle cx={55+side*7} cy="207" r="3" fill="#fff7db"/>
        </g>
        {cat&&<path d="M103 221l33-7m-33 16 31 8" fill="none" stroke="#9b4931" strokeWidth="3.6"/>}
      </g>)}
      <g fill={name==='Bimo'?'#5c2f34':'#cf6869'}>
        <path d="M171 211Q180 207 189 211Q194 215 183 221Q180 223 177 221Q166 215 171 211"/>
        <ellipse cx="177" cy="213" rx="4" ry="1.6" fill="#fff" opacity=".56"/>
      </g>
      {mood==='listening'?<path d="M162 233Q180 248 198 233" stroke="#552537" strokeWidth="5" fill="none"/>:
        <g className="mouth" ref={mouth}>
          <path d="M161 230Q180 234 199 230C196 263 164 263 161 230Z" fill="#572439" stroke="#572439" strokeWidth="4"/>
          <path d="M167 246Q180 235 193 246Q181 263 167 246" fill="#ff848b"/>
        </g>}
    </g>
    {wave&&<path d="M88 152Q101 135 117 131" stroke="white" strokeWidth="8" opacity=".34" fill="none"/>}
  </g>
}

export default function Character({name,mood,wave,mouth,reaction='',closeUp=false}){
  const cream=name==='Lumi'
  return <svg className={'character '+name+' '+mood+' '+reaction+(wave?' happy':'')} viewBox={closeUp?(name==='Lumi'?'7 -9 346 331':'7 37 346 290'):'0 0 360 403'}  aria-hidden="true">
    <Paint name={name}/>
    <ellipse className="shadow" cx="180" cy="379" rx="122" ry="15" fill="#388949" opacity=".23"/>
    <g className="body" fill={'url(#'+name+'fur)'} stroke={fur[name][3]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {name==='Miko'&&<g className="tail" strokeWidth="34" fill="none">
        <path d="M236 352Q331 351 320 293" stroke="#f68834"/>
        <path d="M320 300l-1-14" stroke="#ffedcc"/>
      </g>}
      <g transform="translate(360 0) scale(-1 1)"><Paw/></g>
      <Paw raised={wave||(!closeUp&&mood==='speaking')} cream={cream}/>
      <ellipse cx="180" cy="311" rx="80" ry="70"/>
      <ellipse cx="180" cy="332" rx="52" ry="43" fill={cream?'#fff':'#ffebca'} stroke="none"/>
      {[1,-1].map(side=><g key={side} transform={'translate(180 0) scale('+side+' 1)'}>
        <ellipse cx="66" cy="349" rx="38" ry="43" transform="rotate(30 66 349)"/>
        <g fill={cream?'#ffbab5':name==='Bimo'?'#a85035':'#ffcf9a'} stroke="none">
          <ellipse cx="69" cy="357" rx="18" ry="14" transform="rotate(25 69 357)"/>
          <circle cx="55" cy="335" r="5"/><circle cx="72" cy="331" r="5.5"/><circle cx="88" cy="340" r="5"/>
        </g>
      </g>)}
      <g fill={'url(#'+name+'scarf)'} stroke={scarves[name][2]}>
        <path d="M147 281Q144 325 111 335L116 319L105 311Q126 308 128 276Z"/>
        <path d="M101 256Q182 280 259 256Q273 282 251 291Q185 314 109 291Q87 282 101 256Z"/>
        <path d="M111 282Q165 302 221 290" stroke={scarves[name][0]} strokeWidth="4" fill="none"/>
      </g>
      <Face {...{name,wave,mood,mouth}}/>
      <g transform="translate(180 301)" stroke="#ed9224" strokeWidth="3" fill={'url(#'+name+'gold)'}>
        <path d="M-4-17Q0-26 4-17L9-10L18-9Q26-7 19 0L14 6L15 15Q15 22 8 18L0 14L-8 18Q-16 22-15 14L-14 6L-20 0Q-27-7-18-9L-9-10Z"/>
        <path d="M-5-7L0-15" stroke="#fff"/>
      </g>
    </g>
  </svg>
}
