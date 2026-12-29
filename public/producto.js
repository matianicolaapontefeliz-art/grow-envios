// La página de un producto. Orden fijo: fotos, nombre, precio total, entrega, variantes, comprar,
// detalles, medidas, devolución, preguntas, reseñas y parecidos.
import { h, api, nota, icono } from '/comun.js';
import { E, t, a, ir, btn, dinero, dia, leer, guardar, contador, alCarrito, categoria, migas, traer, guardados, guardarProducto, estrellas, ficha, formulario } from '/base.js';

export const nombresLugar = p => { const c = categoria(p.cat); return [c, c?.subs.find(s => s.id === p.sub)]; };

export async function producto(id) {
  const p = await traer('producto/' + id), [cat, sub] = nombresLugar(p);
  guardar('vistos', [id, ...leer('vistos', []).filter(x => x !== id)].slice(0, 12)); guardar('gustos', [p.cat, ...leer('gustos', []).filter(x => x !== p.cat)].slice(0, 4));
  let v = p.variantes.find(x => !x.agotado) || p.variantes[0];

  /* Galería: tres fotos que se deslizan */
  const carril = h('div.carril', p.fotos.map((r, k) => h('span.foto', h('img', { src: r + '.webp', alt: k ? t('fotoN', { n: k + 1, t: p.fotos.length }) : p.nombre, width: 900, height: 900, ...(k ? { loading: 'lazy' } : { fetchpriority: 'high' }) }))));
  const minis = p.fotos.map((r, k) => h('button.mini', { type: 'button', 'aria-label': t('fotoN', { n: k + 1, t: p.fotos.length }), 'aria-current': k ? null : 'true', onclick: () => carril.scrollTo({ left: k * carril.clientWidth, behavior: 'smooth' }) }, h('img', { src: r + (k ? '.webp' : '-c.webp'), alt: '', width: 56, height: 56, loading: 'lazy' })));
  carril.addEventListener('scroll', () => { const n = Math.round(carril.scrollLeft / (carril.clientWidth || 1)); minis.forEach((b, k) => k === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); }, { passive: true });
  const puesto = () => guardados().includes(id);
  const corazon = btn(icono('corazon'), async b => { const si = !puesto(); await guardarProducto(id, si); b.setAttribute('aria-pressed', String(si)); b.setAttribute('aria-label', t(si ? 'guardado' : 'favorito')); }, 'cuadro.corazon', { 'aria-pressed': String(puesto()), 'aria-label': t(puesto() ? 'guardado' : 'favorito') });

  const precio = h('div.precio-grande'), cifra = h('strong'), oferta = h('div.oferta-info'), llega = h('ul.datos');
  const carro = () => { const x = icono('carrito'); x.classList.add('ico-carrito'); return x; };
  const botones = p.variantes.map(x => h('button.opcion', { type: 'button', disabled: !!x.agotado, onclick: () => { v = x; poner(); } }, x.agotado ? `${x.nombre} · ${t('agotado')}` : x.nombre));
  const agregar = btn([carro(), h('span', t('agregar'))], b => {
    alCarrito(v.id); import('/compra.js').catch(() => {}); b.replaceChildren(icono('bien'), h('span', t('agregadoB')));
    clearTimeout(b.reloj); b.reloj = setTimeout(() => b.replaceChildren(carro(), h('span', t('agregar'))), 1600);
    nota(t('agregado'), false, a('a', '/carrito', t('verCarrito')));
  }, 'principal.ancho');
  if (p.agotado) { agregar.disabled = true; agregar.replaceChildren(h('span', t('agotado'))); }
  function poner() {
    cifra.textContent = dinero(v.total);
    precio.replaceChildren(h('p.precio', dinero(v.total)), ...(v.antes ? [h('s', h('span.oculto', t('antes') + ' '), dinero(v.antes)), h('b.rebaja', `−${v.pct}%`)] : []));
    oferta.replaceChildren(...(v.pct ? [p.fin && contador(p.fin), p.quedan != null && h('span.quedan', t('quedan', { n: p.quedan })), h('p.gris.chico', t('notaAnterior'))].filter(Boolean) : []));
    llega.replaceChildren(...(v.agotado ? [] : [h('li', icono('camion'), h('div', h('strong', t('llega', { a: dia(v.llega[0]), b: dia(v.llega[1]) })), h('span.gris', t('envioN', { v: dinero(v.envio) }))))]));
    botones.forEach((b, k) => b.setAttribute('aria-pressed', String(p.variantes[k] === v)));
  }
  poner();

  const plegable = (titulo, ...hijos) => h('details.tarjeta', h('summary', h('h3', titulo), icono('abajo')), ...hijos);
  const n = E.tienda.pais.devolucion;
  return [cat && migas([cat.nombre, '/c/' + cat.id], ...(sub ? [[sub.nombre, `/c/${cat.id}/${sub.id}`]] : []), [p.nombre]),
    h('article.prod',
      h('div.galeria', carril, h('div.minis', minis), corazon),
      h('div.info',
        h('div.grupo', h('h1', p.nombre), p.nota ? estrellas(p.nota) : h('span.etiqueta.bien', t('nuevoP')), precio, oferta, h('p.gris', t('incluye'))),
        llega,
        h('div.grupo', h('h3', p.eje), h('div.opciones', { role: 'group', 'aria-label': p.eje }, botones)),
        h('div.accion', h('span.cifra.sola', cifra), agregar),
        h('section.grupo', h('h2', t('detalles')), h('p', p.texto)),
        h('section.grupo', h('h2', t('medidas')), h('p', p.medidas)),
        h('section.grupo', h('h2', t('devolucionP')), h('ul.datos', h('li', icono('volver'), h('div', h('span', t('devolN', { n }) + ' '), a('a.enlace', '/legal/devoluciones', t('politicaDev')))))),
        h('section.grupo', { id: 'preguntas' }, h('h2', t('preguntas')), h('div.columna',
          p.preguntas.map(q => plegable(q.texto, h('p', q.respuesta))), plegable(t('pgCuesta'), h('p', t('pgCuestaR'))), plegable(t('pgCambio'), h('p', t('pgCambioR', { n }))), preguntar(id))),
        h('section.grupo', { id: 'resenas' }, h('h2', t('resenas')), p.resenas.length ? p.resenas.map(r => h('div.reporte', h('span.estrellas', icono('estrella', 16), t('notaDe', { n: r.nota })), h('strong', r.nombre), r.texto && h('p', r.texto), h('span.gris', dia(r.creado)))) : h('p.gris', t('nuevoT'))))),
    parecidos(p)];
}

