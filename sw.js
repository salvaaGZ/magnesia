/* El prefijo «magnesia» es el nombre antiguo de la app: se mantiene por dentro para no perder datos.
   Copia local primero: abre al instante aunque en el gimnasio no haya cobertura.
   Al publicar cambios hay que subir el número de V; el móvil descarga la versión nueva entera y la usa en la siguiente apertura. */
const V = 'magnesia-14', LETRA = 'letra-magnesia', FUENTE = 'https://fonts.gstatic.com/s/archivo/v25/k3kQo8UDI-1M0wlSfdnoLmvDIaI.woff2';
const FILES = ['./', 'index.html', 'css/app.css', 'js/data.js', 'js/core.js', 'js/figdata.js', 'js/figures.js', 'js/cuerpo.js', 'img/figura.webp', 'img/figura-luz.webp', 'js/ui.js', 'js/app.js', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const letra = () => caches.open(LETRA).then(c => c.match(FUENTE).then(r => r || fetch(FUENTE, { mode: 'cors', credentials: 'omit' }).then(r => { if (r.ok) c.put(FUENTE, r.clone()); return r; })));
self.addEventListener('install', e => { letra().catch(() => { }); e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('magnesia-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.url === FUENTE) return e.respondWith(letra());
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || e.request.url.includes('/atajo/')) return;
  const copia = () => caches.open(V).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? c.match('index.html') : undefined)));
  e.respondWith(LOCAL ? fetch(e.request).catch(copia) : copia().then(r => r || fetch(e.request)));
});
/* tocar el aviso de descanso vuelve a la app */
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(w => w[0] ? w[0].focus() : self.clients.openWindow('./#/entreno'))); });
