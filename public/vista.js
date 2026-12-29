// Vista rápida: fotos, precio, entrega y opciones en una hoja, sin salir de la página.
import { h, icono, imagen } from '/comun.js';
import { t, a, btn, plata, dia, traer, abrirCapa, agregar, corazon, error, contador } from '/base.js';
import { formas } from '/formas.js';

export async function vistaRapida(p) {
  const cuerpo = h('div.vista', { 'data-tema': p.cat }, h('div.vista-fotos', formas(p.cat), h('div.carril', h('span.foto', imagen(p.foto, { sizes: '(min-width:900px) 28rem, 90vw', solo: [400, 600, 800] })))),
    h('div.vista-info', h('h2', p.nombre), h('div.esq.alto-1.corto'), h('div.esq.alto-2')));
  const caja = h('dialog.hoja.hoja-vista', { 'aria-label': `${t('vistaRapida')}: ${p.nombre}` }, h('button.btn.cuadro.cerrar-hoja', { type: 'button', 'aria-label': t('cerrar'), onclick: () => capa.cerrar() }, icono('cerrar')), cuerpo);
  const capa = abrirCapa(caja);
  let d; try { d = await traer('producto/' + p.id); } catch (e) { capa.cerrar(); return error(e); }
  let v = d.variantes.find(x => !x.agotado) || d.variantes[0];

  const carril = cuerpo.querySelector('.carril'), puntos = d.fotos.map((x, k) => h('i', { 'data-si': k ? null : '1' }));
  carril.append(...d.fotos.slice(1).map((x, k) => h('span.foto', imagen(x.ruta, { vista: x.vista, sizes: '(min-width:900px) 28rem, 90vw', loading: 'lazy', alt: t('fotoN', { n: k + 2, t: d.fotos.length }) }))));
  carril.tabIndex = 0; carril.setAttribute('role', 'group'); carril.setAttribute('aria-label', p.nombre);
  carril.addEventListener('scroll', () => { const n = Math.round(carril.scrollLeft / carril.clientWidth); puntos.forEach((x, k) => k === n ? x.setAttribute('data-si', '1') : x.removeAttribute('data-si')); }, { passive: true });
  const mover = n => carril.scrollBy({ left: n * carril.clientWidth, behavior: 'smooth' });
  cuerpo.firstChild.append(h('div.vista-pasos', h('button.btn.cuadro', { type: 'button', 'aria-label': t('anterior'), onclick: () => mover(-1) }, icono('izquierda')), h('span.vista-puntos', puntos), h('button.btn.cuadro', { type: 'button', 'aria-label': t('siguiente'), onclick: () => mover(1) }, icono('derecha'))));

  const precio = h('div.precio-grande'), llega = h('p.vista-llega'), opciones = d.variantes.map(x => h('button.opcion', { type: 'button', disabled: !!x.agotado, onclick: () => { v = x; poner(); } }, x.nombre));
  const sumar = btn(h('span', t(d.agotado ? 'agotado' : 'agregar')), () => { const img = cuerpo.querySelector('.foto img'); agregar(v.id, { ...p, variante: d.variantes.length > 1 ? v.nombre : '' }, img); capa.cerrar(); }, 'principal.ancho', { disabled: !!d.agotado });
  function poner() {
    precio.replaceChildren(h('p.precio', plata(v.total)), ...(v.antes ? [h('s', h('span.oculto', t('antes') + ' '), plata(v.antes)), h('b.rebaja', `−${v.pct}%`)] : []));
    llega.replaceChildren(icono('flecha', 20), h('span', t('llega', { a: dia(v.llega[0]), b: dia(v.llega[1]) })));
    opciones.forEach((b, k) => b.setAttribute('aria-pressed', String(d.variantes[k] === v)));
  }
  poner();
  cuerpo.lastChild.replaceChildren(h('h2', p.nombre), precio, h('p.gris', t('incluye')), v.pct && d.fin ? contador(d.fin) : '', llega,
    h('div.grupo', h('h3', d.eje), h('div.opciones', { role: 'group', 'aria-label': d.eje }, opciones)),
    h('p.vista-texto', d.texto), h('div.vista-acciones', sumar, corazon(p)), a('a.enlace', '/p/' + p.id, t('verDetalles')));
}
