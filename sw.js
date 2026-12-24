// Permite abrir la app sin conexión. Responde con la copia guardada y la
// renueva por detrás: una versión nueva se ve la segunda vez que se abre.
const COPIA = 'ave-fenix-1';
const ARCHIVOS = ['./', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(COPIA).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(
        claves.filter((k) => k.startsWith('ave-fenix-') && k !== COPIA).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const pedido = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith((async () => {
    const copia = await caches.open(COPIA);
    const guardada = await copia.match(pedido);
    const red = fetch(e.request, { cache: 'no-cache' }).then(async (r) => {
      if (r.ok) await copia.put(pedido, r.clone());
      return r;
    });
    if (!guardada) return red;
    e.waitUntil(red.catch(() => {}));
    return guardada;
  })());
});
