/* Lino Story service worker.
   For GitHub Pages / APK (PWABuilder or Bubblewrap): place this file as
   sw.js NEXT TO index.html at the site root. The page registers "sw.js"
   from the root, so it then controls the whole app and enables offline. */
var SHELL_CACHE = 'lino-shell-v2';
var BOOK_CACHE = 'lino-books-v1';

self.addEventListener('install', function (event) {
  var scope = self.registration.scope;
  var shell = [
    scope,
    scope + 'index.html',
    scope + 'assets/manifest.webmanifest',
    scope + 'assets/logo.webp',
    scope + 'assets/lino-hero.webp',
    scope + 'assets/lino-ai.webp',
    scope + 'assets/lino-reading.webp',
    scope + 'assets/lino-celebrate.webp',
    scope + 'assets/favicon-32.png',
    scope + 'assets/icon-192.png',
    scope + 'assets/icon-512.png',
    scope + 'assets/icon-maskable-512.png',
    scope + 'assets/apple-touch-icon.png'
  ];
  event.waitUntil(
    caches.open(SHELL_CACHE).then(function (cache) {
      return Promise.all(shell.map(function (url) {
        return cache.add(url).catch(function () { /* keep installing */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== SHELL_CACHE && key !== BOOK_CACHE) return caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* Page loads: fresh when online, cached app shell when offline. */
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(SHELL_CACHE).then(function (c) { c.put(self.registration.scope + 'index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match(self.registration.scope + 'index.html')
          .then(function (hit) { return hit || caches.match(self.registration.scope); });
      })
    );
    return;
  }

  /* Covers, page art and saved audio: cache first (this is what makes
     downloaded books work offline), then network, caching as we go. */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok && /\.(webp|png|jpg|jpeg|mp3|webmanifest)$/i.test(url.pathname)) {
          var copy = res.clone();
          var target = /\.mp3$/i.test(url.pathname) ? BOOK_CACHE : SHELL_CACHE;
          caches.open(target).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
