// Un archivo privado por pista en Vercel Blob. ifMatch evita que dos partidas se pisen.
import { get, head, put, BlobNotFoundError, BlobPreconditionFailedError } from '@vercel/blob';
import { REGLAS } from './tabla.js';

const path = i => `tabla/r${REGLAS}/${i}.json`;
export const store = {
  // paraGuardar pide antes la etiqueta oficial: la de la descarga no siempre sirve para ifMatch.
  // Si alguien guarda entre ambas llamadas, la etiqueta queda vieja, write devuelve false y se reintenta.
  async read(i, paraGuardar) {
    try {
      const tag = paraGuardar ? (await head(path(i))).etag : null;
      const r = await get(path(i), { access: 'private', useCache: false });
      if (!r?.stream) return { list: [], tag: null };
      return { list: JSON.parse(await new Response(r.stream).text()), tag };
    } catch (e) { if (e instanceof BlobNotFoundError) return { list: [], tag: null }; throw e; }
  },
  async write(i, list, tag) {
    const opt = { access: 'private', contentType: 'application/json', addRandomSuffix: false, cacheControlMaxAge: 60 };
    try { await put(path(i), JSON.stringify(list), tag ? { ...opt, allowOverwrite: true, ifMatch: tag } : opt); return true; }
    catch (e) {
      if (e instanceof BlobPreconditionFailedError) return false;
      if (!tag && /already exists/i.test(e?.message ?? '')) return false; // otra persona creó la pista primero
      throw e;
    }
  },
};

// Un archivo privado por reto. No cambia nunca, así que no necesita etiquetas.
const pathReto = c => `reto/r${REGLAS}/${c}.json`;
export const storeReto = {
  async read(c) {
    try { const r = await get(pathReto(c), { access: 'private' }); return r?.stream ? JSON.parse(await new Response(r.stream).text()) : null; }
    catch (e) { if (e instanceof BlobNotFoundError) return null; throw e; }
  },
  async write(c, reto) {
    try { await put(pathReto(c), JSON.stringify(reto), { access: 'private', contentType: 'application/json', addRandomSuffix: false }); return true; }
    catch (e) { if (/already exists/i.test(e?.message ?? '')) return false; throw e; }
  },
};
