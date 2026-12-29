import { createServer } from 'node:http';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { extname } from 'node:path';
import { crearNucleo } from './nucleo.js';
import { azar, huella, hashClave, claveCorrecta, secretoTotp, verificarTotp } from './cripto.js';
import { Fallo, texto, entero } from './fallo.js';
import { PAISES } from './paises.js';
import { CATEGORIAS } from './catalogo.js';
import { sembrarOfertas } from './demo.js';

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";
const PAGINAS = /^\/(|buscar|favoritos|carrito|pagar|pasarela\/demo_[\w-]+|entrar|pedidos|pedidos\/\d+|cuenta|avisos|ayuda|rastreo\/[A-Za-z0-9]+|legal\/(terminos|privacidad|devoluciones|creditos)|panel|p\/[a-z0-9-]+)$/;

export function crearApp(cfg) {
  const n = crearNucleo(cfg), { b, cripto, pedidos, paises, precios, catalogo, prov, registrar, pagos, vitrina, ofertas } = n;
  sembrarOfertas({ cfg, ...n });
  const archivos = new Map();
  for (const [ruta, c] of cfg.plataforma.leerPublicos()) {
    const tipo = TIPOS[extname(ruta)] || 'application/octet-stream', texto_ = /text|javascript|json|svg|manifest/.test(tipo); // fotos y letras ya vienen comprimidas
    archivos.set(ruta, { c, tipo, etag: '"' + huella(c).slice(0, 20) + '"', ...(texto_ ? { br: brotliCompressSync(c), gzip: gzipSync(c) } : {}) });
  }
  const acepta = q => /\bbr\b/.test(q.headers['accept-encoding'] || '') ? 'br' : /\bgzip\b/.test(q.headers['accept-encoding'] || '') ? 'gzip' : null;

  const cuenta = new Map(), seguro = cfg.origen.startsWith('https://'), pre = seguro ? '__Host-' : '';
  function limite(k, max, seg) { const t = Date.now(); let x = cuenta.get(k); if (!x || x.v < t) { if (cuenta.size > 2e4) cuenta.clear(); cuenta.set(k, x = { n: 0, v: t + seg * 1e3 }); } if (++x.n > max) throw new Fallo(429, 'MUCHOS_INTENTOS', { espera: Math.ceil((x.v - t) / 1e3) }); }
  const galleta = (s, tipo, v, seg) => s.setHeader('set-cookie', `${pre}ge_${tipo}=${v}; Path=/; HttpOnly; SameSite=${tipo === 'd' ? 'Strict' : 'Lax'}; Max-Age=${seg}${seguro ? '; Secure' : ''}`);
  const token = (q, tipo) => (q.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(`${pre}ge_${tipo}=`))?.split('=')[1] || '';
  const sesion = (q, tipo) => b.uno('SELECT * FROM sesiones WHERE hash=? AND tipo=? AND vence>?', huella(token(q, tipo)), tipo, cfg.ahora());
  const abrir = (s, tipo, cli, seg) => { const t = azar(); b.hacer('DELETE FROM sesiones WHERE vence<?', cfg.ahora()); b.hacer('INSERT INTO sesiones VALUES(?,?,?,?)', huella(t), tipo, cli, cfg.ahora() + seg * 1e3); galleta(s, tipo, t, seg); };
  const cerrar = (q, s, tipo) => { b.hacer('DELETE FROM sesiones WHERE hash=?', huella(token(q, tipo))); galleta(s, tipo, '', 0); return {}; };
  let falsaGuardada; const falsa = () => falsaGuardada ||= hashClave(azar()); // para que tarde igual exista o no la cuenta
  const correo = v => { const c = texto(v, 120, 5, 'correo').toLowerCase(); if (!/^[^\s@"'<>]+@[^\s@"'<>]+\.[a-z]{2,}$/.test(c)) throw new Fallo(400, 'CAMPO', { campo: 'correo' }); return c; };
  const favoritos = c => b.todos('SELECT producto_id p FROM favoritos WHERE cliente_id=?', c).map(x => x.p);
  const yo = c => ({ ...cripto.abrir(b.uno('SELECT datos FROM clientes WHERE id=?', c).datos), favoritos: favoritos(c) });

  const paisDe = codigo => { const activos = paises.todos().filter(p => p.activo); return { activos, p: activos.find(x => x.codigo === codigo) || activos[0] }; };
  // La lista lleva solo lo que se ve en una tarjeta; lo demás se pide al abrir el producto
  function tienda(codigo) {
    const { activos, p } = paisDe(codigo);
    const listaPaises = activos.map(x => ({ codigo: x.codigo, nombre: x.idioma === 'en' ? x.nombre_en : x.nombre, moneda: x.moneda, idioma: x.idioma }));
    if (!p) return { paises: [], productos: [] };
    const i = p.idioma === 'en' ? 1 : 0;
    const productos = vitrina.lista(p.codigo).map(({ x, variantes, desde, antes, pct, fin, quedan, agotado, dias }) => ({
      id: x.id, cat: x.cat, nombre: i ? x.nombre_en : x.nombre, eje: i ? x.eje_en : x.eje, foto: x.foto, desde, antes, pct, fin, quedan, ...(agotado ? { agotado } : {}), dias, nuevo: x.creado || undefined,
      variantes: variantes.map(v => ({ id: v.id, nombre: i ? v.nombre_en : v.nombre, total: v.total, antes: v.antes, pct: v.pct, ...(v.agotado ? { agotado: true } : {}) })),
    }));
    return { ahora: cfg.ahora(), paises: listaPaises, pais: { codigo: p.codigo, nombre: i ? p.nombre_en : p.nombre, idioma: p.idioma, moneda: p.moneda, prefijo: p.prefijo, campos: p.campos, devolucion: p.devolucion, impuesto: p.impuesto.nombre, diezDolares: Math.round(1000 * p.cambio) }, categorias: Object.fromEntries(Object.entries(CATEGORIAS).map(([k, v]) => [k, v[i]])), productos };
  }
  function producto(id, codigo) {
    const { p } = paisDe(codigo), e = p && vitrina.uno(p.codigo, id); if (!e) throw new Fallo(404, 'NO_EXISTE');
    const i = p.idioma === 'en' ? 1 : 0, x = catalogo.producto(id);
    return { id, texto: i ? x.texto_en : x.texto, medidas: i ? x.medidas_en : x.medidas, fotos: [x.foto, x.foto + '-2', x.foto + '-3'], dias: Object.fromEntries(e.variantes.map(v => [v.id, v.dias])) };
  }
  // Avisos del cliente: los mismos textos que irían por correo
  const avisosDe = cli => b.todos('SELECT a.pedido,a.tipo,a.asunto,a.cuerpo,a.cuando FROM avisos a JOIN pedidos p ON p.numero=a.pedido WHERE p.cliente_id=? ORDER BY a.cuando DESC, a.rowid DESC LIMIT 40', cli).map(x => ({ ...x }));
  // Un cambio en el panel: se recalculan los precios y queda anotado el historial
  const cambiaronPrecios = () => vitrina.refrescar();

  const num = '(\\d{1,9})';
  const R = {
    'GET /api/tienda': ({ url }) => tienda(url.searchParams.get('pais')),
    'GET /api/producto/([a-z0-9-]{1,40})': ({ url, k }) => producto(k, url.searchParams.get('pais')),
    'GET /api/avisos': ({ cli }) => avisosDe(cli),
    'POST /api/cotizar': ({ d }) => precios.cotizar(d.pais, d.lineas).publico,
    'POST /api/registro': ({ d, s, ip }) => { limite('reg:' + ip, 10, 3600); const c = correo(d.correo), nombre = texto(d.nombre, 80, 2, 'nombre'); if (typeof d.clave !== 'string' || d.clave.length < 8 || d.clave.length > 100) throw new Fallo(400, 'CAMPO', { campo: 'clave' }); const i = cripto.indice(c); if (b.uno('SELECT 1 x FROM clientes WHERE correo_idx=?', i)) throw new Fallo(409, 'CORREO_USADO'); const id = Number(b.hacer('INSERT INTO clientes(correo_idx,datos,clave,creado) VALUES(?,?,?,?)', i, cripto.cifrar({ nombre, correo: c }), hashClave(d.clave), cfg.ahora()).lastInsertRowid); abrir(s, 'c', id, 30 * 86400); return yo(id); },
    'POST /api/entrar': ({ d, s, ip }) => { const c = correo(d.correo), i = cripto.indice(c); limite('ent:' + ip, 20, 900); limite('ent:' + i, 8, 900); const x = b.uno('SELECT id,clave FROM clientes WHERE correo_idx=?', i), ok = claveCorrecta(String(d.clave || '').slice(0, 100), x?.clave || falsa()); if (!x || !ok) throw new Fallo(401, 'DATOS_INCORRECTOS'); abrir(s, 'c', x.id, 30 * 86400); return yo(x.id); },
    'POST /api/salir': ({ q, s }) => cerrar(q, s, 'c'),
    'GET /api/yo': ({ cli }) => yo(cli),
    'POST /api/favoritos': ({ cli, d }) => { const p = texto(d.p, 40, 1, 'p'); if (d.si) { if (!b.uno('SELECT 1 x FROM productos WHERE id=?', p)) throw new Fallo(404, 'NO_EXISTE'); b.hacer('INSERT OR IGNORE INTO favoritos VALUES(?,?)', cli, p); } else b.hacer('DELETE FROM favoritos WHERE cliente_id=? AND producto_id=?', cli, p); return favoritos(cli); },
    'POST /api/pedidos': ({ cli, d }) => { limite('compra:' + cli, 30, 600); return pedidos.comprar(cli, d); },
    'GET /api/pedidos': ({ cli }) => pedidos.mios(cli),
    [`GET /api/pedidos/${num}`]: ({ cli, k }) => pedidos.ver(pedidos.mio(cli, +k)),
    [`POST /api/pedidos/${num}/cancelar`]: async ({ cli, k }) => { pedidos.mio(cli, +k); return pedidos.cancelar(+k); },
    [`POST /api/pedidos/${num}/devolver`]: ({ cli, k, d }) => { pedidos.mio(cli, +k); pedidos.pedirDevolucion(+k, d); return pedidos.ver(pedidos.mio(cli, +k)); },
    [`POST /api/pedidos/${num}/recibido`]: ({ cli, k, d }) => { pedidos.mio(cli, +k); pedidos.recibi(+k, entero(d.paquete, 1, 1e12, 'paquete')); return pedidos.ver(pedidos.mio(cli, +k)); },
    [`POST /api/pedidos/${num}/problema`]: ({ cli, k, d }) => { pedidos.mio(cli, +k); limite('reclamo:' + cli, 10, 3600); pedidos.reclamar(+k, d); return pedidos.ver(pedidos.mio(cli, +k)); },
    // Solo demostración: el dueño del pedido puede mover sus propios paquetes de prueba
    [`POST /api/demo/pedidos/${num}/avanzar`]: async ({ cli, k, d }) => { pedidos.mio(cli, +k); limite('demo:' + cli, 120, 600); await pedidos.demoAvanzar(+k, entero(d.paquete, 1, 1e12, 'paquete')); return pedidos.ver(pedidos.mio(cli, +k)); },
    [`POST /api/demo/pedidos/${num}/atraso`]: ({ cli, k, d }) => { pedidos.mio(cli, +k); limite('demo:' + cli, 120, 600); pedidos.demoAtraso(+k, entero(d.paquete, 1, 1e12, 'paquete')); return pedidos.ver(pedidos.mio(cli, +k)); },
    'POST /api/borrar-cuenta': ({ cli, s, d }) => { if (d.confirmo !== true) throw new Fallo(400, 'CAMPO', { campo: 'confirmo' }); if (b.uno("SELECT 1 x FROM pedidos WHERE cliente_id=? AND estado IN ('pagado','preparando','enviado','en_pais','aduana','reparto','revision')", cli)) throw new Fallo(409, 'PEDIDOS_ABIERTOS'); pedidos.olvidar(cli); galleta(s, 'c', '', 0); return {}; },
    // Pasarela simulada: hace de "página del banco". No pide ni recibe tarjeta.
    'POST /api/demo/pagar': ({ cli, d }) => { const g = b.uno('SELECT * FROM pagos g JOIN pedidos p ON p.numero=g.pedido WHERE g.sesion=? AND p.cliente_id=?', String(d.sesion), cli); if (!g) throw new Fallo(404, 'NO_EXISTE'); const a = pagos.simularAviso({ sesion: g.sesion, monto: g.monto, moneda: g.moneda, resultado: d.resultado === 'aprobado' ? 'aprobado' : 'rechazado', paisTarjeta: PAISES[d.paisTarjeta] ? d.paisTarjeta : g.pais }); return pedidos.confirmarPago(a.crudo, a.firma); },
    'POST /api/pagos/aviso': ({ crudo, q }) => pedidos.confirmarPago(crudo, q.headers['x-firma']),

    'POST /api/panel/entrar': ({ d, s, ip }) => { limite('dueno:' + ip, 8, 900); limite('dueno', 40, 900); const x = b.uno('SELECT * FROM dueno WHERE id=1'), ok = claveCorrecta(String(d.clave || '').slice(0, 100), x?.clave || falsa()), paso = x && verificarTotp(cripto.abrir(x.secreto), String(d.codigo || ''), x.ultimo, cfg.ahora()); if (!x || !ok || paso == null) { registrar(ip, 'panel', 'Intento de entrada fallido'); throw new Fallo(401, 'DATOS_INCORRECTOS'); } b.hacer('UPDATE dueno SET ultimo=? WHERE id=1', paso); abrir(s, 'd', null, 8 * 3600); registrar('dueño', 'panel', 'Entró al panel'); return {}; },
    'POST /api/panel/salir': ({ q, s }) => cerrar(q, s, 'd'),
    'GET /api/panel/datos': () => n.panel.datos(),
    'POST /api/panel/paises/([A-Z]{2})': ({ d, k }) => { paises.cambiar(k, d, 'dueño'); cambiaronPrecios(); return {}; },
    'POST /api/panel/proveedores/([a-z]+)': async ({ d, k }) => { const c = prov.dar(k); if (!c) throw new Fallo(404, 'NO_EXISTE'); if (typeof d.activo === 'boolean') { b.hacer('UPDATE proveedores SET activo=? WHERE id=?', d.activo ? 1 : 0, k); registrar('dueño', 'proveedor', `${c.nombre}: ${d.activo ? 'activado' : 'pausado'}`); } if (['bien', 'caido', 'corte'].includes(d.modo) && c.simular) { c.simular.modo(d.modo); registrar('dueño', 'demo', `${c.nombre}: modo ${d.modo}`); } await catalogo.sincronizar(); cambiaronPrecios(); return {}; },
    'POST /api/panel/productos/([a-z0-9-]{1,40})': ({ d, k }) => { const x = b.uno('SELECT * FROM productos WHERE id=?', k); if (!x) throw new Fallo(404, 'NO_EXISTE'); const g = d.ganancia === null ? null : d.ganancia === undefined ? x.ganancia : entero(d.ganancia, -90, 500, 'ganancia'), pausa = typeof d.pausado === 'boolean' ? +d.pausado : x.pausado; b.hacer('UPDATE productos SET ganancia=?, pausado=? WHERE id=?', g, pausa, k); registrar('dueño', 'producto', `${k}: ganancia ${x.ganancia ?? 'del país'}→${g ?? 'del país'}, ${pausa ? 'pausado' : 'a la venta'}`); cambiaronPrecios(); return {}; },
    'GET /api/panel/productos': ({ url }) => n.panel.productos(url.searchParams.get('q') || '', +url.searchParams.get('pagina') || 0),
    'POST /api/panel/ofertas/previa': ({ d }) => n.panel.previa(d),
    'POST /api/panel/ofertas': ({ d }) => { const r = n.panel.crearOferta(d); registrar('dueño', 'oferta', `${r.producto}: ${r.pct}%${r.pierde ? ' (aceptando pérdida)' : ''}`); return r; },
    [`POST /api/panel/ofertas/${num}/quitar`]: ({ k }) => { ofertas.anular(+k); registrar('dueño', 'oferta', `quitada la #${k}`); return {}; },
    [`POST /api/panel/pedidos/${num}/responder`]: ({ d, k }) => { pedidos.responder(+k, entero(d.reclamo, 1, 1e12, 'reclamo'), d.respuesta); registrar('dueño', 'reclamo', `#${k}: respondido`); return {}; },
    [`POST /api/panel/pedidos/${num}`]: async ({ d, k }) => { registrar('dueño', 'pedido', `#${k}: ${texto(d.accion, 30, 2, 'accion')}`); if (d.accion.startsWith('devolucion_')) pedidos.decidirDevolucion(+k, d.accion.slice(11)); else await pedidos.accion(+k, d.accion, d.paquete); await pedidos.procesar(); return {}; },
    'POST /api/panel/demo/avanzar': async () => { for (const q of b.todos("SELECT * FROM paquetes WHERE estado IN ('confirmado','enviado','en_pais','aduana','reparto')")) prov.dar(q.proveedor).simular?.avanzar(`GE-${q.pedido}-${q.id}`); await pedidos.sincronizar(); return {}; },
    'POST /api/panel/respaldo': () => { n.respaldos.hacer(); registrar('dueño', 'respaldo', 'Copia hecha a mano'); return {}; },
  };
  const LIBRES = new Set(['GET /api/tienda', 'GET /api/producto/([a-z0-9-]{1,40})', 'POST /api/cotizar', 'POST /api/registro', 'POST /api/entrar', 'POST /api/salir', 'POST /api/pagos/aviso', 'POST /api/panel/entrar', 'POST /api/panel/salir']);
  const rutas = Object.entries(R).map(([k, f]) => { const [m, r] = k.split(' '); return { m, re: new RegExp('^' + r + '$'), f, libre: LIBRES.has(k), quien: LIBRES.has(k) ? null : r.startsWith('/api/panel/') ? 'd' : 'c', aviso: r === '/api/pagos/aviso' }; });
  const leer = (q, max) => new Promise((ok, mal) => { const t = []; let n = 0; q.on('data', x => { n += x.length; if (n > max) { mal(new Fallo(413, 'MUY_GRANDE')); q.removeAllListeners('data'); q.resume(); } else t.push(x); }); q.on('end', () => ok(Buffer.concat(t).toString())); q.on('error', mal); });

  const manejar = async (q, s) => {
    for (const [k, v] of Object.entries({ 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'x-frame-options': 'DENY', 'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()', 'cross-origin-opener-policy': 'same-origin', 'x-robots-tag': 'noindex' })) s.setHeader(k, v);
    const json = (e, o) => { s.writeHead(e, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); s.end(JSON.stringify(o)); };
    try {
      const host = q.headers.host || '', puerto = cfg.origen ? 0 : srv.address().port, origen = cfg.origen || 'http://' + host;
      if (cfg.origen ? host !== new URL(cfg.origen).host : ![`localhost:${puerto}`, `127.0.0.1:${puerto}`].includes(host)) throw new Fallo(421, 'DIRECCION');
      const url = new URL(q.url, origen), ruta = url.pathname, ip = q.socket.remoteAddress;
      if (ruta.startsWith('/api/')) {
        limite('todo:' + ip, 900, 60); let d = {}, crudo = '';
        const r = rutas.map(x => ({ x, m: x.m === q.method && x.re.exec(ruta) })).find(x => x.m); if (!r) throw new Fallo(404, 'NO_EXISTE');
        const ses = r.x.quien && sesion(q, r.x.quien); if (r.x.quien && !ses) throw new Fallo(401, 'ENTRA_PRIMERO');
        if (q.method === 'POST') {
          // La pasarela no manda Origin: su aviso se protege con la firma
          if (!r.x.aviso && (q.headers.origin !== origen || q.headers['x-grow-envios'] !== '1' || !/^application\/json/.test(q.headers['content-type'] || ''))) throw new Fallo(403, 'ORIGEN_INVALIDO');
          crudo = await leer(q, 32768); try { d = JSON.parse(crudo); } catch { throw new Fallo(400, 'DATOS'); } if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Fallo(400, 'DATOS');
        }
        const out = await r.x.f({ q, s, d, crudo, ip, url, k: r.m[1], cli: ses?.cliente_id });
        if (q.method === 'POST') await pedidos.procesar();
        // Solo se comprime el catálogo, que es público; las respuestas con datos personales van sin comprimir
        const como = (ruta === '/api/tienda' || ruta.startsWith('/api/producto/')) && acepta(q);
        if (como) { const c = (como === 'br' ? brotliCompressSync : gzipSync)(JSON.stringify(out), como === 'br' ? { params: { 1: 4 } } : undefined); s.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-encoding': como, vary: 'accept-encoding' }); return s.end(c); }
        return json(200, out ?? {});
      }
      if (q.method !== 'GET' && q.method !== 'HEAD') throw new Fallo(405, 'NO_PERMITIDO');
      const suelto = archivos.get(ruta), a = suelto || archivos.get(ruta === '/panel' ? '/panel.html' : '/index.html');
      if (suelto && q.headers['if-none-match'] === a.etag) { s.writeHead(304); return s.end(); }
      const como = a.br && acepta(q);
      s.writeHead(suelto || PAGINAS.test(ruta) ? 200 : 404, { 'content-type': a.tipo, etag: a.etag, 'cache-control': /^\/(fuentes|fotos)\//.test(ruta) ? 'public, max-age=604800' : 'no-cache', ...(como ? { 'content-encoding': como, vary: 'accept-encoding' } : {}) }); s.end(q.method === 'HEAD' ? undefined : como ? a[como] : a.c);
    } catch (e) { if (s.headersSent) return s.destroy(); if (e instanceof Fallo) { if (e.estado === 429) s.setHeader('retry-after', String(e.datos.espera)); if (e.estado === 413) s.setHeader('connection', 'close'); return json(e.estado, { error: e.codigo, datos: e.datos }); } console.error(new Date().toISOString(), e.stack); json(500, { error: 'FALLO_INTERNO' }); }
  };
  const srv = createServer(manejar);
  srv.requestTimeout = 20000; srv.headersTimeout = 10000;

  // Trabajo en segundo plano: reintentos, seguimiento, atrasos, existencias y copia diaria
  let relojes = [];
  const seguro_ = f => async () => { try { await f(); } catch (e) { console.error(new Date().toISOString(), e.stack); } };
  return {
    ...n, srv, cuenta, manejar,
    arrancar() { relojes = [setInterval(seguro_(pedidos.procesar), 2000), setInterval(seguro_(pedidos.sincronizar), 30000), setInterval(seguro_(async () => { pedidos.revisarTiempos(); if ((await catalogo.sincronizar()).cambios) vitrina.invalidar(); n.respaldos.diaria(); }), 60000)]; seguro_(() => n.respaldos.diaria())(); },
    parar() { relojes.forEach(clearInterval); },
    ponerClave(clave, secreto = secretoTotp()) { b.hacer('INSERT INTO dueno VALUES(1,?,?,0) ON CONFLICT(id) DO UPDATE SET clave=excluded.clave, secreto=excluded.secreto, ultimo=0', hashClave(clave), cripto.cifrar(secreto)); b.hacer("DELETE FROM sesiones WHERE tipo='d'"); registrar('sistema', 'clave', 'Clave nueva del panel'); return secreto; },
    hayDueno: () => !!b.uno('SELECT 1 x FROM dueno'),
  };
}
