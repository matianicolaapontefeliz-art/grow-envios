// Lo que comparten todas las pantallas: datos, textos, dinero, navegación, tarjetas y listas.
import { h, api, nota, fecha, fechaHora, icono, boton, imagen } from '/comun.js';
import { T, ESTADOS, ERRORES } from '/textos.js';
import { formas, sobreColor } from '/formas.js';

export const guardar = (k, v) => { try { localStorage.setItem('ge-' + k, JSON.stringify(v)); } catch { /* sin espacio: se sigue sin guardar */ } };
export const leer = (k, d) => { try { return JSON.parse(localStorage.getItem('ge-' + k)) ?? d; } catch { return d; } };
// pintar y marco los pone app.js
export const E = { tienda: null, yo: null, carrito: leer('carrito', []), desfase: 0, avisos: [], pintar: () => {}, marco: () => {}, capa: null, saltarAtras: false };
export const sinLeer = () => { const visto = leer('avisos-vistos', 0); return E.avisos.filter(x => x.cuando > visto).length; };

export const i = () => E.tienda?.pais?.idioma === 'en' ? 1 : 0;
export const t = (k, v = {}) => Object.entries(v).reduce((s, [a, b]) => s.replace(`{${a}}`, b), T[k][i()]);
export const par = x => x[i()];
export const estado = e => (ESTADOS[e] || [e, e])[i()];
const formatos = {}; // crear el formato cuesta en un teléfono modesto: se guarda uno por moneda
export const dinero = (v, moneda = E.tienda.pais.moneda) => { const zona = i() ? 'en-US' : moneda === 'EUR' ? 'es-ES' : 'es-DO'; return (formatos[zona + moneda] ||= new Intl.NumberFormat(zona, { style: 'currency', currency: moneda })).format(v / 100); };
// Para tarjetas y carteles: sin los centavos cuando son .00
export const plata = (v, moneda) => dinero(v, moneda).replace(/[.,]00(?=\D*$)/, '');
export const textoError = e => par(ERRORES[e.codigo] || ERRORES.OTRO).replace('{campo}', T[e.datos?.campo]?.[i()] || e.datos?.campo || '');
export const error = e => nota(textoError(e), true);
export const dia = ms => fecha(ms, E.tienda.pais.idioma);
export const momento = ms => fechaHora(ms, E.tienda.pais.idioma);
export const ahora = () => Date.now() + E.desfase; // la hora del servidor, para que el contador no dependa del reloj del teléfono

// Antes de cambiar de pantalla se anota dónde estaba, para volver al mismo sitio
export const anotar = x => history.replaceState({ ...history.state, ...x }, '');
export const ir = r => {
  // Desde una hoja abierta (vista rápida), la página nueva ocupa el lugar de la hoja en el historial
  if (E.capa) { E.capa.quitar(); history.replaceState(null, '', r); } else { anotar({ y: scrollY }); history.pushState(null, '', r); }
  if (r === '/carrito') document.getElementById('nota').className = ''; window.scrollTo(0, 0); return E.pintar();
};
export const a = (sel, ruta, ...x) => h(sel, { ...(x[0]?.constructor === Object ? x.shift() : {}), href: ruta, onclick: e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); ir(ruta); } }, ...x);
export const btn = (contenido, accion, clase = '', extra = {}) => boton(contenido, accion, clase, extra, error);
export const irBoton = (texto, ruta, clase = '') => btn(texto, () => ir(ruta), clase);

export const cuantos = () => E.carrito.reduce((s, l) => s + l.c, 0);
export const ponerCarrito = c => { E.carrito = c; guardar('carrito', c); E.marcarCarrito?.(); };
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

