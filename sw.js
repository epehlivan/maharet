const CACHE = 'rakim-v2';
const PRECACHE = [
  './',
  './index.html',
  './css/styles.css',
  './js/brand.js',
  './js/store.js',
  './js/curriculum.js',
  './js/icons.js',
  './js/profiles.js',
  './js/ogrenme.js',
  './js/games.js',
  './js/studyo.js',
  './js/radar.js',
  './js/panel.js',
  './js/app.js',
  './data/schools.json',
  './data/bilsem.json',
  './manifest.webmanifest',
  './static/favicon.svg',
  './static/vendor/fonts/fonts.css',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith(
    caches.match(req).then((hit) => {
      const fresh = fetch(req).then((res) => {
        if (res && res.ok && new URL(req.url).origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || fresh;
    })
  );
});
