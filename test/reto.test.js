import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { handlers, codigo, CODIGO } from '../lib/reto.js'; import { REGLAS } from '../lib/tabla.js'; import { memoryReto } from './memory.js';
const laps = JSON.parse(fs.readFileSync(new URL('./vueltas.json', import.meta.url))), id = 'a'.repeat(32);
const body = (i, x = {}) => ({ i, n: 'Pepa', t: laps[i].t, d: laps[i].d, id, reg: REGLAS, ...x });
const post = (h, b) => h.POST(new Request('http://x/api/reto', { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b) })), get = (h, c) => h.GET(new Request('http://x/api/reto?c=' + c));
test('crea un código corto y devuelve la misma vuelta', async () => {
  const s = memoryReto(), h = handlers(s), r = await post(h, body(10)), { c } = await r.json(); assert.equal(r.status, 200); assert.match(c, CODIGO);
  const t = await (await get(h, c.toLowerCase())).text(), q = JSON.parse(t); assert.equal(q.i, 10); assert.equal(q.n, 'Pepa'); assert.equal(q.d, laps[10].d); assert.ok(!t.includes(id)); assert.ok(![...s.m.values()].join().includes(id));
});
test('el mismo reto repite código y otro reto no', async () => {
  const s = memoryReto(), h = handlers(s), c = async b => (await (await post(h, b)).json()).c, a = await c(body(3)); assert.equal(await c(body(3)), a); assert.notEqual(await c(body(3, { n: 'Ana' })), a); assert.equal(s.m.size, 2);
});
test('si el código está ocupado usa otro', async () => {
  const s = memoryReto(), h = handlers(s), r = { i: 3, n: 'Pepa', t: Math.round(laps[3].t * 100) / 100, d: laps[3].d }; s.m.set(codigo(r), JSON.stringify({ ...r, n: 'Otra' }));
  assert.equal((await (await post(h, body(3))).json()).c, codigo(r, 1)); assert.equal(JSON.parse(s.m.get(codigo(r))).n, 'Otra');
});
test('rechaza códigos y vueltas falsas', async () => {
  const h = handlers(memoryReto()); for (const c of ['', 'abc', 'AEIOU1', '../../x', 'BCDFGHJ']) assert.equal((await get(h, encodeURIComponent(c))).status, 400, c); assert.equal((await get(h, 'BCDFGH')).status, 404);
  assert.equal((await post(h, body(3, { t: 3 }))).status, 400); assert.equal((await post(h, '{malo')).status, 400); assert.equal((await post(h, 'x'.repeat(25000))).status, 413);
});
test('si el almacén falla responde 503', async () => { const h = handlers({ read() { throw Error('caído'); } }), l = console.error; console.error = () => {}; assert.equal((await post(h, body(3))).status, 503); assert.equal((await get(h, 'BCDFGH')).status, 503); console.error = l; });
