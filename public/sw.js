// Permite instalar GROW Envíos y abrirla sin señal. Nunca guarda datos de cuentas ni pedidos.
const CAJA = 'grow-envios-v5', BASE = ['/', '/app.js', '/comun.js', '/textos.js', '/legales.js', '/base.js', '/inicio.js', '/buscador.js', '/catalogo.js', '/producto.js', '/direccion.js', '/compra.js', '/cuenta.js', '/pedidos.js', '/estilos.css', '/tienda.css', '/logo-barra.webp', '/grow-envios-logo.png', '/iconos/icono-192.png', '/fuentes/figtree.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CAJA).then(c => c.addAll(BASE))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/panel')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copia = r.clone(); caches.open(CAJA).then(c => c.put(e.request, copia)); } return r; })
    .catch(async () => await caches.match(e.request) || await caches.match('/')));
});
