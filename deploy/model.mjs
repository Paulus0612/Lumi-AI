// This file is bundled with the trained index and the browser classifier by prepare.mjs.
export default {
  async fetch(request) {
    const path = new URL(request.url).pathname
    if (request.method === 'GET') {
      if (path === '/api/model') return Response.json(model)
      if (path === '/' || path === '/api/health') {
        return Response.json({ok:true, service:'lumi-model', model_version:model.version, samples:model.rows.length})
      }
    }
    // Developer endpoint only. App inference runs in the browser.
    if (request.method === 'POST' && path === '/api/predict') {
      const invalid = () => Response.json({error:'Teks tidak valid'}, {status:422})
      if (Number(request.headers.get('content-length')) > 2048) return invalid()
      const payload = await request.json().catch(() => null)
      if (typeof payload?.text !== 'string' || !payload.text.trim() ||
          payload.text.length > 160 || Object.keys(payload).length !== 1) return invalid()
      return Response.json({intent:classify(model, payload.text)})
    }
    return new Response(null, {status:404})
  }
}
