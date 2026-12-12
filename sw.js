/* Lino Story service worker v9: updates reach returning visitors
   (network-first code + immediate activation), user-saved books/audio in
   lino-books-v1 are never deleted, and audio Range requests (iPhone
   seeking) are served by slicing the cached full response. */
var SHELL_CACHE = 'lino-shell-v9';
var BOOK_CACHE = 'lino-books-v1';
var RUNTIME_CACHE = 'lino-runtime-v9';

self.addEventListener('install', function (event) {
  var scope = self.registration.scope;
  var shell = [scope, scope + 'index.html', scope + 'privacy.html',
    scope + 'assets/manifest.webmanifest', scope + 'assets/lino-v2.css',
    scope + 'assets/lino-v2.js', scope + 'assets/lino-games.css',
    scope + 'assets/lino-games.js', scope + 'assets/lino-coloring.css',
    scope + 'assets/lino-coloring.js', scope + 'assets/lino-v4.css', scope + 'assets/lino-v4.js', scope + 'assets/lino-admin.css',
    scope + 'assets/lino-admin.js', scope + 'assets/logo.webp',
    scope + 'assets/lino-hero.webp', scope + 'assets/favicon-32.png',
    scope + 'assets/icon-192.png', scope + 'assets/icon-512.png',
    scope + 'assets/apple-touch-icon.png'];
  event.waitUntil(caches.open(SHELL_CACHE).then(function (cache) {
    return Promise.all(shell.map(function (url) {
      return cache.add(url).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (key) {
      if (key === BOOK_CACHE || key === SHELL_CACHE || key === RUNTIME_CACHE) return null;
      return caches.delete(key);
    }));
  }).then(function () { return self.clients.claim(); })
    .then(function () {
      return self.clients.matchAll({ type: 'window' }).then(function (clients) {
        clients.forEach(function (c) { c.postMessage({ type: 'lino-sw-updated' }); });
      });
    }));
});

function rangeResponse(request, response) {
  var range = request.headers.get('range');
  if (!range || !response || !response.ok) return response;
  var m = /bytes=(\d*)-(\d*)/.exec(range);
  if (!m) return response;
  return response.clone().arrayBuffer().then(function (buf) {
    var total = buf.byteLength;
    var start = m[1] === '' ? Math.max(0, total - Number(m[2] || 0)) : Number(m[1]);
    var end = (m[2] === '' || m[1] === '') ? total - 1 : Math.min(Number(m[2]), total - 1);
    if (start > end || start >= total) {
      return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + total } });
    }
    var slice = buf.slice(start, end + 1);
    var headers = new Headers(response.headers);
    headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + total);
    headers.set('Content-Length', String(slice.byteLength));
    headers.set('Accept-Ranges', 'bytes');
    return new Response(slice, { status: 206, statusText: 'Partial Content', headers: headers });
  }).catch(function () { return response; });
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var isAudio = /\.mp3$/i.test(url.pathname);
  var isCode = /\.(html|js|css|webmanifest)$/i.test(url.pathname) || req.mode === 'navigate';
  if (isCode) {
    event.respondWith(fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(SHELL_CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || caches.match(self.registration.scope + 'index.html');
      });
    }));
    return;
  }
  event.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) return isAudio ? rangeResponse(req, hit) : hit;
    return fetch(req).then(function (res) {
      if (res && res.ok && /\.(webp|png|jpg|jpeg|mp3|svg)$/i.test(url.pathname)) {
        var copy = res.clone();
        caches.open(isAudio ? BOOK_CACHE : RUNTIME_CACHE)
          .then(function (c) { c.put(req, copy); });
      }
      return res;
    });
  }));
});
