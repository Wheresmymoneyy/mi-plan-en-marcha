// Guarda la app en el teléfono para abrirla sin conexión. Sube VERSION en cada cambio.
const VERSION = 'plan-25';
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

// Avisos: el servidor manda un toque vacío y el texto sale de lo que la app dejó guardado en el teléfono
self.addEventListener('push', e => e.waitUntil((async () => {
  const d = await caches.open('avisos').then(c => c.match('aviso.json')).then(r => r?.json()).catch(() => null), n = new Date(), z = x => String(x).padStart(2, '0');
  const day = d?.days?.[`${n.getFullYear()}-${z(n.getMonth() + 1)}-${z(n.getDate())}`], left = d ? +d.end.slice(0, 2) * 60 + +d.end.slice(3) - n.getHours() * 60 - n.getMinutes() : 0;
  const m = left > 0 ? Math.max(5, Math.round(left / 5) * 5) : 0, h = Math.floor(m / 60), q = `Te queda${h === 1 ? '' : 'n'} ${[h && `${h} h`, m % 60 && `${m % 60} min`].filter(Boolean).join(' ')}`;
  const [a, b] = (day && m ? (d.last && left <= 32 ? day.last : day.first) : ['Hora de entrenar', 'Tu rutina de hoy te está esperando.']).map(x => x.replace('{q}', q));
  await self.registration.showNotification(a, { body: b, icon: 'icon-192.png', tag: 'entrenar' });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus() : clients.openWindow('./'))); });