/* ───── Capas: una hoja encima de la página. El botón Atrás la cierra y te deja donde estabas ───── */
export function abrirCapa(caja, alCerrar = () => {}) {
  anotar({ y: scrollY }); history.pushState({ ...history.state, capa: 1 }, '');
  let porAtras = false;
  const cerrar = atras => { porAtras = atras; caja.classList.add('se-va'); setTimeout(() => caja.close(), quieto() ? 0 : 160); };
  E.capa = { cerrar: () => cerrar(false), atras: () => cerrar(true), quitar: () => { porAtras = true; caja.close(); } };
  caja.addEventListener('cancel', e => { e.preventDefault(); cerrar(false); });
  caja.addEventListener('click', e => { if (e.target === caja) cerrar(false); });
  caja.addEventListener('close', () => { E.capa = null; caja.remove(); if (!porAtras) { E.saltarAtras = true; history.back(); } alCerrar(); }, { once: true });
  document.body.append(caja); caja.showModal();
  return E.capa;
}
export const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ───── Agregar: el producto vuela al carrito, el icono salta y sale un resumen corto ───── */
const irCarrito = () => [...document.querySelectorAll('nav a[href="/carrito"] svg')].find(x => x.getBoundingClientRect().width);
function volar(img) {
  const meta = irCarrito(); if (!img || !meta || quieto() || !img.animate) return;
  const d = img.getBoundingClientRect(), m = meta.getBoundingClientRect(); if (!d.width) return;
  const lado = Math.min(d.width, d.height, 220), x = d.left + (d.width - lado) / 2, y = d.top + (d.height - lado) / 2;
  const copia = h('img', { src: img.currentSrc || img.src, alt: '' }), vuelo = h('span.vuelo', { 'aria-hidden': 'true' }, copia);
  Object.assign(vuelo.style, { left: x + 'px', top: y + 'px', width: lado + 'px', height: lado + 'px' }); document.body.append(vuelo);
  const dx = m.left + m.width / 2 - x - lado / 2, dy = m.top + m.height / 2 - y - lado / 2, t = { duration: 300, fill: 'forwards' };
  // de lado va parejo y en vertical primero sube: así hace una curva
  vuelo.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], { ...t, easing: 'linear' });
  copia.animate([{ transform: 'translateY(0) scale(1)' }, { transform: `translateY(${Math.min(dy * .25, 0) - 40}px) scale(.62)`, offset: .45 }, { transform: `translateY(${dy}px) scale(.12)` }], { ...t, easing: 'cubic-bezier(.4,0,.6,1)' }).finished.then(() => vuelo.remove(), () => vuelo.remove());
}
// x: { nombre, foto, variante }. "desde" es la foto de donde sale volando
export function agregar(v, x, desde, c = 1) {
  volar(desde); alCarrito(v, c); import('/compra.js').catch(() => {});
  setTimeout(() => nota(h('span.resumen', h('strong', t('agregado')), h('small', [x.nombre, x.variante].filter(Boolean).join(' · ')), h('small', t(cuantos() === 1 ? 'llevasUno' : 'llevas', { n: cuantos() }))), false, a('a', '/carrito', t('verCarrito')), h('span.foto.miniatura', imagen(x.foto))), quieto() ? 0 : 280);
}
export const vistaRapida = p => import('/vista.js').then(m => m.vistaRapida(p));

/* ───── Tarjeta de producto ───── */
const TONOS = { negro: '#1B1B1B', blanco: '#FFFFFF', gris: '#9AA1A1', azul: '#2F63C9', verde: '#2FA35B', rojo: '#D23B2F', rosado: '#F48FB1', amarillo: '#F6C744', naranja: '#F2822E', morado: '#7E57C2', marron: '#7A4A2B', beige: '#DCC7A3', plata: 'linear-gradient(135deg,#E9ECEC,#A9B0B0)', dorado: 'linear-gradient(135deg,#F3D88B,#B98A2B)', transparente: 'linear-gradient(135deg,#FFF 46%,#C9CFCF 46% 54%,#FFF 54%)' };
const punto = x => { const e = h('i.tono'); e.style.background = TONOS[x] || '#DDD'; return e; };
// Qué se puede elegir: puntos de color, "Talla 36 a 40" o "3 tamaños"
export function elecciones(p) {
  const n = p.opciones?.length || 0, talla = /^(Talla|Size)$/.test(p.eje);
  if (n > 1 && p.tonos?.length > 1) return h('span.elige', { 'aria-label': `${p.eje}: ${p.opciones.join(', ')}`, role: 'img' }, p.tonos.slice(0, 5).map(punto), n > 1 && h('small', t('nColores', { n })));
  return h('span.elige', n > 1 && h('small', talla ? `${p.eje} ${p.opciones[0]}–${p.opciones[n - 1]}` : t('nOpciones', { n })));
}
export const entre = dias => { const [x, y] = dias.map(d => ahora() + d * 864e5); return t('llegaCorto', { a: dia(x), b: dia(y) }); };
const corazones = new Set();
export function corazon(p, clase = '') {
  const b = btn(icono('corazon', 22), async () => { const si = !guardados().includes(p.id); await guardarProducto(p.id, si); ponerCorazones(); if (si && !quieto()) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], 250); }, 'cuadro.corazon' + clase, { 'data-p': p.id, 'data-nombre': p.nombre });
  corazones.add(b); marcar(b); return b;
}
const marcar = b => { const si = guardados().includes(b.dataset.p); b.setAttribute('aria-pressed', String(si)); b.setAttribute('aria-label', `${t(si ? 'guardado' : 'favorito')}: ${b.dataset.nombre}`); };
export const ponerCorazones = () => corazones.forEach(b => b.isConnected ? marcar(b) : corazones.delete(b));

