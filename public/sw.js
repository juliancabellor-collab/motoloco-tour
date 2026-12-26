// Juego sin conexión. Con internet siempre se busca la versión nueva; la copia guardada es el respaldo.
const C = 'motoloco-1', FILES = ['/', '/manifest.webmanifest', '/icono-180.png', '/icono-192.png', '/icono-512.png'];
addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x != C).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method != 'GET' || u.origin != location.origin || u.pathname.startsWith('/api/')) return; // la tabla nunca se guarda aquí
  const key = q.mode == 'navigate' ? '/' : u.pathname;
  if (!FILES.includes(key)) return;
  const net = fetch(q.mode == 'navigate' ? new Request('/', { cache: 'no-cache' }) : q).then(async r => { if (r.ok) await (await caches.open(C)).put(key, r.clone()); return r; });
  e.waitUntil(net.catch(() => {}));
  // Si la señal es mala, no hacer esperar más de 3 segundos.
  e.respondWith((async () => {
    const old = await caches.match(key);
    if (!old) return net;
    return Promise.race([net.then(r => r.ok ? r : old, () => old), new Promise(k => setTimeout(k, 3000, old))]);
  })());
});
