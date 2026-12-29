// Lo que comparten todas las pantallas: datos, textos, dinero, navegación y las tarjetas.
import { h, api, nota, fecha, fechaHora, icono, boton } from '/comun.js';
import { T, ESTADOS, ERRORES } from '/textos.js';

export const guardar = (k, v) => { try { localStorage.setItem('ge-' + k, JSON.stringify(v)); } catch { /* sin espacio: se sigue sin guardar */ } };
export const leer = (k, d) => { try { return JSON.parse(localStorage.getItem('ge-' + k)) ?? d; } catch { return d; } };
// pintar y marco los pone app.js
export const E = { tienda: null, yo: null, carrito: leer('carrito', []), porId: new Map(), desfase: 0, avisos: [], pintar: () => {}, marco: () => {} };
export const sinLeer = () => { const visto = leer('avisos-vistos', 0); return E.avisos.filter(x => x.cuando > visto).length; };

export const i = () => E.tienda?.pais?.idioma === 'en' ? 1 : 0;
export const t = (k, v = {}) => Object.entries(v).reduce((s, [a, b]) => s.replace(`{${a}}`, b), T[k][i()]);
export const par = x => x[i()];
export const estado = e => (ESTADOS[e] || [e, e])[i()];
const formatos = {}; // crear el formato cuesta en un teléfono modesto: se guarda uno por moneda
export const dinero = (v, moneda = E.tienda.pais.moneda) => { const zona = i() ? 'en-US' : moneda === 'EUR' ? 'es-ES' : 'es-DO'; return (formatos[zona + moneda] ||= new Intl.NumberFormat(zona, { style: 'currency', currency: moneda })).format(v / 100); };
export const textoError = e => par(ERRORES[e.codigo] || ERRORES.OTRO).replace('{campo}', T[e.datos?.campo]?.[i()] || e.datos?.campo || '');
export const error = e => nota(textoError(e), true);
export const dia = ms => fecha(ms, E.tienda.pais.idioma);
export const momento = ms => fechaHora(ms, E.tienda.pais.idioma);
export const ahora = () => Date.now() + E.desfase; // la hora del servidor, para que el contador no dependa del reloj del teléfono

// Antes de cambiar de pantalla se anota dónde estaba, para volver al mismo sitio
export const anotar = x => history.replaceState({ ...history.state, ...x }, '');
export const ir = r => { anotar({ y: scrollY }); history.pushState(null, '', r); if (r === '/carrito') document.getElementById('nota').className = ''; E.pintar(); window.scrollTo(0, 0); };
export const a = (sel, ruta, ...x) => h(sel, { href: ruta, onclick: e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); ir(ruta); } }, ...x);
export const btn = (contenido, accion, clase = '', extra = {}) => boton(contenido, accion, clase, extra, error);
export const irBoton = (texto, ruta, clase = '') => btn(texto, () => ir(ruta), clase);

export const cuantos = () => E.carrito.reduce((s, l) => s + l.c, 0);
export const ponerCarrito = c => { E.carrito = c; guardar('carrito', c); E.marco(); };

export const vacio = (dibujo, titulo, ayuda, ...acciones) => h('div.vacio', h('div.marco-icono', icono(dibujo, 40)), h('h2', titulo), ayuda && h('p', ayuda), ...acciones);
export const etiqueta = e => h('span.etiqueta' + (['entregado', 'enviado', 'reparto', 'pagado', 'reembolsada', 'aprobada'].includes(e) ? '.bien' : ['perdido', 'retenido'].includes(e) ? '.mal' : ''), estado(e));
export const foto = (ruta, alt = '', extra = {}) => h('span.foto', h('img', { src: ruta + '-c.webp', alt, width: 400, height: 400, loading: 'lazy', ...extra }));

// Sin ?pais el servidor responde República Dominicana, y la página ya la va pidiendo mientras carga
export async function cargarTienda(codigo) {
  const d = await api('tienda' + (codigo && codigo !== 'DO' ? '?pais=' + codigo : ''));
  E.tienda = d; E.porId = new Map(d.productos.map(p => [p.id, p])); if (d.ahora) E.desfase = d.ahora - Date.now();
  guardar('pais', d.pais?.codigo); document.documentElement.lang = d.pais?.idioma || 'es';
}

/* ───── Contador de ofertas: solo sale si la oferta tiene final ───── */
const dos = n => String(n).padStart(2, '0');
export const resta = ms => { const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), hh = Math.floor(s / 3600) % 24; return d ? `${d} d ${hh} h` : `${dos(hh)}:${dos(Math.floor(s / 60) % 60)}:${dos(s % 60)}`; };
export const contador = fin => h('span.cuenta', { 'data-fin': String(fin) }, icono('reloj', 16), h('span', t('terminaEn', { t: resta(fin - ahora()) })));

/* ───── Tarjeta de producto ───── */
export function ficha(p, k = 9) {
  const varios = new Set(p.variantes.filter(v => !v.agotado).map(v => v.total)).size > 1;
  return a('a.ficha' + (p.agotado ? '.sin' : ''), '/p/' + p.id,
    h('span.foto', h('img', { src: p.foto + '-c.webp', alt: '', width: 400, height: 400, loading: k < 3 ? 'eager' : 'lazy' }), // solo las que se ven al abrir: el resto no compite con ellas
      p.pct && h('b.rebaja', `−${p.pct}%`), p.agotado && h('span.sello', t('agotado'))),
    h('span.nombre', p.nombre),
    h('span.precios', varios && h('small', t('desde')), h('strong.precio-ficha', dinero(p.desde)), p.antes && h('s', h('span.oculto', t('antes') + ' '), dinero(p.antes))),
    h('span.envio-ficha', t('envioIncl', { a: p.dias[0], b: p.dias[1] })),
    p.fin && contador(p.fin),
    p.quedan != null && h('span.quedan', t('quedan', { n: p.quedan })));
}

// Rejilla que carga de 20 en 20 al bajar
export function rejillaLarga(lista, donde = 'n', atras = 0) { // atras: rejilla que no se ve al abrir
  const rejilla = h('div.rejilla'), abajo = h('div.mas-abajo', { 'aria-hidden': 'true' });
  let n = 0, mirar;
  const mas = hasta => {
    rejilla.append(...lista.slice(n, hasta).map((p, k) => ficha(p, atras + n + k))); n = Math.min(hasta, lista.length);
    if (n >= lista.length) { mirar?.disconnect(); abajo.remove(); }
  };
  mas(Math.max(20, history.state?.[donde] || 0));
  if (n < lista.length) {
    mirar = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; mas(n + 20); anotar({ [donde]: n }); if (n < lista.length) { mirar.unobserve(abajo); mirar.observe(abajo); } }, { rootMargin: '600px' });
    mirar.observe(abajo);
  }
  return [rejilla, n < lista.length && abajo];
}

export const pieLegal = () => h('nav.pie-legal', a('a', '/ayuda', t('ayuda')), a('a', '/legal/terminos', t('terminos')), a('a', '/legal/privacidad', t('privacidad')), a('a', '/legal/devoluciones', t('devoluciones')), a('a', '/legal/creditos', t('creditos')));
