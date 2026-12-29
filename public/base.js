// Lo que comparten todas las pantallas: datos, textos, dinero, navegación, tarjetas y listas.
import { h, api, nota, fecha, fechaHora, icono, boton, imagen } from '/comun.js';
import { T, ESTADOS, ERRORES } from '/textos.js';

export const guardar = (k, v) => { try { localStorage.setItem('ge-' + k, JSON.stringify(v)); } catch { /* sin espacio: se sigue sin guardar */ } };
export const leer = (k, d) => { try { return JSON.parse(localStorage.getItem('ge-' + k)) ?? d; } catch { return d; } };
// pintar y marco los pone app.js
export const E = { tienda: null, yo: null, carrito: leer('carrito', []), desfase: 0, avisos: [], pintar: () => {}, marco: () => {} };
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
export const ir = r => { anotar({ y: scrollY }); history.pushState(null, '', r); if (r === '/carrito') document.getElementById('nota').className = ''; window.scrollTo(0, 0); return E.pintar(); };
export const a = (sel, ruta, ...x) => h(sel, { href: ruta, onclick: e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); ir(ruta); } }, ...x);
export const btn = (contenido, accion, clase = '', extra = {}) => boton(contenido, accion, clase, extra, error);
export const irBoton = (texto, ruta, clase = '') => btn(texto, () => ir(ruta), clase);

export const cuantos = () => E.carrito.reduce((s, l) => s + l.c, 0);
export const ponerCarrito = c => { E.carrito = c; guardar('carrito', c); E.marco(); };
export function alCarrito(v, c = 1) { const l = E.carrito.map(x => ({ ...x })), ya = l.find(x => x.v === v); if (ya) ya.c = Math.min(10, ya.c + c); else l.push({ v, c }); ponerCarrito(l); }

export const vacio = (dibujo, titulo, ayuda, ...acciones) => h('div.vacio', h('div.marco-icono', icono(dibujo, 40)), h('h2', titulo), ayuda && h('p', ayuda), ...acciones);
export const etiqueta = e => h('span.etiqueta' + (['entregado', 'enviado', 'reparto', 'pagado', 'reembolsada', 'aprobada'].includes(e) ? '.bien' : ['perdido', 'retenido'].includes(e) ? '.mal' : ''), estado(e));
export const foto = (ruta, alt = '', extra = {}) => h('span.foto', imagen(ruta, { alt, loading: 'lazy', ...extra }));
// Cuánto ocupa una tarjeta en cada pantalla (8, 6, 5, 3 o 2 columnas): con esto se elige qué medida de foto bajar
export const TARJETA = '(min-width:3000px) 11.5vw, (min-width:2000px) 15vw, (min-width:1024px) 18vw, (min-width:600px) 30vw, 45vw';

// Ruta visible para volver: Inicio › Cocina › Ollas. El último es donde estás.
export const migas = (...pasos) => h('nav.migas', { 'aria-label': t('estasEn') }, h('ol', [[t('inicio'), '/'], ...pasos].map(([texto, ruta], k, l) => h('li', k === l.length - 1 ? h('span', { 'aria-current': 'page' }, texto) : a('a', ruta, texto)))));

/* ───── Datos de la tienda. Lo que se pidió hace menos de un minuto no se vuelve a pedir ───── */
const pedido = new Map();
export const olvidar = () => pedido.clear();
// Lo mismo para lo que no es una dirección, como el total del carrito al pasar de un paso a otro
export function recordar(clave, pedir) {
  const ya = pedido.get(clave); if (ya && Date.now() - ya.cuando < 60e3) return ya.p;
  const p = pedir(); pedido.set(clave, { p, cuando: Date.now() }); p.catch(() => pedido.delete(clave)); return p;
}
export function traer(ruta, valores = {}) {
  const q = new URLSearchParams({ pais: E.tienda.pais.codigo, ...Object.fromEntries(Object.entries(valores).filter(([, v]) => v !== '' && v != null && v !== false)) }), clave = `${ruta}?${q}`;
  if (pedido.size > 60) pedido.clear();
  return recordar(clave, () => api(clave));
}
// Sin ?pais el servidor responde República Dominicana, y la página ya la va pidiendo mientras carga
export async function cargarTienda(codigo) {
  const d = await api('tienda' + (codigo && codigo !== 'DO' ? '?pais=' + codigo : ''));
  E.tienda = d; olvidar(); if (d.ahora) E.desfase = d.ahora - Date.now();
  guardar('pais', d.pais?.codigo); document.documentElement.lang = d.pais?.idioma || 'es';
}
export const categoria = c => E.tienda.categorias.find(x => x.id === c);

/* ───── Guardados: en la cuenta, o en este teléfono si aún no tiene ───── */
export const guardados = () => E.yo ? E.yo.favoritos : leer('favoritos', []);
export async function guardarProducto(p, si) {
  if (E.yo) E.yo.favoritos = await api('favoritos', { p, si });
  else guardar('favoritos', si ? [p, ...guardados().filter(x => x !== p)].slice(0, 60) : guardados().filter(x => x !== p));
}
// Al entrar, lo guardado en el teléfono pasa a la cuenta
export async function entroCuenta(yo) {
  E.yo = yo;
  for (const p of leer('favoritos', [])) try { await guardarProducto(p, true); } catch { /* ese producto ya no existe */ }
  localStorage.removeItem('ge-favoritos'); E.avisosYa?.();
}

