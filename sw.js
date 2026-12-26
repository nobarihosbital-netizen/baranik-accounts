var CACHE = 'baranik-v11'; // build 252
var ASSETS = ['./', './index.html', './manifest.webmanifest', './xlsx.full.min.js', './exceljs.min.js', './html2canvas.min.js', './jspdf.umd.min.js', './icon-192.png', './icon-512.png'];
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS).catch(function () { }); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) {
  if (e.data === 'skip-waiting') self.skipWaiting();
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  var isDoc = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') >= 0;
  if (isDoc) {
    // HTML: من الشبكة الأول (عشان المستخدم يشوف أحدث نسخة)، والكاش بس لو مفيش نت
    e.respondWith(fetch(req, { cache: 'no-store' }).then(function (res) {
      if (res && res.ok) {
        var cp = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', cp); });
      }
      return res;
    }).catch(function () {
      return caches.match('./index.html').then(function (hit) { return hit || caches.match('./'); });
    }));
    return;
  }
  // باقي الملفات: من الكاش فورًا وفي نفس الوقت بنجيب الجديد ونحدّثه
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(req, { cache: 'no-store' }).then(function (res) {
      var cp = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, cp); });
      return res;
    }).catch(function () { return hit; });
    return hit || net;
  }));
});
