// The only public service. A client cannot choose an upstream URL, account or method.
const clients = new Set(['https://appassets.androidplatform.net','http://127.0.0.1:28765'])
const routes = new Map([
  ['/api/health','GET'], ['/api/model','GET'],
  ['/api/device/pair','POST'], ['/api/device/sync','POST'], ['/api/device/unlink','POST']
])

async function smallBody(request) {
  if (!request.body || Number(request.headers.get('content-length'))>256) return null
  const reader = request.body.getReader()
  const bytes = new Uint8Array(256)
  let used=0
  for (;;) {
    const {done,value}=await reader.read()
    if (done) break
    if (used+value.length>bytes.length) {await reader.cancel();return null}
    bytes.set(value,used)
    used+=value.length
  }
  return JSON.parse(new TextDecoder().decode(bytes.subarray(0,used)))
}

export default {
  async fetch(request,env) {
    const url=new URL(request.url)
    const origin=request.headers.get('Origin')
    if(origin&&!clients.has(origin))return new Response(null,{status:403})
    const headers={'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'}
    if(origin)headers['Access-Control-Allow-Origin']=origin
    const reply=(data,status=200)=>Response.json(data,{status,headers})
    const path=url.pathname
    if(path==='/'&&request.method==='GET')return reply({service:'Lumi AI',release:'2.2.0'})
    const method=routes.get(path)
    if(!method||url.search)return reply({error:'Rute tidak tersedia'},404)
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{
      ...headers,'Access-Control-Allow-Methods':method+', OPTIONS',
      'Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'3600'
    }})
    if(request.method!==method)return reply({error:'Metode tidak tersedia'},405)
    const options={method,redirect:'manual',signal:AbortSignal.timeout(11000),
      headers:{'OAI-Sites-Authorization':'Bearer '+env.SERVICE_TOKEN}}
    if(method==='POST'){
      const data=await smallBody(request).catch(()=>null)
      const valid=path.endsWith('/pair')?/^[A-HJ-NP-Z2-9]{12}$/.test(data?.code):
        /^[0-9a-f]{64}$/.test(data?.token)
      if(!valid)return reply({error:'Permintaan tidak valid'},400)
      options.headers['Content-Type']='application/json'
      options.body=JSON.stringify(data)
    }
    try {
      const response=await fetch(new URL(path,env.SERVICE_ORIGIN),options)
      if(!response.headers.get('content-type')?.includes('application/json') ||
         ![200,400,401,403,422,429].includes(response.status))throw Error()
      return reply(await response.json(),response.status)
    } catch {
      return reply({error:'Layanan tidak tersedia'},503)
    }
  }
}
