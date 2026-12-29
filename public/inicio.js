// Buscador, portada y lista con filtros.
import { h, icono } from '/comun.js';
import { E, t, a, ir, anotar, dinero, leer, guardar, ficha, rejillaLarga, vacio, btn, pieLegal } from '/base.js';

const llano = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const categorias = () => Object.keys(E.tienda.categorias).filter(c => E.tienda.productos.some(p => p.cat === c));
// Todas las palabras deben aparecer en el nombre o la categoría (sin importar la "s" del plural)
function coincide(q) {
  const palabras = llano(q).split(/\s+/).filter(Boolean).map(x => x.length > 3 ? x.replace(/(es|s)$/, '') : x);
  return p => { const donde = llano(p.nombre + ' ' + E.tienda.categorias[p.cat]); return palabras.every(x => donde.includes(x)); };
}

/* ───── Buscador con sugerencias e historial ───── */
export function buscador() {
  const actual = location.pathname === '/buscar' ? new URLSearchParams(location.search).get('q') || '' : '';
  const caja = h('div.sugerencias', { id: 'sugerencias', hidden: true });
  const campo = h('input', { type: 'search', value: actual, placeholder: t('buscarPon'), 'aria-label': t('buscarPon'), 'aria-controls': 'sugerencias', autocomplete: 'off', enterkeyhint: 'search', maxlength: '60' });
  const buscarYa = q => {
    q = q.trim();
    if (q) guardar('busquedas', [q, ...leer('busquedas', []).filter(x => llano(x) !== llano(q))].slice(0, 6));
    caja.hidden = true; campo.blur(); ir('/buscar' + (q ? '?q=' + encodeURIComponent(q) : ''));
  };
  const opcion = (dibujo, texto, accion) => h('button.sugerencia', { type: 'button', onclick: accion }, typeof dibujo === 'string' ? icono(dibujo, 20) : dibujo, h('span', texto));
  const mostrar = () => {
    const q = campo.value.trim();
    let hijos;
    if (!q) {
      const antes = leer('busquedas', []);
      hijos = antes.length ? [h('p.gris', t('recientes')), antes.map(x => opcion('reloj', x, () => buscarYa(x))), h('button.sugerencia.borrar', { type: 'button', onclick: () => { guardar('busquedas', []); mostrar(); } }, t('borrarHist'))]
        : [h('p.gris', t('enCategoria')), categorias().slice(0, 6).map(c => opcion('buscar', E.tienda.categorias[c], () => { caja.hidden = true; ir('/buscar?cat=' + c); }))];
    } else {
      const productos = E.tienda.productos.filter(coincide(q)).slice(0, 6);
      hijos = [categorias().filter(c => llano(E.tienda.categorias[c]).includes(llano(q))).map(c => opcion('todo', E.tienda.categorias[c], () => { caja.hidden = true; ir('/buscar?cat=' + c); })),
        productos.map(p => opcion(h('img', { src: p.foto + '-c.webp', alt: '', width: 40, height: 40 }), p.nombre, () => { caja.hidden = true; ir('/p/' + p.id); })),
        opcion('buscar', t('buscarEsto', { q: q.slice(0, 30) }), () => buscarYa(q))];
    }
    caja.replaceChildren(...hijos.flat(2)); caja.hidden = false;
  };
  const forma = h('form.busca', { role: 'search', onsubmit: e => { e.preventDefault(); buscarYa(campo.value); } }, h('label.buscador', icono('buscar'), campo), caja);
  campo.addEventListener('focus', mostrar); campo.addEventListener('input', mostrar);
  caja.addEventListener('mousedown', e => e.preventDefault()); // así el toque no quita el foco antes de tiempo
  forma.addEventListener('focusout', e => { if (!forma.contains(e.relatedTarget)) caja.hidden = true; });
  forma.addEventListener('keydown', e => { if (e.key === 'Escape') { caja.hidden = true; campo.blur(); } });
  return forma;
}

