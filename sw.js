

/* Çevrimdışı çalışsın diye: önce ağdan dener (en çok 4 sn bekler), olmazsa kayıtlı kopyayı açar. */
var CACHE = 'defter-v250';
var FILES = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './gizlilik.html', './sartlar.html'];
var WAIT = 4000;
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* Ağdan getirir; yalnızca sağlam (200) cevapları kayıtlı kopyanın üzerine yazar. Süre dolsa bile indirme sürer ve kopya yenilenir. */
function fromNet(req) {
  var net = fetch(req).then(function (res) {
    if (res && res.ok && res.type === 'basic') {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
    }
    return res;
  });
  return new Promise(function (ok, no) {
    var t = setTimeout(function () { no(new Error('timeout')); }, WAIT);
    net.then(function (r) { clearTimeout(t); ok(r); }, function (er) { clearTimeout(t); no(er); });
  });
}
self.addEventListener('fetch', function (e) {
  var req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== self.location.origin) return;
  if (/\.mp4$/i.test(u.pathname) || req.headers.has('range')) return;
  var nav = req.mode === 'navigate';
  e.respondWith(fromNet(req).catch(function () {
    return caches.match(req, nav ? { ignoreSearch: true } : undefined).then(function (r) {
      if (r) return r;
      /* uygulamanın ana sayfası yalnızca sayfa gezintilerinde yedek olur; resim ya da dosya isteğine HTML verilmez */
      return nav && (u.pathname === '/' || /\/index\.html$/.test(u.pathname)) ? caches.match('./index.html') : Response.error();
    });
  }));
});
