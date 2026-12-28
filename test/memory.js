// Imita a Vercel Blob: etiquetas de versión y esperas para provocar choques.
export function memory() {
  const m = new Map(); let v = 0; const w = () => new Promise(r => setTimeout(r, Math.random() * 8));
  return {
    async read(i) { await w(); const q = m.get(i); return q ? { list: JSON.parse(q.s), tag: q.tag } : { list: [], tag: null }; },
    async write(i, list, tag) { await w(); if ((m.get(i)?.tag ?? null) !== tag) return false; m.set(i, { s: JSON.stringify(list), tag: 'e' + ++v }); return true; },
  };
}
export function memoryReto() {
  const m = new Map();
  return { m, async read(c) { return m.has(c) ? JSON.parse(m.get(c)) : null; }, async write(c, r) { if (m.has(c)) return false; m.set(c, JSON.stringify(r)); return true; } };
}
