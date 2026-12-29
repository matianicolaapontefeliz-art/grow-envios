export function h(sel, props, ...hijos) {
  const [etiqueta, ...clases] = sel.split('.'), e = document.createElement(etiqueta || 'div');
  if (clases.length) e.className = clases.join(' ');
  if (props != null && props !== false && props.constructor !== Object) { hijos.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...hijos.flat(Infinity).filter(x => x != null && x !== false));
  return e;
}

// Iconos propios de GROW Envíos: cuadrícula de 24, trazo de 2 con puntas redondas.
const TRAZOS = {
  inicio: 'M4 11 12 4l8 7M6 10v10h12V10M10 20v-5h4v5',
  buscar: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20',
  carrito: 'M3 4h2l2.4 11.2h10.2L20 7H6M9 20h.01M17 20h.01',
  pedidos: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8M8 6l8 4',
  cuenta: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c1-4 4-5 7-5s6 1 7 5',
  corazon: 'M12 20s-8-4.6-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.400 12 20 12 20z',
  atras: 'M19 12H5M11 6l-6 6 6 6',
  mas: 'M12 5v14M5 12h14',
  menos: 'M5 12h14',
  basura: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  bien: 'M5 12.5l4.5 4.5L19 7.5',
  cerrar: 'M6 6l12 12M18 6 6 18',
  camion: 'M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  volver: 'M9 8 5 12l4 4M5 12h10a4 4 0 0 0 0-8h-2',
  escudo: 'M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6zM9 12l2 2 4-4',
  abajo: 'M6 9l6 6 6-6',
  alerta: 'M12 4 3 20h18zM12 10v4M12 17h.01',
  mundo: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  todo: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
  telefono: 'M8 3h8v18H8zM11 18h2',
  salir: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
  reloj: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2',
  campana: 'M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21h4',
  filtro: 'M4 6h16M7 12h10M10 18h4',
  copiar: 'M9 9h11v11H9zM5 15H4V4h11v1',
  ayuda: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01',
  fuera: 'M14 4h6v6M20 4l-9 9M19 14v6H4V5h6',
  derecha: 'M9 6l6 6-6 6',
  estrella: 'M12 4l2.500 5.200 5.500.8-4 4 1 5.600L12 17l-5 2.600 1-5.600-4-4 5.500-.8z',
  comparar: 'M4 5h6v14H4zM14 5h6v14h-6z',
  mensaje: 'M4 5h16v11H10l-4 4v-4H4z',
  lugar: 'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  izquierda: 'M15 6l-6 6 6 6',
  flecha: 'M5 19 18.500 5.500M8.500 5.500h10v10',
  ojo: 'M2.500 12C5 7.500 8.500 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-6 6.500-9.500 6.500S5 16.500 2.500 12zM12 14.800a2.800 2.800 0 1 0 0-5.600 2.800 2.800 0 0 0 0 5.600z',
  ampliar: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20M10.5 8v5M8 10.5h5',
};
export function icono(nombre, tam = 24) {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), t = document.createElementNS(ns, 'path');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: tam, height: tam, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false' })) s.setAttribute(k, v);
  t.setAttribute('d', TRAZOS[nombre]); s.append(t); s.style.width = s.style.height = tam / 16 + 'rem'; // crece con la letra
  return s;
}

/* ───── Fotos ─────
   Cada foto está guardada en varias medidas, en AVIF y en WebP; el navegador baja solo la que su pantalla necesita.
   vista: [medida más grande, vista previa de 6×6 puntos]. Sin ella (miniaturas) se usa la de 400.
   tope: no mostrarla más grande que sus propios puntos, para que nunca se vea borrosa. */
const MEDIDAS = [400, 600, 800, 1200, 2000];
// Al abrir la tienda, las fotos que todavía no se ven esperan a que lleguen las de la primera pantalla
let cola = [], faltan = 0;
const soltar = () => { const c = cola || []; cola = null; c.forEach(f => f()); };
export function urgente(img) { faltan++; const fin = () => { if (!--faltan) soltar(); }; img.addEventListener('load', fin, { once: true }); img.addEventListener('error', fin, { once: true }); return img; }
if (globalThis.addEventListener) { for (const e of ['scroll', 'pointerdown', 'keydown']) addEventListener(e, soltar, { once: true, passive: true, capture: true }); setTimeout(soltar, 3500); }

