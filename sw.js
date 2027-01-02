// Offline cache (app shell). Network-first so updates show up; cache when offline.
const PREFIX = 'mathbook-', VERSION = PREFIX + 'v5';
const FILES = ['./', 'index.html', 'css/style.css', 'js/algebra.js', 'js/app.js', 'js/expr.js', 'js/functions.js', 'js/kit.js', 'js/map.js', 'js/numbers.js', 'js/pics.js', 'js/progress.js', 'js/quiz.js', 'js/stages.js', 'js/trig.js', 'js/util.js', 'js/viz-algebra.js', 'js/viz-functions.js', 'js/viz-trig.js', 'js/viz.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
// Only clear this app's own old caches: other apps on the same address share the cache storage.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