function preguntar(id) {
  if (!E.yo) return a('a.btn', '/entrar?sigue=/p/' + id, t('entraPreguntar'));
  const enviar = h('button.btn', { type: 'submit' }, t('enviarPregunta'));
  return h('details.tarjeta', h('summary', h('h3', t('preguntar')), icono('abajo')),
    formulario({}, enviar, async (d, f) => { await api(`producto/${id}/pregunta`, d); f.reset(); f.parentElement.open = false; nota(t('preguntaOk')); }, h('label.campo', t('tuPregunta'), h('textarea', { name: 'texto', required: true, minlength: '5', maxlength: '300' })), enviar));
}

// Parecidos: se eligen 1 o 2 y se comparan con el que se está viendo
function parecidos(p) {
  if (!p.parecidos.length) return null;
  const elegidos = new Set(), enlace = h('div'), botones = [];
  const poner = () => {
    botones.forEach(([id, b]) => { const si = elegidos.has(id); b.setAttribute('aria-pressed', String(si)); b.disabled = !si && elegidos.size >= 2; b.replaceChildren(icono(si ? 'bien' : 'comparar', 20), h('span', t(si ? 'elegido' : 'comparar'))); });
    enlace.replaceChildren(...(elegidos.size ? [a('a.btn.negro.ancho', '/comparar?ids=' + [p.id, ...elegidos].join(','), icono('comparar', 20), t('compararN', { n: elegidos.size + 1 }))] : []));
  };
  const tarjetas = p.parecidos.map(x => { const b = h('button.btn.chico-btn', { type: 'button', onclick: () => { if (!elegidos.delete(x.id)) elegidos.add(x.id); poner(); } }); b.setAttribute('aria-describedby', 'par-' + x.id); botones.push([x.id, b]); const f = ficha(x); f.querySelector('.nombre').id = 'par-' + x.id; return h('div.con-comparar', f, b); });
  poner();
  return h('section.seccion.parecidos', h('div', h('h2', t('parecidos')), h('p.gris', t('compararAyuda'))), h('div.tira', tarjetas), enlace);
}

/* ───── Comparar hasta 3 ───── */
export async function comparar() {
  const ids = [...new Set((new URLSearchParams(location.search).get('ids') || '').split(',').filter(x => /^[a-z0-9-]{1,40}$/.test(x)))].slice(0, 3);
  const ps = (await Promise.all(ids.map(id => traer('producto/' + id).catch(e => { if (e.codigo === 'SIN_RED') throw e; return null; })))).filter(Boolean);
  if (ps.length < 2) return [migas([t('comparacion')]), h('h1', t('comparacion')), h('p', t('compararVacio')), a('a.btn.principal', '/categorias', t('categorias'))];
  const barato = Math.min(...ps.filter(p => !p.agotado).map(p => p.desde)), pronto = Math.min(...ps.map(p => p.dias[1]));
  const fila = (titulo, f) => [h('tr.titulo-fila', h('th', { colspan: String(ps.length), scope: 'rowgroup' }, titulo)), h('tr', ps.map(p => h('td', f(p))))];
  const [cat, sub] = nombresLugar(ps[0]);
  return [cat && migas([cat.nombre, '/c/' + cat.id], ...(sub ? [[sub.nombre, `/c/${cat.id}/${sub.id}`]] : []), [t('comparar')]), h('h1', t('comparacion')),
    h('table.comparacion.c' + ps.length, h('caption.oculto', ps.map(p => p.nombre).join(', ')),
      h('thead', h('tr', ps.map(p => h('th', { scope: 'col' }, a('a', '/p/' + p.id, h('span.foto', h('img', { src: p.foto + '-c.webp', alt: '', width: 400, height: 400 })), h('span', p.nombre)))))),
      h('tbody', fila(t('precioTotal'), p => [h('strong' + (p.desde === barato && !p.agotado ? '.mejor' : ''), (p.varios ? t('desde') + ' ' : '') + dinero(p.desde)), p.pct && h('b.rebaja', `−${p.pct}%`), p.agotado && h('span.etiqueta', t('agotado'))]),
        fila(t('entrega'), p => h('span' + (p.dias[1] === pronto ? '.mejor' : ''), `${dia(p.variantes[0].llega[0])} – ${dia(p.variantes[0].llega[1])}`)),
        fila(t('opcionesP'), p => p.variantes.filter(v => !v.agotado).map(v => v.nombre).join(', ')), fila(t('medidas'), p => p.medidas), fila(t('opinion'), p => p.nota ? estrellas(p.nota) : t('nuevoP')),
        h('tr', ps.map(p => h('td', h('button.btn.ancho', { type: 'button', onclick: () => ir('/p/' + p.id) }, t('verProducto')))))))];
}
