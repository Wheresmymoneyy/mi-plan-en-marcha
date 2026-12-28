// Guarda la app en el teléfono para abrirla sin conexión. Sube VERSION en cada cambio.
const VERSION = 'plan-22';
const FILES = ['./', 'index.html', 'data.js', 'engine.js', 'pantry.js', 'extra.js', 'comida.js', 'loader.js', 'tema.bin', 'art.js', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon-180.png', 'perfil.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('plan-') && x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !font)) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: !font }).then(hit => hit || fetch(e.request).then(r => {
    if (r.ok && font) { const copy = r.clone(); caches.open('letras').then(c => c.put(e.request, copy)); }
    return r;
  })));
});
