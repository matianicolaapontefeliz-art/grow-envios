// La parte web: archivos, cabeceras de seguridad, sesiones, límites y a qué función va cada dirección.
// No sabe nada de productos ni de pedidos: eso vive en las rutas de cada módulo.
import { createServer } from 'node:http';
import { brotliCompressSync, gzipSync, constants } from 'node:zlib';
import { extname } from 'node:path';
import { huella } from '../cripto.js';
import { Fallo } from '../fallo.js';
import { PAGINAS } from './paginas.js';

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";
const SEGURIDAD = {
  'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'x-frame-options': 'DENY',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()', 'cross-origin-opener-policy': 'same-origin', 'x-robots-tag': 'noindex',
};
const MAX_CUERPO = 32768;

// Cuántas veces se puede hacer algo en un rato. Las cuentas vencidas se limpian solas.
export function crearLimites() {
  const cuenta = new Map();
  function limite(clave, max, seg) {
    const t = Date.now(); let x = cuenta.get(clave);
    if (!x || x.vence < t) {
      if (cuenta.size > 2e4) { for (const [k, v] of cuenta) if (v.vence < t) cuenta.delete(k); if (cuenta.size > 1e5) cuenta.clear(); }
      cuenta.set(clave, x = { n: 0, vence: t + seg * 1e3 });
    }
    if (++x.n > max) throw new Fallo(429, 'MUCHOS_INTENTOS', { espera: Math.ceil((x.vence - t) / 1e3) });
  }
  return { cuenta, limite };
}

