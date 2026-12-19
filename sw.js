const CACHE_NAME = 'eskandarani-v2';
const ASSETS = ['./eskandarani.html', './manifest.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then((res) => res || fetch(e.request).then((net) => {
      const copy = net.clone();
      caches.open(CACHE_NAME).then((c) => c.put(e.request, copy)).catch(()=>{});
      return net;
    }).catch(() => caches.match('./eskandarani.html')))
  );
});
