/* Creative OS Studio (versione web): dopo la prima visita lo Studio funziona senza rete.
 *  - i fogli dei caratteri (Google Fonts, Fontshare) si costruiscono con i file locali (caratteri-offline.js);
 *  - i file dell'app si tengono in cache: la rete se c'è (per avere l'ultima versione), la cache se manca. */
importScripts('/caratteri-offline.js')
var CACHE = 'cos-studio-v1'
var indiceP = null
function indice() {
  if (!indiceP) indiceP = caches.open(CACHE).then(function (c) {
    return fetch('/offline/caratteri/indice.json').then(function (r) { c.put('/offline/caratteri/indice.json', r.clone()); return r.json() })
      .catch(function () { return c.match('/offline/caratteri/indice.json').then(function (r) { return r ? r.json() : { famiglie: {} } }) })
  })
  return indiceP
}
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return fetch('/offline/precache.json').then(function (r) { return r.ok ? r.json() : [] }).catch(function () { return [] })
      .then(function (xs) { return c.addAll(['/', '/caratteri-offline.js', '/offline/caratteri/indice.json'].concat(xs)).catch(function () {}) })
  }).then(function () { return self.skipWaiting() }))
})
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE }).map(function (k) { return caches.delete(k) })) })
    .then(function () { return self.clients.claim() }))
})
self.addEventListener('fetch', function (e) {
  var req = e.request
  if (req.method !== 'GET') return
  if (CaratteriOffline.eCaratteri(req.url)) {
    e.respondWith(indice().then(function (i) { return new Response(CaratteriOffline.css(req.url, i), { headers: { 'content-type': 'text/css; charset=utf-8' } }) }))
    return
  }
  var u = new URL(req.url)
  if (u.origin !== self.location.origin) return
  e.respondWith(caches.open(CACHE).then(function (c) {
    return fetch(req).then(function (r) {
      if (r.ok && r.status === 200) c.put(req, r.clone())
      return r
    }).catch(function () {
      return c.match(req, { ignoreSearch: req.mode === 'navigate' }).then(function (r) { return r || (req.mode === 'navigate' ? c.match('/') : Response.error()) })
    })
  }))
})
