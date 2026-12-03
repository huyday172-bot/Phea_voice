import * as tts from '../Functions/api/tts.js';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/tts') {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
      const name = 'onRequest' + request.method.charAt(0) + request.method.slice(1).toLowerCase();
      const handler = tts[name] || tts.onRequest;
      if (!handler) return new Response('Method not allowed', { status: 405, headers: CORS });
      const context = {
        request, env, params: {}, data: {},
        waitUntil: (p) => ctx.waitUntil(p),
        passThroughOnException: () => {},
        next: () => env.ASSETS.fetch(request)
      };
      const res = await handler(context);
      const h = new Headers(res.headers);
      for (const k in CORS) h.set(k, CORS[k]);
      return new Response(res.body, { status: res.status, headers: h });
    }
    return env.ASSETS.fetch(request);
  }
};
