// Con conexión abre siempre la última versión publicada. Sin conexión, o si la
// red tarda más de 3 segundos, usa la copia guardada.
const COPIA = 'ave-fenix-2';
const ARCHIVOS = ['./', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png'];
const ESPERA = 3000;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(COPIA)
      .then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'no-cache' }))))
      .then(() => self.skipWaiting())
  );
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
  const red = fetch(e.request, { cache: 'no-cache' }).then(async (r) => {
    if (r.ok) await (await caches.open(COPIA)).put(pedido, r.clone());
    return r;
  });
  e.waitUntil(red.catch(() => {}));
  e.respondWith((async () => {
    const guardada = await (await caches.open(COPIA)).match(pedido);
    if (!guardada) return red;
    const limite = new Promise((listo) => setTimeout(() => listo(guardada), ESPERA));
    return Promise.race([red.then((r) => (r.ok ? r : guardada), () => guardada), limite]);
  })());
});