export function imagen(ruta, { vista, sizes, tope, circulo, solo, ...extra } = {}) {
  const mayor = sizes && vista ? vista[0] : 400, medidas = solo || (circulo ? [240, 400] : [...new Set([...MEDIDAS.filter(m => m <= mayor), mayor])]);
  const lista = tipo => medidas.map(m => `${ruta}-${m}.${tipo} ${m}w`).join(', ');
  const img = h('img', { alt: '', width: 400, height: 400, decoding: 'async', ...extra });
  if (tope) img.style.maxWidth = img.style.maxHeight = mayor / (devicePixelRatio || 1) + 'px';
  const caja = h('picture', h('source', { type: 'image/avif' }), img);
  if (vista) { // la vista previa se ve hasta que llega la foto
    const c = previa(vista[1]), fin = () => { img.classList.remove('llegando'); c.remove(); };
    img.classList.add('llegando'); img.addEventListener('load', fin, { once: true }); img.addEventListener('error', fin, { once: true }); caja.append(c);
  }
  // las medidas van antes que la dirección, para que no se pida una que no toca
  const avif = caja.firstChild, pedir = () => { avif.sizes = img.sizes = sizes || '100px'; avif.srcset = lista('avif'); img.srcset = lista('webp'); img.src = `${ruta}-400.webp`; };
  if (extra.loading !== 'lazy') { if (cola) urgente(img); pedir(); }
  else if (cola) { cola.push(pedir); setTimeout(() => { if (!faltan) soltar(); }); } else pedir();
  return caja;
}
// Producto recortado, con transparencia: para ponerlo sobre un color. Solo existe si el producto trae «recorte».
export const recorte = (ruta, extra = {}) => imagen(ruta.replace('/fotos/', '/fotos/recorte/'), { solo: [400, 800], ...extra });
function previa(texto) {
  const c = h('canvas.previa', { width: 6, height: 6, 'aria-hidden': 'true' }), x = c.getContext('2d'), d = x.createImageData(6, 6);
  let k = 0; for (const par of atob(texto)) for (const v of [par.charCodeAt(0) >> 4, par.charCodeAt(0) & 15]) { d.data[k++] = v * 17; if (k % 4 === 3) d.data[k++] = 255; }
  x.putImageData(d, 0, 0); return c;
}

const sinRed = () => Object.assign(new Error('SIN_RED'), { codigo: 'SIN_RED' });
export async function api(ruta, cuerpo) {
  const signal = AbortSignal.timeout(30000); let r, d;
  try {
    r = await fetch('/api/' + ruta, cuerpo === undefined ? { signal } : { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-grow-envios': '1' }, body: JSON.stringify(cuerpo) });
    d = await r.json();
  } catch (e) { if (e instanceof SyntaxError) d = { error: 'FALLO_INTERNO' }; else throw sinRed(); }
  if (!r.ok || d.error) throw Object.assign(new Error(d.error), { codigo: d.error, datos: d.datos });
  return d;
}

// Aviso breve abajo. "enlace" es opcional: un elemento para seguir (por ejemplo, Ver carrito). "antes": una foto o un dibujo
let reloj;
export function nota(texto, mal, enlace, antes, dura = 4000) {
  const n = document.getElementById('nota');
  n.replaceChildren(antes || h('span.sello-flecha', icono(mal ? 'alerta' : 'flecha', 20)), h('span', texto), ...(enlace ? [enlace] : []));
  n.className = 'ver' + (mal ? ' mal' : '');
  clearTimeout(reloj); reloj = setTimeout(() => { n.className = ''; }, dura);
}
export const fecha = (t, idioma) => new Date(t).toLocaleDateString(idioma === 'en' ? 'en-US' : 'es-DO', { day: 'numeric', month: 'short' });
export const fechaHora = (t, idioma) => new Date(t).toLocaleString(idioma === 'en' ? 'en-US' : 'es-DO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

// Botón con estado "cargando" mientras trabaja y "error" si falla
export function boton(contenido, accion, clase = '', extra = {}, alFallar = () => {}) {
  return h('button.btn' + (clase && '.' + clase), { type: 'button', ...extra, onclick: async e => {
    const b = e.currentTarget; if (b.dataset.ocupado) return; // un doble toque no repite la acción
    b.dataset.ocupado = '1'; const espera = setTimeout(() => b.setAttribute('aria-busy', 'true'), 120);
    try { await accion(b); } catch (x) { b.classList.add('fallo'); setTimeout(() => b.classList.remove('fallo'), 1600); alFallar(x); } finally { clearTimeout(espera); delete b.dataset.ocupado; b.removeAttribute('aria-busy'); }
  } }, contenido);
}

// Para dibujos propios (el recorrido del paquete)
export function svg(etiqueta, atributos = {}, ...hijos) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', etiqueta);
  for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
  e.append(...hijos.flat(Infinity).filter(x => x != null && x !== false));
  return e;
}
