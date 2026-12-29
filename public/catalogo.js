// Categorías y listas de productos con filtros. Los filtros y los conteos los calcula el servidor.
import { h, icono } from '/comun.js';
import { E, t, a, anotar, dinero, categoria, migas, traer, rejilla, cuantosVer, ficha, vacio, btn, irBoton, pieLegal, error } from '/base.js';

// Todas las categorías y subcategorías en una sola pantalla: cualquiera queda a 2 toques del inicio
export function categorias() {
  return [migas([t('categorias')]), h('h1', t('categorias')),
    h('div.todas-categorias', E.tienda.categorias.map(c => h('section.tarjeta.cat-tarjeta',
      a('a.cat-cabeza', '/c/' + c.id, h('span.foto', h('img', { src: `/fotos/cat-${c.id}.webp`, alt: '', width: 56, height: 56, loading: 'lazy' })), h('h2', c.nombre), icono('derecha', 20)),
      h('div.subs', c.subs.map(s => a('a.opcion', `/c/${c.id}/${s.id}`, s.nombre)))))),
    pieLegal()];
}

const ORDENES = { reco: 'oReco', menor: 'oMenor', mayor: 'oMayor', nuevos: 'oNuevos' }, VARIOS = { talla: 'fTalla', color: 'fColor', material: 'fMaterial', para: 'fPara' };
export async function lista(cat = '', sub = '') {
  const u = new URLSearchParams(location.search), aqui = categoria(cat), sububi = aqui?.subs.find(s => s.id === sub), fija = !!cat;
  if (fija && (!aqui || (sub && !sububi))) return [vacio('alerta', t('noExiste'), '', irBoton(t('categorias'), '/categorias', 'principal'))];
  const f = { q: '', cat, sub, precio: '', oferta: '', rapido: '', talla: '', color: '', material: '', para: '', orden: 'reco' };
  for (const k in f) if (u.get(k) && !(fija && (k === 'cat' || k === 'sub'))) f[k] = u.get(k).slice(0, 80);
  if (!ORDENES[f.orden]) f.orden = 'reco';
  if (f.cat && !categoria(f.cat)) f.cat = '';

  const titulo = h('h1'), cuenta = h('p.gris', { role: 'status' }), aviso = h('div'), salida = h('div.columna'), grupos = h('div.grupos-filtro'), rotulo = h('span'), puestos = h('div.opciones.puestos');
  const panel = h('div.panel-filtros', { id: 'filtros', hidden: history.state?.filtros !== true }, grupos);
  const abrir = h('button.btn', { type: 'button', 'aria-expanded': String(!panel.hidden), 'aria-controls': 'filtros', onclick: () => { panel.hidden = !panel.hidden; abrir.setAttribute('aria-expanded', String(!panel.hidden)); anotar({ filtros: !panel.hidden }); } }, icono('filtro', 20), rotulo);
  const orden = h('select', { 'aria-label': t('ordenar'), onchange: e => cambiar('orden', e.target.value) }, Object.entries(ORDENES).map(([k, v]) => h('option', { value: k, selected: f.orden === k }, t(v))));
  const limpiar = () => { for (const k in f) if (!['q', 'orden'].includes(k) && !(fija && (k === 'cat' || k === 'sub'))) f[k] = ''; return poner(); };
  const cambiar = (k, v) => { f[k] = v; if (k === 'cat') for (const x of ['talla', 'color', 'material', 'para']) f[x] = ''; return poner().catch(error); };
  const alternar = (k, v) => { const l = f[k].split(',').filter(Boolean); return cambiar(k, (l.includes(v) ? l.filter(x => x !== v) : [...l, v]).join(',')); };
  const boton = (texto, puesto, accion, n) => h('button.opcion', { type: 'button', 'aria-pressed': String(puesto), disabled: n === 0 && !puesto, onclick: accion }, texto, n != null && h('small', ` (${n})`));
  const grupo = (nombre, clave, hijos) => h('div.grupo', { 'data-grupo': clave }, h('h3', nombre), h('div.opciones', { role: 'group', 'aria-label': nombre }, hijos));
  const nombreTramo = ([x, y]) => !x ? t('pMenos', { a: dinero(y) }) : y === null ? t('pMas', { a: dinero(x) }) : t('pEntre', { a: dinero(x), b: dinero(y) });

  let turno = 0;
  async function poner() {
    const mio = ++turno, valores = Object.fromEntries(Object.entries(f).filter(([k, v]) => v && !(k === 'orden' && v === 'reco')));
    const q = new URLSearchParams(Object.entries(valores).filter(([k]) => !(fija && (k === 'cat' || k === 'sub'))));
    history.replaceState(history.state, '', location.pathname + (q.size ? '?' + q : ''));
    salida.setAttribute('aria-busy', 'true');
    let r; try { r = await traer('catalogo', { ...valores, facetas: 1, cuantos: cuantosVer('n') }); } finally { if (mio === turno) salida.removeAttribute('aria-busy'); }
    if (mio !== turno) return;
    titulo.textContent = f.q ? t('resultadosDe', { q: f.q }) : fija ? (sububi || aqui).nombre : f.cat ? categoria(f.cat).nombre : f.oferta ? t('ofertas') : f.orden === 'nuevos' ? t('novedades') : t('todos');
    cuenta.textContent = r.total === 1 ? t('unProducto') : t('nProductos', { n: r.total.toLocaleString('es-DO') });
    const c = r.facetas, sinExacto = r.total > 0 && r.parecidos;
    aviso.replaceChildren(...(sinExacto ? [h('p.aviso-lista', { 'data-parecidos': true }, t('parecidosA', { q: f.q }))] : r.corregida ? [h('p.aviso-lista', t('mostrandoDe', { q: r.corregida }))] : []));

    // Filtros puestos, a la vista y con una X para quitarlos
    const chip = (texto, quitar) => h('button.opcion.chip', { type: 'button', 'aria-label': t('quitarFiltro', { f: texto }), onclick: quitar }, texto, icono('cerrar', 16));
    const activos = [!fija && f.cat && chip(categoria(f.cat).nombre, () => cambiar('cat', '')), f.precio !== '' && c.precio[+f.precio] && chip(nombreTramo(c.precio[+f.precio].tramo), () => cambiar('precio', '')), f.oferta && chip(t(f.oferta === '20' ? 'veintePct' : 'enOferta'), () => cambiar('oferta', '')), f.rapido && chip(t('rapido'), () => cambiar('rapido', '')),
      ...Object.keys(VARIOS).flatMap(k => f[k].split(',').filter(Boolean).map(v => chip(c[k]?.find(x => x.v === v)?.nombre || v, () => alternar(k, v))))].filter(Boolean);
    puestos.replaceChildren(...activos); puestos.hidden = !activos.length;
    rotulo.textContent = t('filtros') + (activos.length ? ` (${activos.length})` : '');
    const foco = document.activeElement?.closest?.('.grupo')?.dataset.grupo, cual = foco && [...document.activeElement.parentElement.children].indexOf(document.activeElement);
    grupos.replaceChildren(...[
      !fija && c.cat.length > 1 && grupo(t('fCategoria'), 'cat', c.cat.map(x => boton(x.nombre, f.cat === x.v, () => cambiar('cat', f.cat === x.v ? '' : x.v), x.n))),
      ...Object.entries(VARIOS).map(([k, nombre]) => c[k] && grupo(t(nombre), k, c[k].map(x => boton(x.nombre, f[k].split(',').includes(x.v), () => alternar(k, x.v), x.n)))),
      grupo(t('fPrecio'), 'precio', c.precio.map(x => boton(nombreTramo(x.tramo), f.precio === x.v, () => cambiar('precio', f.precio === x.v ? '' : x.v), x.n))),
      grupo(t('fDescuento'), 'oferta', [boton(t('enOferta'), f.oferta === '1', () => cambiar('oferta', f.oferta === '1' ? '' : '1'), c.oferta), boton(t('veintePct'), f.oferta === '20', () => cambiar('oferta', f.oferta === '20' ? '' : '20'))]),
      grupo(t('fEnvio'), 'rapido', [boton(t('rapido'), !!f.rapido, () => cambiar('rapido', f.rapido ? '' : '1'), c.rapido)]),
      activos.length > 0 && btn(t('quitarFiltros'), limpiar, 'plano')].filter(Boolean));
    if (foco) grupos.querySelector(`[data-grupo=${foco}] .opciones`)?.children[cual]?.focus(); // con teclado, el foco se queda donde estaba

    // Sin resultados: se explica por qué y se ofrece algo parecido
    salida.replaceChildren(...(r.total ? rejilla(r, valores) : [
      h('div.vacio.corto', h('h2', r.alternativas.porque === 'filtros' ? t('sinConFiltros') : f.oferta && !f.q ? t('sinOfertas') : t('sinResultados')), activos.length ? btn(t('quitarFiltros'), limpiar, 'principal') : h('p', t('sinResultadosAyuda'))),
      r.alternativas.productos.length > 0 && h('section.seccion', { 'data-parecidos': true }, h('h2', t('pruebaCon')), h('div.rejilla', r.alternativas.productos.map(p => ficha(p))))].filter(Boolean)));
  }
  await poner();
  const ruta = f.q || !fija ? migas([titulo.textContent]) : sububi ? migas([aqui.nombre, '/c/' + cat], [sububi.nombre]) : migas([aqui.nombre]);
  return [ruta, h('div.titulo-lista', titulo, cuenta),
    fija && aqui.subs.length > 1 && subsDe(aqui, sub),
    aviso, h('div.herramientas-lista', abrir, orden), puestos, panel, salida, pieLegal()];
}
const subsDe = (c, sub) => { const x = (ruta, nombre, si) => { const e = a('a.opcion', ruta, nombre); if (si) e.setAttribute('aria-current', 'page'); return e; }; return h('nav.subs.en-fila', { 'aria-label': c.nombre }, x('/c/' + c.id, t('todas'), !sub), c.subs.map(s => x(`/c/${c.id}/${s.id}`, s.nombre, s.id === sub))); };