/* ───── Anuncios propios ───── */
function carrusel() {
  const lista = E.tienda.productos.filter(p => !p.agotado), por = id => E.porId.get(id);
  const rebajados = lista.filter(p => p.pct).sort((x, y) => y.pct - x.pct), nuevo = lista.filter(p => p.nuevo).sort((x, y) => y.nuevo - x.nuevo)[0];
  const anuncios = [
    ['.oscuro', 'anOfertas', rebajados.length ? t('anOfertasT', { n: rebajados[0].pct }) : t('anOfertasN'), '/buscar?oferta=1', rebajados[0] || lista[0]],
    ['.verde', 'anNovedades', t('anNovedadesT'), '/buscar?orden=nuevos', nuevo || lista[1]],
    ['.claro', 'anHogar', t('anHogarT'), '/buscar?cat=hogar', por('hogar-2') || lista.find(p => p.cat === 'hogar')],
    ['.gris-anuncio', 'anTec', t('anTecT'), '/buscar?cat=tecnologia', por('tecnologia-1') || lista.find(p => p.cat === 'tecnologia')],
  ].filter(x => x[4]);
  const carril = h('div.carril', anuncios.map(([clase, titulo, texto, ruta, p], k) => a('a.anuncio' + clase, ruta,
    h('span.anuncio-texto', h('strong', t(titulo)), h('span.anuncio-sub', texto), h('span.anuncio-boton', t('verYa'))),
    h('span.anuncio-foto', h('img', { src: p.foto + '-c.webp', alt: '', width: 400, height: 400, ...(k ? { loading: 'lazy' } : { fetchpriority: 'high' }) })))));
  const paso = () => carril.firstElementChild.offsetWidth + 8;
  const actual = () => Math.round(carril.scrollLeft / paso());
  const tope = () => Math.max(0, Math.round((carril.scrollWidth - carril.clientWidth) / paso()));
  const irA = k => carril.scrollTo({ left: k * paso(), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const puntos = anuncios.map((x, k) => h('button.punto-anuncio', { type: 'button', 'aria-label': t('anuncio', { n: k + 1, t: anuncios.length }), 'aria-current': k ? null : 'true', onclick: () => irA(k) }, h('i')));
  carril.addEventListener('scroll', () => { const n = actual(); puntos.forEach((b, k) => k === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); }, { passive: true });
  const flecha = (clase, dibujo, texto, d) => h('button.btn.cuadro.flecha' + clase, { type: 'button', 'aria-label': t(texto), onclick: () => irA((actual() + d + tope() + 1) % (tope() + 1)) }, icono(dibujo));
  const marco = h('section.anuncios', carril, flecha('.izq', 'izquierda', 'anterior', -1), flecha('.der', 'derecha', 'siguiente', 1), h('div.puntos', puntos));
  // Pasa solo, salvo que lo estén tocando o prefieran menos movimiento
  let quieto = false;
  for (const [e, v] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false], ['touchstart', true]]) marco.addEventListener(e, () => { quieto = v; }, { passive: true });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let visto = false;
    const reloj = setInterval(() => {
      if (marco.isConnected) visto = true; else { if (visto) clearInterval(reloj); return; }
      if (!quieto && !document.hidden) irA((actual() + 1) % (tope() + 1));
    }, 5000);
  }
  return marco;
}

const seccion = (titulo, lista, ruta, arriba) => lista.length > 0 && h('section.seccion',
  h('div.titulo-lista', h('h2', titulo), a('a.ver-todo', ruta, t('verTodo'), icono('derecha', 20))),
  h('div.tira', lista.slice(0, 10).map((p, k) => ficha(p, arriba ? k : 9))));

// "Para ti": primero las categorías que se han mirado, mezcladas para que no salga todo igual
function paraTi() {
  const gustos = {};
  for (const [k, id] of [...leer('vistos', []), ...(E.yo?.favoritos || [])].entries()) { const p = E.porId.get(id); if (p) gustos[p.cat] = (gustos[p.cat] || 0) + 20 - Math.min(k, 19); }
  const grupos = categorias().sort((x, y) => (gustos[y] || 0) - (gustos[x] || 0)).map(c => E.tienda.productos.filter(p => p.cat === c && !p.agotado));
  const mezcla = [];
  for (let k = 0; grupos.some(g => k < g.length); k++) for (const g of grupos) if (g[k]) mezcla.push(g[k]);
  return [...mezcla, ...E.tienda.productos.filter(p => p.agotado)];
}

export function inicio() {
  const lista = E.tienda.productos, hay = lista.filter(p => !p.agotado);
  const ofertas = hay.filter(p => p.pct).sort((x, y) => (x.fin || Infinity) - (y.fin || Infinity) || y.pct - x.pct);
  const baratos = hay.filter(p => p.desde < E.tienda.pais.diezDolares).sort((x, y) => x.desde - y.desde);
  const nuevos = hay.filter(p => p.nuevo).sort((x, y) => y.nuevo - x.nuevo);
  return [
    h('div.lema', h('h1', t('lema')), h('p.gris', t('precioFinal'))),
    carrusel(),
    h('nav.categorias', { 'aria-label': t('categorias') }, categorias().map((c, k) => a('a.categoria', '/buscar?cat=' + c,
      h('span.marco-foto', h('img', { src: `/fotos/cat-${c}.webp`, alt: '', width: 80, height: 80, loading: k < 5 ? 'eager' : 'lazy' })), h('span', E.tienda.categorias[c])))),
    seccion(t('ofertasHoy'), ofertas, '/buscar?oferta=1', true),
    seccion(t('menosDiez'), baratos, '/buscar?precio=0'),
    seccion(t('novedades'), nuevos, '/buscar?orden=nuevos'),
    h('section.seccion', h('h2', t('paraTi')), rejillaLarga(paraTi(), 'n', 9)),
    pieLegal(),
  ];
}

