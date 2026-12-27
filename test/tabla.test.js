import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { validate, merge, handlers, FIN, TOP, REGLAS } from '../lib/tabla.js'; import { memory } from './memory.js';
const laps = JSON.parse(fs.readFileSync(new URL('./vueltas.json', import.meta.url))), id = n => n.toString(16).padStart(32, '0');
const body = (i, n = 1, x = {}) => ({ i, n: 'Piloto ' + n, t: laps[i].t, d: laps[i].d, id: id(n), reg: REGLAS, ...x });
const post = (h, b) => h.POST(new Request('http://x/api/tabla', { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b) }));
test('las metas coinciden con el juego', () => assert.deepEqual(FIN, laps.map(l => l && l.fin)));
test('acepta una vuelta real en cada pista', () => laps.forEach((l, i) => l && assert.equal(validate(body(i)).error, undefined, 'pista ' + i)));
test('rechaza datos inventados', () => {
  const bad = [body(3, 1, { reg: undefined }), null, [], {}, body(3, 1, { i: 8 }), body(3, 1, { i: 0 }), body(3, 1, { i: '3' }), body(3, 1, { t: 3 }), body(3, 1, { t: laps[3].t - 5 }), body(3, 1, { t: NaN }), body(3, 1, { t: '40' }), body(3, 1, { n: '<>' }), body(3, 1, { id: 'x' }), body(3, 1, { d: laps[3].d.slice(0, 400) }), body(3, 1, { d: '<script>' }), body(3, 1, { d: '9' + laps[3].d.slice(1).replace(/^.{3}/, '///') })];
  bad.forEach((b, k) => assert.ok(validate(b).error, 'caso ' + k));
  assert.equal(validate(body(3, 1, { n: ' <b>Ñandú</b>  loco largo' })).entry.n, 'bÑandúb loco');
});
test('un lugar por jugador y solo su mejor tiempo', () => {
  const a = { k: 'a', n: 'A', t: 40, d: '' }; assert.equal(merge([a], { ...a, t: 41 }), null);
  assert.equal(merge([a], { ...a, t: 41, n: 'B' })[0].t, 40); assert.deepEqual(merge([a], { ...a, t: 39 }).map(q => q.t), [39]);
  const full = Array.from({ length: TOP }, (_, k) => ({ k: 'k' + k, n: 'n', t: 30 + k, d: '' }));
  assert.equal(merge(full, { k: 'z', n: 'z', t: 99, d: '' }), null); assert.equal(merge(full, { k: 'z', n: 'z', t: 1, d: '' }).length, TOP);
});
test('la API guarda, ordena y no revela la clave', async () => {
  const h = handlers(memory()); let r = await post(h, body(3, 1)); assert.equal(r.status, 200); assert.equal((await r.json()).pos, 1);
  const g = await h.GET(new Request('http://x/api/tabla?i=3')), t = await g.text(); assert.equal(JSON.parse(t).list.length, 1); assert.ok(!t.includes('"k"') && !t.includes(id(1)));
  assert.equal((await post(h, '{malo')).status, 400); assert.equal((await post(h, 'x'.repeat(25000))).status, 413); assert.equal((await h.GET(new Request('http://x/api/tabla?i=99'))).status, 400); assert.equal((await h.GET(new Request('http://x/api/tabla?i=0'))).status, 400); assert.equal((await h.GET(new Request('http://x/api/tabla'))).status, 400);
});
test('la pista 10 (Concepción) se guarda y se lee', async () => {
  const h = handlers(memory()); assert.equal((await (await post(h, body(10))).json()).pos, 1);
  assert.equal((await (await h.GET(new Request('http://x/api/tabla?i=10'))).json()).list.length, 1);
});
test('guardados simultáneos no se pisan', async () => {
  const h = handlers(memory()), rs = await Promise.all([1, 2, 3, 4].map(n => post(h, body(4, n)))); assert.deepEqual(rs.map(r => r.status), [200, 200, 200, 200]);
  assert.equal((await (await h.GET(new Request('http://x/api/tabla?i=4'))).json()).list.length, 4);
});
test('si el almacén falla responde 503', async () => { const h = handlers({ read() { throw Error('caído'); } }), l = console.error; console.error = () => {}; assert.equal((await post(h, body(3))).status, 503); console.error = l; });
