// Gate private service access on the server. Never forward arbitrary URLs, cookies or user headers.
export default {
  async fetch(request,env) {
    const url = new URL(request.url)
    const path = url.pathname
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(request)
    const method = request.method
    if(path==='/api/account'&&method==='GET'){
      const signedIn=!!request.headers.get('oai-authenticated-user-id')
      return Response.json({signedIn},{status:signedIn?200:401,headers:{'Cache-Control':'no-store'}})
    }
    const headers = {'OAI-Sites-Authorization':'Bearer '+env.SERVICE_TOKEN}
    const options = {method,headers,redirect:'manual',signal:AbortSignal.timeout(10000)}
    if ((path==='/api/progress' && ['GET','PUT','PATCH','DELETE'].includes(method)) ||
        (path==='/api/devices' && ['GET','POST','DELETE'].includes(method))) {
      const user = request.headers.get('oai-authenticated-user-id')
      if (!user || (method!=='GET' && request.headers.get('origin')!==url.origin))
        return new Response(null,{status:403})
      const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode('lumi-v1:'+user))
      headers['X-Lumi-Account'] = Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
      if (method==='PUT'||method==='PATCH') {
        headers['Content-Type']='application/json'
        options.body=await request.text()
        if(options.body.length>64) return new Response(null,{status:413})
      }
    } else if (method!=='GET' || !['/api/model','/api/health'].includes(path))
      return new Response(null,{status:404})
    try {
      const upstream=await fetch(new URL(path,env.SERVICE_ORIGIN),options)
      if (!upstream.headers.get('content-type')?.includes('application/json')) throw Error()
      return Response.json(await upstream.json(),{status:upstream.status,headers:{'Cache-Control':'no-store'}})
    } catch {
      return Response.json({error:'Layanan belum tersedia'},{status:503})
    }
  }
}