/* ───── Lista con filtros y orden ───── */
const ORDENES = { reco: 'oReco', menor: 'oMenor', mayor: 'oMayor', nuevos: 'oNuevos' };
export function buscar() {
  const u = new URLSearchParams(location.search);
  const f = { q: (u.get('q') || '').slice(0, 60), cat: u.get('cat') || '', precio: u.get('precio') || '', oferta: u.get('oferta') || '', rapido: u.get('rapido') || '', orden: ORDENES[u.get('orden')] ? u.get('orden') : 'reco' };
  if (f.cat && !E.tienda.categorias[f.cat]) f.cat = '';
  const d = E.tienda.pais.diezDolares, TRAMOS = [[0, d], [d, d * 2.5], [d * 2.5, d * 5], [d * 5, Infinity]];
  const nombreTramo = ([x, y]) => !x ? t('pMenos', { a: dinero(y) }) : y === Infinity ? t('pMas', { a: dinero(x) }) : t('pEntre', { a: dinero(x), b: dinero(y) });
  const titulo = h('h1'), cuenta = h('p.gris', { role: 'status' }), salida = h('div.columna'), grupos = h('div.grupos-filtro'), rotulo = h('span');
  const panel = h('div.panel-filtros', { id: 'filtros', hidden: history.state?.filtros !== true }, grupos);
  const abrir = h('button.btn', { type: 'button', 'aria-expanded': String(!panel.hidden), 'aria-controls': 'filtros', onclick: () => { panel.hidden = !panel.hidden; abrir.setAttribute('aria-expanded', String(!panel.hidden)); anotar({ filtros: !panel.hidden }); } }, icono('filtro', 20), rotulo);
  const orden = h('select', { 'aria-label': t('ordenar'), onchange: e => cambiar('orden', e.target.value) }, Object.entries(ORDENES).map(([k, v]) => h('option', { value: k, selected: f.orden === k }, t(v))));
  const limpiar = () => { Object.assign(f, { q: '', cat: '', precio: '', oferta: '', rapido: '' }); const campo = document.querySelector('.busca input'); if (campo) campo.value = ''; poner(); };
  const cambiar = (k, v) => { f[k] = v; poner(); };
  const grupo = (nombre, clave, opciones) => h('div.grupo', h('h3', nombre), h('div.opciones', { role: 'group', 'aria-label': nombre }, opciones.map(([v, texto]) => h('button.opcion', { type: 'button', 'aria-pressed': String(f[clave] === v), onclick: () => cambiar(clave, v) }, texto))));
  function poner() {
    const q = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && !(k === 'orden' && v === 'reco')));
    history.replaceState(history.state, '', '/buscar' + (q.size ? '?' + q : ''));
    let r = E.tienda.productos.filter(f.q ? coincide(f.q) : () => true);
    if (f.cat) r = r.filter(p => p.cat === f.cat);
    const tramo = f.precio !== '' && TRAMOS[+f.precio]; if (tramo) r = r.filter(p => p.desde >= tramo[0] && p.desde < tramo[1]);
    if (f.oferta) r = r.filter(p => p.pct >= (f.oferta === '20' ? 20 : 1));
    if (f.rapido) r = r.filter(p => p.dias[1] <= 12);
    if (f.orden === 'menor') r = [...r].sort((x, y) => x.desde - y.desde);
    if (f.orden === 'mayor') r = [...r].sort((x, y) => y.desde - x.desde);
    if (f.orden === 'nuevos') r = [...r].sort((x, y) => (y.nuevo || 0) - (x.nuevo || 0));
    r = [...r.filter(p => !p.agotado), ...r.filter(p => p.agotado)]; // lo agotado, al final
    titulo.textContent = f.q ? t('resultadosDe', { q: f.q }) : f.cat ? E.tienda.categorias[f.cat] : f.oferta ? t('ofertas') : f.orden === 'nuevos' ? t('novedades') : t('todos');
    cuenta.textContent = r.length === 1 ? t('unProducto') : t('nProductos', { n: r.length });
    const activos = [f.cat, f.precio, f.oferta, f.rapido].filter(x => x !== '').length;
    rotulo.textContent = t('filtros') + (activos ? ` (${activos})` : '');
    grupos.replaceChildren(
      grupo(t('fCategoria'), 'cat', [['', t('todas')], ...categorias().map(c => [c, E.tienda.categorias[c]])]),
      grupo(t('fPrecio'), 'precio', [['', t('cualquiera')], ...TRAMOS.map((x, k) => [String(k), nombreTramo(x)])]),
      grupo(t('fDescuento'), 'oferta', [['', t('cualquiera')], ['1', t('enOferta')], ['20', t('veintePct')]]),
      grupo(t('fEnvio'), 'rapido', [['', t('cualquiera')], ['1', t('rapido')]]),
      activos > 0 ? btn(t('quitarFiltros'), limpiar, 'plano') : '');
    salida.replaceChildren(...(r.length ? rejillaLarga(r).filter(Boolean)
      : [vacio('buscar', f.oferta && !f.q && !f.cat && f.precio === '' ? t('sinOfertas') : t('sinResultados'), t('sinResultadosAyuda'), btn(t('quitarFiltros'), limpiar, 'principal'))]));
  }
  poner();
  return [h('div.titulo-lista', titulo, cuenta), h('div.herramientas-lista', abrir, orden), panel, salida, pieLegal()];
}
