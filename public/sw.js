// Permite instalar GROW Envíos y abrirla sin señal. Nunca guarda datos de cuentas ni pedidos.
const CAJA = 'grow-envios-v8', FOTOS = 'grow-envios-fotos-v8', MAX_FOTOS = 200, BASE = ['/', '/app.js', '/comun.js', '/textos.js', '/legales.js', '/base.js', '/formas.js', '/vista.js', '/inicio.js', '/buscador.js', '/catalogo.js', '/producto.js', '/direccion.js', '/compra.js', '/cuenta.js', '/pedidos.js', '/estilos.css', '/tienda.css', '/mercado.css', '/iconos/flecha.svg', '/logo.svg', '/iconos/icono-192.png', '/fuentes/figtree.woff2', '/fuentes/sansita.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CAJA).then(c => c.addAll(BASE))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CAJA && k !== FOTOS).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/panel')) return;
  const foto = u.pathname.startsWith('/fotos/');
  // De las fotos se guardan las 200 últimas y solo las chicas: las grandes llenarían el teléfono
  const guardar = foto ? /-(240|400|600|800)\.\w+$/.test(u.pathname) : true;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && guardar) { const copia = r.clone(); caches.open(foto ? FOTOS : CAJA).then(async c => { await c.put(e.request, copia); if (foto) { const ks = await c.keys(); for (const k of ks.slice(0, Math.max(0, ks.length - MAX_FOTOS))) await c.delete(k); } }); } return r; })
    .catch(async () => await caches.match(e.request) || await caches.match('/')));
});