/* ───── Contador de ofertas: solo sale si la oferta tiene final ───── */
const dos = n => String(n).padStart(2, '0');
export const resta = ms => { const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), hh = Math.floor(s / 3600) % 24; return d ? `${d} d ${hh} h` : `${dos(hh)}:${dos(Math.floor(s / 60) % 60)}:${dos(s % 60)}`; };
export const contador = fin => h('span.cuenta', { 'data-fin': String(fin) }, icono('reloj', 16), h('span', t('terminaEn', { t: resta(fin - ahora()) })));
export const estrellas = r => h('span.estrellas', icono('estrella', 16), h('span', t('notaDe', { n: r.media })), h('span.gris', `(${r.n === 1 ? t('unaResena') : t('nResenas', { n: r.n })})`));

/* ───── Tarjeta de producto ───── */
export function ficha(p, k = 9) {
  return a('a.ficha' + (p.agotado ? '.sin' : ''), '/p/' + p.id,
    h('span.foto', imagen(p.foto, { vista: p.vista, sizes: TARJETA, loading: k < 3 ? 'eager' : 'lazy' }), // solo las que se ven al abrir: el resto no compite con ellas
      p.pct && h('b.rebaja', `−${p.pct}%`), p.agotado && h('span.sello', t('agotado'))),
    h('span.nombre', p.nombre),
    p.nota && estrellas(p.nota),
    h('span.precios', p.varios && h('small', t('desde')), h('strong.precio-ficha', dinero(p.desde)), p.antes && h('s', h('span.oculto', t('antes') + ' '), dinero(p.antes))),
    h('span.envio-ficha', t('envioIncl', { a: p.dias[0], b: p.dias[1] })),
    p.fin && contador(p.fin),
    p.quedan != null && h('span.quedan', t('quedan', { n: p.quedan })));
}
export const tira = (lista, atras = 9) => h('div.tira', lista.map((p, k) => ficha(p, atras + k)));

// Rejilla que pide de 20 en 20 al bajar. Tras 3 páginas espera un toque, para poder llegar al pie.
export const PAGINA = 20;
export const cuantosVer = donde => Math.min(200, Math.max(PAGINA, history.state?.[donde] || 0));
export function rejilla(primera, filtros, donde = 'n', atras = 0) {
  const caja = h('div.rejilla'), abajo = h('div.mas-abajo', { 'aria-hidden': 'true' }), pie = h('div.columna');
  let n = 0, solas = 0, ocupado = false, mirar;
  const poner = r => {
    caja.append(...r.productos.map((p, k) => ficha(p, atras + n + k))); n += r.productos.length;
    if (n >= r.total || !r.productos.length) { mirar?.disconnect(); pie.replaceChildren(); return false; }
    return true;
  };
  const mas = async () => {
    if (ocupado) return; ocupado = true;
    try { if (poner(await traer('catalogo', { ...filtros, desde: n, cuantos: PAGINA }))) { anotar({ [donde]: n }); if (++solas >= 3) boton(); else { mirar.unobserve(abajo); mirar.observe(abajo); } } }
    catch (e) { error(e); boton(); } finally { ocupado = false; }
  };
  const boton = () => { mirar.disconnect(); pie.replaceChildren(btn(t('verMas'), async () => { await mas(); }, 'ancho')); };
  if (poner(primera)) { pie.append(abajo); mirar = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) mas(); }, { rootMargin: '600px' }); mirar.observe(abajo); }
  return [caja, pie];
}

export const pieLegal = () => h('nav.pie-legal', { 'aria-label': t('ayudaT') }, [['/ayuda', 'ayuda'], ['/contacto', 'contacto'], ['/legal/envios', 'enviosCostos'], ['/legal/devoluciones', 'devoluciones'], ['/legal/terminos', 'terminos'], ['/legal/privacidad', 'privacidad'], ['/legal/creditos', 'creditos']].map(([r, k]) => a('a', r, t(k))));
// Botón que pide un segundo toque antes de algo que no se deshace
export const doble = (texto, accion, clase = 'plano') => { let listo = false; return btn(texto, async b => { if (!listo) { listo = true; b.textContent = t('seguro'); b.classList.add('fallo'); return; } await accion(); }, clase); };
// Marca el campo equivocado con su mensaje al lado, o avisa abajo si no se sabe cuál es
export function errorEn(forma, x) {
  const mal = x.datos?.campo && forma.elements[x.datos.campo]; if (!mal) return error(x);
  mal.setAttribute('aria-invalid', 'true'); mal.parentElement.append(h('span.aviso-campo', { role: 'alert' }, textoError(x))); mal.focus();
}
export const limpiarErrores = forma => { forma.querySelectorAll('.aviso-campo').forEach(x => x.remove()); forma.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid')); };
// Formulario que no se envía dos veces y conserva lo escrito si algo falla
export const formulario = (extra, enviar, accion, ...hijos) => h('form', { ...extra, onsubmit: async e => {
  e.preventDefault(); const f = e.target; if (enviar.getAttribute('aria-busy')) return; enviar.setAttribute('aria-busy', 'true'); limpiarErrores(f);
  try { await accion(Object.fromEntries(new FormData(f)), f); } catch (x) { errorEn(f, x); } finally { enviar.removeAttribute('aria-busy'); }
} }, ...hijos);
