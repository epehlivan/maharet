const CACHE = 'maharet-v7';
const PRECACHE = [
  './',
  './index.html',
  './css/styles.css',
  './js/brand.js',
  './js/store.js',
  './js/curriculum.js',
  './js/curriculum3.js',
  './js/icons.js',
  './js/profiles.js',
  './js/ogrenme.js',
  './js/games.js',
  './js/studyo.js',
  './js/bilsem-alan.js',
  './js/bilsem-kaynaklar.js',
  './js/bilsem/index.js',
  './js/bilsem/core.js',
  './js/bilsem/prova.js',
  './js/bilsem/tam49.js',
  './js/bilsem/gorsel.js',
  './js/bilsem/uzamsal.js',
  './js/bilsem/sayisal.js',
  './js/bilsem/hafiza.js',
  './js/bilsem/sozel.js',
  './js/radar.js',
  './js/panel.js',
  './js/app.js',
  './js/theme.js',
  './data/schools.json',
  './data/bilsem.json',
  './data/bilsem-kaynaklar.json',
  './manifest.webmanifest',
  './static/favicon.svg',
  './static/vendor/fonts/fonts.css',
  './static/vendor/fonts/files/newsreader-cY9AfjOCX1hbuyalUrK4397yjA.woff2',
  './static/vendor/fonts/files/newsreader-cY9AfjOCX1hbuyalUrK439DyjJBG.woff2',
  './static/vendor/fonts/files/newsreader-cY9CfjOCX1hbuyalUrK439vCjohC.woff2',
  './static/vendor/fonts/files/newsreader-cY9CfjOCX1hbuyalUrK439vCgIhCFpY.woff2',
  './static/vendor/fonts/files/plus-jakarta-sans-LDIoaomQNQcsA88c7O9yZ4KMCoOg4Ko20yw.woff2',
  './static/vendor/fonts/files/plus-jakarta-sans-LDIoaomQNQcsA88c7O9yZ4KMCoOg4Ko40yyygA.woff2',
  './static/vendor/fonts/files/plus-jakarta-sans-LDIuaomQNQcsA88c7O9yZ4KMCoOg4Koz4y6qhA.woff2',
  './static/vendor/fonts/files/plus-jakarta-sans-LDIuaomQNQcsA88c7O9yZ4KMCoOg4Koz4yCqhMva.woff2',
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
