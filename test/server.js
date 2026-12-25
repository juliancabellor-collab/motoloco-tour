// Servidor local con la tabla en memoria: npm run dev
import http from 'node:http'; import fs from 'node:fs'; import { handlers } from '../lib/tabla.js'; import { memory } from './memory.js';
const api = handlers(memory()), page = new URL('../public/index.html', import.meta.url);
http.createServer(async (q, r) => {
  if (!q.url.startsWith('/api/tabla')) { r.setHeader('content-type', 'text/html; charset=utf-8'); return r.end(fs.readFileSync(page)); }
  const parts = []; for await (const c of q) parts.push(c);
  const f = api[q.method], o = f ? await f(new Request('http://localhost' + q.url, { method: q.method, body: q.method === 'POST' ? Buffer.concat(parts) : undefined })) : new Response('', { status: 405 });
  r.writeHead(o.status, Object.fromEntries(o.headers)); r.end(await o.text());
}).listen(+process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
