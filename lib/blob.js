// Un archivo privado por pista en Vercel Blob. ifMatch evita que dos partidas se pisen.
import { get, put, BlobNotFoundError, BlobPreconditionFailedError } from '@vercel/blob';

const path = i => `tabla/${i}.json`;
export const store = {
  async read(i) {
    try {
      const r = await get(path(i), { access: 'private', useCache: false });
      if (!r?.stream) return { list: [], tag: null };
      return { list: JSON.parse(await new Response(r.stream).text()), tag: r.blob.etag };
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
