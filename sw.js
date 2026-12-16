/* BoostPanel service worker.
   HTML pages are NETWORK-FIRST so a new deploy shows immediately and never
   gets stuck in the phone cache. Images/icons stay cache-first.
   Cache version: bump CACHE when shipping a new build so old files are dropped. */
var CACHE = 'boostpanel-v2';
var PRECACHE = [
  'getfollowers.html',
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'boostpanel-logo.png',
  'favicon-192.png',
  'instagram-followers.html',
  'instagram-likes.html',
  'instagram-views.html',
  'youtube-subscribers.html',
  'youtube-likes.html',
  'youtube-views.html',
  'facebook-followers.html',
  'telegram-members.html',
  'tiktok-followers.html',
  'boostpanel-admin.html'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(PRECACHE); })
      .then(function () { return self.skipWaiting(); })
      .catch(function () {})
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var u = new URL(e.request.url);
  if (u.origin !== self.location.origin) return; /* only our own files */
  var isPage = e.request.mode === 'navigate' ||
    (e.request.headers.get('accept') || '').indexOf('text/html') !== -1;
  if (isPage) {
    /* network-first for pages: fresh file from server, cache only as fallback */
    e.respondWith(
      fetch(e.request).then(function (res) {
        if (res && res.status === 200) {
          var cp = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, cp); });
        }
        return res;
      }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); })
    );
    return;
  }
  /* cache-first for assets */
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(e.request).then(function (res) {
        if (res && res.status === 200) {
          var cp = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, cp); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