// rutas: [{ ruta: 'GET /api/algo', quien: null | 'c' | 'd' | 'c?', f, publica }]
//   quien: null = cualquiera · 'c' = cliente con sesión · 'd' = dueño · 'c?' = con o sin sesión
//   publica: la respuesta no lleva datos personales y se puede comprimir
export function crearWeb({ cfg, cuentas, archivos, rutas, limite, despues }) {
  const seguro = cfg.origen.startsWith('https://'), pre = seguro ? '__Host-' : '';
  const galleta = (s, tipo, v, seg) => s.setHeader('set-cookie', `${pre}ge_${tipo}=${v}; Path=/; HttpOnly; SameSite=${tipo === 'd' ? 'Strict' : 'Lax'}; Max-Age=${seg}${seguro ? '; Secure' : ''}`);
  const token = (q, tipo) => (q.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(`${pre}ge_${tipo}=`))?.split('=')[1] || '';

  const publicos = new Map();
  for (const [ruta, c] of archivos) {
    const tipo = TIPOS[extname(ruta)] || 'application/octet-stream', escrito = /text|javascript|json|svg|manifest/.test(tipo); // fotos y letras ya vienen comprimidas
    if (c.leer) { publicos.set(ruta, { tipo, leer: c.leer, get etag() { return `"${c.sello()}"`; } }); continue; }
    publicos.set(ruta, { c, tipo, etag: '"' + huella(c).slice(0, 20) + '"', ...(escrito ? { br: brotliCompressSync(c), gzip: gzipSync(c) } : {}) });
  }
  const acepta = q => /\bbr\b/.test(q.headers['accept-encoding'] || '') ? 'br' : /\bgzip\b/.test(q.headers['accept-encoding'] || '') ? 'gzip' : null;
  const comprimir = (t, como) => como === 'br' ? brotliCompressSync(t, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } }) : gzipSync(t);

  const tabla = rutas.map(r => { const [metodo, camino] = r.ruta.split(' '); return { ...r, metodo, re: new RegExp('^' + camino + '$') }; });
  const leer = (q, max) => new Promise((ok, mal) => {
    const t = []; let n = 0;
    q.on('data', x => { n += x.length; if (n > max) { mal(new Fallo(413, 'MUY_GRANDE')); q.removeAllListeners('data'); q.resume(); } else t.push(x); });
    q.on('end', () => ok(Buffer.concat(t).toString())); q.on('error', mal);
  });

  async function api(q, s, { ruta, url, origen, ip }) {
    limite('todo:' + ip, 900, 60);
    let r, m; for (const x of tabla) if (x.metodo === q.method && (m = x.re.exec(ruta))) { r = x; break; }
    if (!r) throw new Fallo(404, 'NO_EXISTE');
    const tipo = r.quien?.[0], ses = tipo && cuentas.sesion(tipo, token(q, tipo));
    if (r.quien && !r.quien.endsWith('?') && !ses) throw new Fallo(401, 'ENTRA_PRIMERO');
    let d = {}, crudo = '';
    if (q.method === 'POST') {
      // La pasarela no manda Origin: su aviso se protege con la firma
      if (!r.firmada && (q.headers.origin !== origen || q.headers['x-grow-envios'] !== '1' || !/^application\/json/.test(q.headers['content-type'] || ''))) throw new Fallo(403, 'ORIGEN_INVALIDO');
      crudo = await leer(q, MAX_CUERPO);
      try { d = JSON.parse(crudo); } catch { throw new Fallo(400, 'DATOS'); }
      if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Fallo(400, 'DATOS');
    }
    const abrir = (t, cli, seg) => { const x = cuentas.abrirSesion(t, cli, seg); galleta(s, t, x.token, x.seg); };
    const cerrar = t => { cuentas.cerrarSesion(token(q, t)); galleta(s, t, '', 0); return {}; };
    const salida = await r.f({ d, crudo, ip, url, k: m[1], cli: ses?.cliente_id, cabeceras: q.headers, abrir, cerrar, limite, pedido: Object.fromEntries(url.searchParams) });
    if (q.method === 'POST') await despues();
    return { salida: salida ?? {}, publica: r.publica };
  }

  async function manejar(q, s) {
    for (const [k, v] of Object.entries(SEGURIDAD)) s.setHeader(k, v);
    const json = (estado, o, como) => {
      const t = JSON.stringify(o); s.writeHead(estado, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...(como ? { 'content-encoding': como, vary: 'accept-encoding' } : {}) });
      s.end(como ? comprimir(t, como) : t);
    };
    try {
      const host = q.headers.host || '', puerto = cfg.origen ? 0 : srv.address().port, origen = cfg.origen || 'http://' + host;
      if (cfg.origen ? host !== new URL(cfg.origen).host : ![`localhost:${puerto}`, `127.0.0.1:${puerto}`].includes(host)) throw new Fallo(421, 'DIRECCION');
      const url = new URL(q.url, origen), ruta = url.pathname;
      // Solo se comprime lo público; las respuestas con datos personales van sin comprimir
      if (ruta.startsWith('/api/')) { const { salida, publica } = await api(q, s, { ruta, url, origen, ip: q.socket.remoteAddress }); return json(200, salida, publica && acepta(q)); }
      if (q.method !== 'GET' && q.method !== 'HEAD') throw new Fallo(405, 'NO_PERMITIDO');
      const suelto = publicos.get(ruta), a = suelto || publicos.get(ruta === '/panel' ? '/panel.html' : '/index.html');
      if (suelto && q.headers['if-none-match'] === a.etag) { s.writeHead(304); return s.end(); }
      const como = a.br && acepta(q), cuerpo = a.leer ? await a.leer() : a.c;
      s.writeHead(suelto || PAGINAS.test(ruta) ? 200 : 404, { 'content-type': a.tipo, etag: a.etag, 'cache-control': /^\/(fuentes|fotos)\//.test(ruta) ? 'public, max-age=604800' : 'no-cache', ...(como ? { 'content-encoding': como, vary: 'accept-encoding' } : {}) });
      s.end(q.method === 'HEAD' ? undefined : como ? a[como] : cuerpo);
    } catch (e) {
      if (s.headersSent) return s.destroy();
      if (!(e instanceof Fallo)) { console.error(new Date().toISOString(), e.stack); return json(500, { error: 'FALLO_INTERNO' }); }
      if (e.estado === 429) s.setHeader('retry-after', String(e.datos.espera)); if (e.estado === 413) s.setHeader('connection', 'close');
      json(e.estado, { error: e.codigo, datos: e.datos });
    }
  }
  const srv = createServer(manejar);
  srv.requestTimeout = 20000; srv.headersTimeout = 10000;
  return { srv, manejar };
}
