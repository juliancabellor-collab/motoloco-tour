// Reglas de la tabla mundial. No depende de Vercel: el almacenamiento llega como parámetro.
import { createHash } from 'node:crypto';

export const TOP = 20;
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
// Versión de las reglas del juego: sube cuando los tiempos dejan de ser comparables (1: con obstáculos).
// Va en cada envío y en la carpeta del almacén, así que la tabla nueva parte de cero y la anterior no se borra.
export const REGLAS = 1;
const RATE = 7.5; // muestras del fantasma por segundo
// Posición de la meta de cada pista. Si cambia un recorrido en index.html, npm test avisa.
// Las pistas 0 a 2 se retiraron; se conserva la numeración de las demás. La 8 (Santiago) solo existe en el rally.
export const FIN = [null, null, null, 8494, 6552, 8128, 7162, 7060, null, 7760, 8542];

export const cleanName = n => String(n ?? '').normalize('NFC').replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12);
const hash = id => createHash('sha256').update(id).digest('hex').slice(0, 32);
export const isTrack = i => Number.isInteger(i) && FIN[i] > 0;

/** Devuelve {entry} o {error}. Frena tiempos inventados a la ligera; no es un antitrampas completo. */
export function validate(b) {
  if (!b || typeof b !== 'object') return { error: 'Datos no válidos' };
  if (!isTrack(b.i)) return { error: 'Pista no válida' };
  if (b.reg !== REGLAS) return { error: 'Tu juego es de una versión anterior: ciérralo y ábrelo de nuevo' };
  const n = cleanName(b.n);
  if (!n) return { error: 'Falta tu nombre' };
  if (typeof b.id !== 'string' || !/^[0-9a-f]{32}$/.test(b.id)) return { error: 'Jugador no válido' };
  const t = b.t, d = b.d, fin = FIN[b.i];
  if (typeof t !== 'number' || !Number.isFinite(t) || t < (fin - 150) / 380 || t > 600) return { error: 'Tiempo no válido' };
  if (typeof d !== 'string' || d.length % 4 || d.length > 19000 || !/^[\w-]+$/.test(d)) return { error: 'Recorrido no válido' };
  if (Math.abs(d.length / 4 - t * RATE) > 4) return { error: 'El recorrido no coincide con el tiempo' };
  let x = 150;
  for (let k = 0; k < d.length; k += 4) {
    const dx = A64.indexOf(d[k]);
    if (dx > 60) return { error: 'Velocidad imposible' };
    x += dx;
  }
  if (x < fin - 8 || x > fin + 60) return { error: 'El recorrido no llega a la meta' };
  return { i: b.i, entry: { k: hash(b.id), n, t: Math.round(t * 100) / 100, d } };
}

/** Un jugador ocupa un solo lugar por pista y solo cuenta su mejor tiempo. */
export function merge(list, e) {
  const old = list.find(q => q.k === e.k);
  if (old && old.t <= e.t && old.n === e.n) return null;
  const best = old && old.t <= e.t ? { ...old, n: e.n } : e;
  const next = [...list.filter(q => q.k !== e.k), best].sort((a, b) => a.t - b.t).slice(0, TOP);
  return next.includes(best) ? next : null;
}

// La clave del jugador nunca sale del servidor.
export const publicList = (list, k) => list.map(q => ({ n: q.n, t: q.t, d: q.d, ...(k && q.k === k ? { me: 1 } : {}) }));

const json = (o, status = 200, cache = 'no-store') => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache } });

/** store: read(i) -> {list, tag}; write(i, list, tag) -> false si otra persona guardó antes. */
export function handlers(store) {
  return {
    async GET(req) {
      const raw = new URL(req.url, 'http://x').searchParams.get('i'), i = /^\d{1,2}$/.test(raw ?? '') ? +raw : -1;
      if (!isTrack(i)) return json({ error: 'Pista no válida' }, 400);
      try {
        const { list } = await store.read(i);
        return json({ list: publicList(list) }, 200, 'public, max-age=0, s-maxage=20');
      } catch (e) { console.error('leer tabla', e); return json({ error: 'La tabla no responde' }, 503); }
    },
    async POST(req) {
      let body;
      try { const txt = await req.text(); if (txt.length > 24000) return json({ error: 'Demasiado grande' }, 413); body = JSON.parse(txt); }
      catch { return json({ error: 'Datos no válidos' }, 400); }
      const v = validate(body);
      if (v.error) return json({ error: v.error }, 400);
      try {
        for (let a = 0; a < 5; a++) {
          const { list, tag } = await store.read(v.i, true), next = merge(list, v.entry);
          if (!next || await store.write(v.i, next, tag)) {
            const L = next ?? list, pos = L.findIndex(q => q.k === v.entry.k) + 1;
            return json({ list: publicList(L, v.entry.k), pos });
          }
          await new Promise(r => setTimeout(r, 40 + Math.random() * 120 * (a + 1)));
        }
        return json({ error: 'Hay mucha gente guardando. Prueba otra vez.' }, 409);
      } catch (e) { console.error('guardar tabla', e); return json({ error: 'La tabla no responde' }, 503); }
    },
  };
}
