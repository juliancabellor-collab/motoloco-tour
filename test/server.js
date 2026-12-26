// Servidor local con la tabla en memoria: npm run dev
import http from 'node:http'; import fs from 'node:fs'; import { handlers } from '../lib/tabla.js'; import { memory } from './memory.js';
const api = handlers(memory()), dir = new URL('../public/', import.meta.url);
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' };
http.createServer(async (q, r) => {
  if (!q.url.startsWith('/api/tabla')) {
    const n = q.url.split('?')[0].slice(1) || 'index.html', t = types[n.split('.').pop()];
    if (!/^[\w-]+\.\w+$/.test(n) || !t || !fs.existsSync(new URL(n, dir))) { r.writeHead(404); return r.end(); }
    r.setHeader('content-type', t); return r.end(fs.readFileSync(new URL(n, dir)));
  }
  const parts = []; for await (const c of q) parts.push(c);
  const f = api[q.method], o = f ? await f(new Request('http://localhost' + q.url, { method: q.method, body: q.method === 'POST' ? Buffer.concat(parts) : undefined })) : new Response('', { status: 405 });
  r.writeHead(o.status, Object.fromEntries(o.headers)); r.end(await o.text());
}).listen(+process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
