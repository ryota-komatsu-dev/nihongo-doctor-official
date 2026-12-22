const CACHE_NAME = 'nihongo-doctor-offline-v4';
const PRECACHE_URLS = [
  '/',
  '/nearby',
  '/emergency',
  '/embassy',
  '/phrases',
  '/offline.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith('nihongo-doctor-offline-') && key !== CACHE_NAME).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Cache only public offline essentials and immutable page assets. Do not
  // keep searches, contact submissions or a persistent history of symptoms.
  if (url.search || url.pathname.startsWith('/api/')) return;
  const essential = PRECACHE_URLS.includes(url.pathname);
  const asset = url.pathname.startsWith('/_next/static/');
  if (!essential && !asset && event.request.destination !== 'document') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok && (essential || asset) && !event.request.headers.has('RSC')) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (event.request.destination === 'document') return caches.match('/offline.html');
          return Response.error();
        })
      )
  );
});
