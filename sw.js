// Service Worker do GeoÁrea GNSS
// A cada nova versão do aplicativo, altere o número abaixo.
const CACHE = 'geoarea-v3.0.1';
const ARQUIVOS = [
    './', './index.html', './manifest.webmanifest',
    './vendor/leaflet.css', './vendor/leaflet.js', './vendor/jspdf.umd.min.js', './vendor/egm96-brasil.js',
    './vendor/sql-wasm.js', './vendor/sql-wasm.wasm',
    './vendor/images/layers.png', './vendor/images/layers-2x.png',
    './vendor/images/marker-icon.png', './vendor/images/marker-icon-2x.png', './vendor/images/marker-shadow.png',
    './icon-180.png', './icon-192.png', './icon-512.png'
];

self.addEventListener('install', function(e) {
    e.waitUntil(caches.open(CACHE).then(function(c) {
        return c.addAll(ARQUIVOS.map(function(u) { return new Request(u, { cache: 'reload' }); }));
    }).then(function() { return self.skipWaiting(); }));
});

// Remove apenas os caches antigos deste aplicativo
self.addEventListener('activate', function(e) {
    e.waitUntil(caches.keys().then(function(nomes) {
        return Promise.all(nomes.filter(function(n) { return n.indexOf('geoarea-') === 0 && n !== CACHE; })
            .map(function(n) { return caches.delete(n); }));
    }).then(function() { return self.clients.claim(); }));
});

self.addEventListener('fetch', function(e) {
    const url = new URL(e.request.url);
    // Mapas são tratados pelo próprio aplicativo (IndexedDB)
    if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;

    // Página: tenta a rede por até 4 s para receber atualizações; senão, usa a cópia local
    if (e.request.mode === 'navigate') {
        const rede = fetch(e.request).then(function(r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r;
        });
        const prazo = new Promise(function(_, rejeitar) { setTimeout(function() { rejeitar(new Error('sem resposta')); }, 4000); });
        e.respondWith(Promise.race([rede, prazo]).catch(function() {
            return caches.match('./index.html').then(function(r) { return r || rede; });
        }));
        return;
    }
    // Demais arquivos: cópia local primeiro
    e.respondWith(caches.match(e.request).then(function(r) { return r || fetch(e.request); }));
});
