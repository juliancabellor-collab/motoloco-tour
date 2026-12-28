// Retos: la vuelta queda guardada en el servidor y el enlace lleva solo un código de seis letras y números.
import { createHash } from 'node:crypto';
import { validate, REGLAS } from './tabla.js';

// Sin vocales, para que no salgan palabras, ni 0, 1, I, L y O, que se confunden.
const ABC = 'BCDFGHJKMNPQRSTVWXYZ23456789';
export const CODIGO = new RegExp(`^[${ABC}]{6}$`);
/** El mismo reto da siempre el mismo código; vez solo cambia si ya lo usa otro reto. */
export const codigo = (r, vez = 0) => [...createHash('sha256').update(JSON.stringify([r.i, r.n, r.t, r.d, vez])).digest()].slice(0, 6).map(b => ABC[b % ABC.length]).join('');

const json = (o, status = 200, cache = 'no-store') => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache } });

/** store: read(c) -> reto o null; write(c, reto) -> false si el código ya existe. */
export function handlers(store) {
  return {
    async GET(req) {
      const c = (new URL(req.url, 'http://x').searchParams.get('c') ?? '').toUpperCase();
      if (!CODIGO.test(c)) return json({ error: 'Código no válido' }, 400);
      try {
        const r = await store.read(c);
        return r ? json({ i: r.i, n: r.n, t: r.t, d: r.d, reg: REGLAS }, 200, 'public, max-age=0, s-maxage=86400') : json({ error: 'Ese reto no existe o ya venció' }, 404);
      } catch (e) { console.error('leer reto', e); return json({ error: 'Los retos no responden' }, 503); }
    },
    async POST(req) {
      let body;
      try { const txt = await req.text(); if (txt.length > 24000) return json({ error: 'Demasiado grande' }, 413); body = JSON.parse(txt); }
      catch { return json({ error: 'Datos no válidos' }, 400); }
      const v = validate(body);
      if (v.error) return json({ error: v.error }, 400);
      const { n, t, d } = v.entry, r = { i: v.i, n, t, d }; // la clave del jugador no se guarda
      try {
        for (let k = 0; k < 6; k++) { // cada código se intenta dos veces, por si alguien lo creó recién
          const c = codigo(r, k >> 1), old = await store.read(c);
          if (old ? old.i === r.i && old.n === n && old.t === t && old.d === d : await store.write(c, r)) return json({ c });
        }
        return json({ error: 'No se pudo crear el reto. Prueba otra vez.' }, 409);
      } catch (e) { console.error('guardar reto', e); return json({ error: 'Los retos no responden' }, 503); }
    },
  };
}
