// La página de un producto: 3 fotos, variantes, oferta, medidas y entrega.
import { h, api, nota, icono } from '/comun.js';
import { E, t, a, ir, btn, irBoton, dinero, dia, leer, guardar, contador, ponerCarrito, vacio } from '/base.js';

const guardado = new Map(); // así volver a un producto no repite la consulta
const unaVez = (clave, pedir) => { if (!guardado.has(clave)) guardado.set(clave, pedir().catch(e => { guardado.delete(clave); throw e; })); return guardado.get(clave); };
export const olvidarProductos = () => guardado.clear();

export function producto(id) {
  const p = E.porId.get(id); if (!p) return [vacio('alerta', t('noExiste'), '', irBoton(t('seguir'), '/', 'principal'))];
  guardar('vistos', [id, ...leer('vistos', []).filter(x => x !== id)].slice(0, 12));
  const codigo = E.tienda.pais.codigo;
  let v = p.variantes.find(x => !x.agotado) || p.variantes[0];

  /* Galería: tres fotos que se deslizan */
  const imagen = (ruta, k) => h('img', { src: ruta + '.webp', alt: k ? t('fotoN', { n: k + 1, t: 3 }) : p.nombre, width: 900, height: 900, ...(k ? { loading: 'lazy' } : { fetchpriority: 'high' }) });
  const rutas = [p.foto, p.foto + '-2', p.foto + '-3'];
  const carril = h('div.carril', rutas.map((r, k) => h('span.foto', imagen(r, k))));
  const irFoto = k => carril.scrollTo({ left: k * carril.clientWidth, behavior: 'smooth' });
  const minis = rutas.map((r, k) => h('button.mini', { type: 'button', 'aria-label': t('fotoN', { n: k + 1, t: 3 }), 'aria-current': k ? null : 'true', onclick: () => irFoto(k) }, h('img', { src: r + (k ? '.webp' : '-c.webp'), alt: '', width: 56, height: 56, loading: 'lazy' })));
  carril.addEventListener('scroll', () => { const n = Math.round(carril.scrollLeft / (carril.clientWidth || 1)); minis.forEach((b, k) => k === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); }, { passive: true });

  const precio = h('div.precio-grande'), cifra = h('strong'), oferta = h('div.oferta-info'), llega = h('li');
  const carro = () => { const x = icono('carrito'); x.classList.add('ico-carrito'); return x; };
  const entrega = async () => {
    const pedida = v.id;
    if (v.agotado) return llega.replaceChildren();
    llega.replaceChildren(icono('camion'), h('div.columna', h('div.esq.alto-1'), h('div.esq.alto-1.corto')));
    try {
      const q = await unaVez(codigo + pedida, () => api('cotizar', { pais: codigo, lineas: [{ v: pedida, c: 1 }] })); if (v.id !== pedida || !q.llega) return;
      llega.replaceChildren(icono('camion'), h('div', h('strong', t('llega', { a: dia(q.llega[0]), b: dia(q.llega[1]) })), h('span.gris', t('envioN', { v: dinero(q.envio, q.moneda) }))));
    } catch { if (v.id === pedida) llega.replaceChildren(); }
  };
  const botones = p.variantes.map(x => h('button.opcion', { type: 'button', disabled: !!x.agotado, onclick: () => { v = x; poner(); } }, x.agotado ? `${x.nombre} · ${t('agotado')}` : x.nombre));
  const agregar = btn([carro(), h('span', t('agregar'))], b => {
    const c = E.carrito.map(x => ({ ...x })), ya = c.find(x => x.v === v.id); if (ya) ya.c = Math.min(10, ya.c + 1); else c.push({ v: v.id, c: 1 });
    ponerCarrito(c);
    b.replaceChildren(icono('bien'), h('span', t('agregadoB')));
    clearTimeout(b.reloj); b.reloj = setTimeout(() => b.replaceChildren(carro(), h('span', t('agregar'))), 1600);
    nota(t('agregado'), false, a('a', '/carrito', t('verCarrito')));
  }, 'principal.ancho');
  if (p.agotado) { agregar.disabled = true; agregar.replaceChildren(h('span', t('agotado'))); }

  const poner = () => {
    cifra.textContent = dinero(v.total);
    precio.replaceChildren(h('p.precio', dinero(v.total)), ...(v.antes ? [h('s', h('span.oculto', t('antes') + ' '), dinero(v.antes)), h('b.rebaja', `−${v.pct}%`)] : []));
    oferta.replaceChildren(...(v.pct ? [p.fin && contador(p.fin), p.quedan != null && h('span.quedan', t('quedan', { n: p.quedan })), h('p.gris.chico', t('notaAnterior'))].filter(Boolean) : []));
    botones.forEach((b, k) => b.setAttribute('aria-pressed', String(p.variantes[k] === v)));
    entrega();
  };
  poner();

  const corazon = E.yo && btn(icono('corazon'), async b => {
    const si = !E.yo.favoritos.includes(p.id); E.yo.favoritos = await api('favoritos', { p: p.id, si });
    b.setAttribute('aria-pressed', String(si)); b.setAttribute('aria-label', t(si ? 'guardado' : 'favorito'));
  }, 'cuadro.corazon', { 'aria-pressed': String(E.yo.favoritos.includes(p.id)), 'aria-label': t(E.yo.favoritos.includes(p.id) ? 'guardado' : 'favorito') });

  // La descripción y las medidas llegan aparte; lo principal ya se ve mientras tanto
  const detalles = h('div.columna', h('div.esq.alto-1'), h('div.esq.alto-1'), h('div.esq.alto-1.corto'));
  unaVez('p' + codigo + id, () => api(`producto/${id}?pais=${codigo}`)).then(d => detalles.replaceChildren(
    h('div.grupo', h('h3', t('descripcion')), h('p', d.texto)),
    h('div.grupo', h('h3', t('medidas')), h('p', d.medidas))), () => detalles.replaceChildren());

  return [h('article.prod',
    h('div.galeria', carril, h('div.minis', minis),
      h('button.btn.cuadro.volver', { type: 'button', 'aria-label': t('volver'), onclick: () => history.length > 1 ? history.back() : ir('/') }, icono('atras')), corazon),
    h('div.info',
      h('div.grupo', h('h1', p.nombre), precio, oferta, h('p.gris', t('incluye'))),
      p.variantes.length > 0 && h('div.grupo', h('h3', p.eje), h('div.opciones', { role: 'group', 'aria-label': p.eje }, botones)),
      h('div.accion', h('span.cifra.sola', cifra), agregar),
      h('ul.datos', llega, h('li', icono('volver'), h('div', h('strong', t('devoluciones')), h('span.gris', t('devolN', { n: E.tienda.pais.devolucion }))))),
      detalles))];
}
