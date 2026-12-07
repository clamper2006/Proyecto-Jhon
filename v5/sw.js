/* Service worker: la app abre sin conexión una vez visitada */
var V = 'vexporta-v5';
var SHELL = ['./', 'index.html', 'css/base.css', 'css/utilities.css', 'css/components.css', 'css/hero.css', 'css/sponsors.css', 'css/asistente.css', 'js/config.js', 'js/hero-meta.js', 'js/ui.js', 'js/countdown.js', 'js/registro.js', 'js/hero.js', 'js/patrocinadores.js', 'js/asistente.js',
  'assets/hero/d-00.webp', 'assets/hero/m-00.webp', 'assets/puerto.svg', 'assets/sponsors/amplify-icon.svg', 'assets/sponsors/cl-icon-light.svg', 'assets/icon.svg'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== V; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== location.origin) return; // fuentes/Google Forms: red normal
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(function (res) { var cp = res.clone(); caches.open(V).then(function (c) { c.put('index.html', cp); }); return res; }).catch(function () { return caches.match('index.html'); })); return; }
  e.respondWith(caches.match(r).then(function (hit) { return hit || fetch(r).then(function (res) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); return res; }); }));
});