// "grande": la destacada, sobre el color de su categoría. El enlace cubre toda la tarjeta; los botones van encima.
export function ficha(p, k = 9, grande = false) {
  const carga = k < 3 ? 'eager' : 'lazy'; // solo las que se ven al abrir: el resto no compite con ellas
  const cuadro = h('span.foto', grande ? sobreColor(p, { sizes: '(min-width:1024px) 30vw, 48vw', loading: carga }) : imagen(p.foto, { vista: p.vista, sizes: TARJETA, loading: carga }));
  // La segunda foto se pide la primera vez que alguien pasa el cursor o toca
  let otra; const segunda = () => { if (grande || otra) return; otra = h('span.segunda', imagen(p.foto + '-2', { sizes: TARJETA, solo: [400, 600] })); cuadro.append(otra); };
  const sumar = p.agotado ? null : btn(grande ? [icono('mas', 20), h('span', t(p.v ? 'agregarCorto' : 'elegir'))] : icono('mas'), () => p.v ? agregar(p.v, p, cuadro.querySelector('img')) : vistaRapida(p), 'cuadro.sumar', { 'aria-label': `${t(p.v ? 'agregarCorto' : 'elegir')}: ${p.nombre}` });
  const precios = [h('span.precios', p.varios && h('small', t('desde')), h('strong.precio-ficha', plata(p.desde)), p.antes && h('s', h('span.oculto', t('antes') + ' '), plata(p.antes)))];
  const caja = h('article.ficha' + (grande ? '.destacada' : '') + (p.agotado ? '.sin' : ''), { 'data-tema': p.cat, 'data-id': p.id },
    grande && formas(p.cat),
    h('div.ficha-foto', cuadro, p.pct && h('b.rebaja', `−${p.pct}%`), p.agotado && h('span.sello', t('agotado')),
      corazon(p), btn(icono('ojo', 22), () => vistaRapida(p), 'cuadro.ojo', { 'aria-label': `${t('vistaRapida')}: ${p.nombre}` }), !grande && sumar),
    h('div.ficha-texto', a('a.ficha-ir', '/p/' + p.id, h('span.nombre', p.nombre)),
      elecciones(p), p.nota && estrellas(p.nota),
      grande ? h('span.cartel', precios) : precios,
      grande && p.antes && h('span.ahorras', t('ahorras', { a: plata(p.antes - p.desde) })),
      h('span.envio-ficha', icono('flecha', 14), entre(p.dias)),
      p.fin && contador(p.fin), p.quedan != null && h('span.quedan', t('quedan', { n: p.quedan })), grande && sumar));
  caja.addEventListener('pointerenter', segunda, { passive: true, once: true }); // con el dedo también salta al tocar
  caja.addEventListener('click', () => anotar({ ultimo: p.id }), true);
  return caja;
}
export const tira = (lista, atras = 9) => h('div.tira', lista.map((p, k) => ficha(p, atras + k)));

// Rejilla con ritmo: de cada 8 productos, el quinto sale grande, y entre bloque y bloque va una colección ("entre").
// Pide de 20 en 20 al bajar. Tras 3 páginas espera un toque, para poder llegar al pie.
export const PAGINA = 20;
export const cuantosVer = donde => Math.min(200, Math.max(PAGINA, history.state?.[donde] || 0));
export const columnas = () => { const w = innerWidth, n = w < 600 ? 2 : w < 1024 ? 3 : w < 2000 ? 5 : w < 3000 ? 6 : 8; return n - (document.querySelector('.lado-filtros:not([hidden])') ? 1 : 0); };
export function rejilla(primera, filtros, donde = 'n', atras = 0, { colecciones = [], sigue } = {}) {
  const caja = h('div.rejilla'), abajo = h('div.mas-abajo', { 'aria-hidden': 'true' }), pie = h('div.columna');
  let n = 0, solas = 0, ocupado = false, mirar; const entreMedio = [...colecciones];
  const poner = r => {
    for (const p of r.productos) {
      // En laptop la grande ocupa 2×2: solo sale si después quedan productos para llenar su costado
      const c = columnas(), cabe = innerWidth < 900 || r.total - n > (c - 2) * 2;
      caja.append(ficha(p, atras + n, n % 8 === 4 && cabe)); n++;
      if (n % 8 === 0 && n < r.total && entreMedio.length) caja.append(entreMedio.shift());
    }
    if (n >= r.total || !r.productos.length) { mirar?.disconnect(); pie.replaceChildren(); if (sigue && n) cerrar(); return false; }
    return true;
  };
  // El hueco que queda al final lo ocupa una invitación a la categoría que sigue
  const cerrar = () => {
    const fin = sigue(); caja.append(fin); let antes = 0;
    new ResizeObserver(() => {
      const c = getComputedStyle(caja).gridTemplateColumns.split(' ').length; if (c === antes) return; antes = c;
      let celdas = 0; for (const x of caja.children) if (x !== fin) celdas += x.matches('.coleccion') ? c : x.matches('.destacada') ? innerWidth < 900 ? c : 4 : 1;
      const libres = (c - celdas % c) % c || c; fin.style.gridColumn = `span ${libres}`; fin.classList.toggle('ancha', libres > 1);
    }).observe(caja);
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

// Colección: una franja de color con tres productos que se asoman y un enlace a todos ellos
export function coleccion({ tema, titulo, n, ruta, productos }) {
  return a('a.coleccion', ruta, { 'data-tema': tema }, formas(tema),
    h('span.coleccion-texto', h('strong', titulo), h('span.coleccion-ir', t(n === 1 ? 'unProducto' : 'nProductos', { n }), icono('flecha', 20))),
    h('span.coleccion-fotos', productos.slice(0, 3).map(p => sobreColor(p, { sizes: '(min-width:900px) 14vw, 26vw', loading: 'lazy' }))));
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
