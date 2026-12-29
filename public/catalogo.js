// Categorías y listas de productos con filtros. Los filtros y los conteos los calcula el servidor.
import { h, icono, imagen, recorte } from '/comun.js';
import { portada, fotoTema, TEMAS, formas, sello } from '/formas.js';
import { E, t, a, anotar, plata, categoria, migas, traer, rejilla, cuantosVer, ficha, vacio, btn, irBoton, pieLegal, error, abrirCapa, coleccion, i } from '/base.js';

// Todas las categorías y subcategorías en una sola pantalla: cualquiera queda a 2 toques del inicio
export function categorias() {
  return [portada({ tema: 'mercado', titulo: h('h1', t('categorias')), frase: t('fraseCategorias'), arriba: migas([t('categorias')]) }),
    h('div.todas-categorias', E.tienda.categorias.map((c, k) => h('section.cat-tarjeta', { 'data-tema': c.id }, formas(c.id),
      a('a.cat-cabeza', '/c/' + c.id, h('h2', c.nombre), recorte(fotoTema(c.id), { sizes: '(min-width:900px) 16vw, 40vw', loading: k < 2 ? 'eager' : 'lazy' })),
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

  const tema = aqui ? cat : f.oferta ? 'ofertas' : f.orden === 'nuevos' ? 'novedades' : 'mercado';
  const titulo = h('h1'), cuenta = h('p.cuantos', { role: 'status' }), aviso = h('div'), salida = h('div.columna'), grupos = h('div.grupos-filtro'), rotulo = h('span'), puestos = h('div.opciones.puestos'), enPanel = h('div.opciones.puestos'), verlos = h('span');
  // En laptop los filtros se abren al lado; en el celular, en una hoja que sube desde abajo. El contenido es el mismo.
  const panel = h('div.panel-filtros', { id: 'filtros' }, grupos), lado = h('aside.lado-filtros', { hidden: true, 'aria-label': t('filtros') }), ancha = matchMedia('(min-width:1024px)');
  const mostrar = si => { lado.hidden = !si; abrir.setAttribute('aria-expanded', String(si)); anotar({ filtros: si }); if (si) lado.append(panel); };
  const abrir = h('button.btn.abre-filtros', { type: 'button', 'aria-expanded': 'false', onclick: () => {
    if (ancha.matches) return mostrar(lado.hidden);
    const cerrar = () => capa.cerrar(), caja = h('dialog.hoja.hoja-filtros', { 'aria-label': t('filtros') }, h('div.hoja-cabeza', h('h2', t('filtros')), h('button.btn.cuadro', { type: 'button', 'aria-label': t('cerrar'), onclick: cerrar }, icono('cerrar'))),
      h('div.hoja-cuerpo', enPanel, panel), h('div.hoja-pie', h('button.btn.principal.ancho.ver-resultados', { type: 'button', onclick: cerrar }, verlos)));
    const capa = abrirCapa(caja, () => { abrir.setAttribute('aria-expanded', 'false'); abrir.focus({ preventScroll: true }); }); abrir.setAttribute('aria-expanded', 'true');
  } }, icono('filtro', 20), rotulo);
  const orden = h('select', { 'aria-label': t('ordenar'), onchange: e => cambiar('orden', e.target.value) }, Object.entries(ORDENES).map(([k, v]) => h('option', { value: k, selected: f.orden === k }, t(v))));
  const limpiar = () => { for (const k in f) if (!['q', 'orden'].includes(k) && !(fija && (k === 'cat' || k === 'sub'))) f[k] = ''; return poner(); };
  const cambiar = (k, v) => { f[k] = v; if (k === 'cat') for (const x of ['talla', 'color', 'material', 'para']) f[x] = ''; return poner().catch(error); };
  const alternar = (k, v) => { const l = f[k].split(',').filter(Boolean); return cambiar(k, (l.includes(v) ? l.filter(x => x !== v) : [...l, v]).join(',')); };
  const boton = (texto, puesto, accion, n) => h('button.opcion', { type: 'button', 'aria-pressed': String(puesto), disabled: n === 0 && !puesto, onclick: accion }, texto, n != null && h('small', ` (${n})`));
  const grupo = (nombre, clave, hijos) => h('div.grupo', { 'data-grupo': clave }, h('h3', nombre), h('div.opciones', { role: 'group', 'aria-label': nombre }, hijos));
  const nombreTramo = ([x, y]) => !x ? t('pMenos', { a: plata(y) }) : y === null ? t('pMas', { a: plata(x) }) : t('pEntre', { a: plata(x), b: plata(y) });

  // Entre bloque y bloque de productos: ofertas, precios bajos y entregas rápidas de lo que se está mirando
  const sigue = () => {
    const cs = E.tienda.categorias, x = f.q && categoria(primera) || cs[(cs.findIndex(y => y.id === (cat || f.cat)) + 1) % cs.length]; // quien busca sigue por la categoría de lo que encontró
    return a('a.sigue', '/c/' + x.id, { 'data-tema': x.id }, formas(x.id), h('strong', t('sigueEn', { c: x.nombre })), recorte(fotoTema(x.id), { loading: 'lazy', sizes: '(min-width:900px) 18vw, 40vw' }), sello(24));
  };
  async function colecciones(c, valores) {
    if (f.q || sub || Object.keys(valores).some(k => k !== 'cat')) return [];
    const base = fija ? { cat } : {}, donde = fija ? '/c/' + cat : '/buscar', con = q => donde + '?' + new URLSearchParams(q);
    const una = async (q, titulo, tema) => { const r = await traer('catalogo', { ...base, ...q, cuantos: 8 }), x = r.productos.filter(p => p.recorte); return r.total >= 3 ? coleccion({ tema, titulo, n: r.total, ruta: con(q), productos: x }) : null; };
    return (await Promise.all([una({ oferta: 1 }, t('enOfertaEn'), 'ofertas'), una({ precio: 0 }, t('baratoEn', { a: plata(c.precio[0].tramo[1]) }), 'mercado'), una({ rapido: 1 }, t('rapidoEn'), 'novedades')])).filter(Boolean);
  }

  let turno = 0, primera = '';
  async function poner() {
    const mio = ++turno, valores = Object.fromEntries(Object.entries(f).filter(([k, v]) => v && !(k === 'orden' && v === 'reco')));
    const q = new URLSearchParams(Object.entries(valores).filter(([k]) => !(fija && (k === 'cat' || k === 'sub'))));
    history.replaceState(history.state, '', location.pathname + (q.size ? '?' + q : ''));
    salida.setAttribute('aria-busy', 'true');
    let r; try { r = await traer('catalogo', { ...valores, facetas: 1, cuantos: cuantosVer('n') }); } finally { if (mio === turno) salida.removeAttribute('aria-busy'); }
    if (mio !== turno) return;
    primera = r.productos[0]?.cat;
    titulo.textContent = f.q ? t('resultadosDe', { q: f.q }) : fija ? (sububi || aqui).nombre : f.cat ? categoria(f.cat).nombre : f.oferta ? t('ofertas') : f.orden === 'nuevos' ? t('novedades') : t('todos');
    cuenta.textContent = r.total === 1 ? t('unProducto') : t('nProductos', { n: r.total.toLocaleString('es-DO') });
    verlos.textContent = r.total === 1 ? t('verUno') : t('verN', { n: r.total });
    const c = r.facetas, sinExacto = r.total > 0 && r.parecidos;
    aviso.replaceChildren(...(sinExacto ? [h('p.aviso-lista', { 'data-parecidos': true }, t('parecidosA', { q: f.q }))] : r.corregida ? [h('p.aviso-lista', t('mostrandoDe', { q: r.corregida }))] : []));

    // Filtros puestos, a la vista y con una X para quitarlos
    const chip = (texto, quitar) => h('button.opcion.chip', { type: 'button', 'aria-label': t('quitarFiltro', { f: texto }), onclick: quitar }, texto, icono('cerrar', 16));
    const activos = [!fija && f.cat && chip(categoria(f.cat).nombre, () => cambiar('cat', '')), f.precio !== '' && c.precio[+f.precio] && chip(nombreTramo(c.precio[+f.precio].tramo), () => cambiar('precio', '')), f.oferta && chip(t(f.oferta === '20' ? 'veintePct' : 'enOferta'), () => cambiar('oferta', '')), f.rapido && chip(t('rapido'), () => cambiar('rapido', '')),
      ...Object.keys(VARIOS).flatMap(k => f[k].split(',').filter(Boolean).map(v => chip(c[k]?.find(x => x.v === v)?.nombre || v, () => alternar(k, v))))].filter(Boolean);
    puestos.replaceChildren(...activos); puestos.hidden = enPanel.hidden = !activos.length;
    enPanel.replaceChildren(...activos.map(x => { const y = x.cloneNode(true); y.addEventListener('click', () => x.click()); return y; }));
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

    const entre = await colecciones(c, valores).catch(() => []); if (mio !== turno) return;
    // Sin resultados: se explica por qué y se ofrece algo parecido
    salida.replaceChildren(...(r.total ? [...rejilla(r, valores, 'n', 0, { colecciones: entre, sigue }), sub && r.total < 9 && await otros()].filter(Boolean) : [
      h('div.vacio.corto', h('h2', r.alternativas.porque === 'filtros' ? t('sinConFiltros') : f.oferta && !f.q ? t('sinOfertas') : t('sinResultados')), activos.length ? btn(t('quitarFiltros'), limpiar, 'principal') : h('p', t('sinResultadosAyuda'))),
      r.alternativas.productos.length > 0 && h('section.seccion', { 'data-parecidos': true }, h('h2', t('pruebaCon')), h('div.rejilla', r.alternativas.productos.map(p => ficha(p))))].filter(Boolean)));
  }
  // Una subcategoría con poco se completa con el resto de su categoría
  const otros = async () => { const r = await traer('catalogo', { cat, cuantos: 20 }), l = r.productos.filter(p => p.sub !== sub).slice(0, 10); return l.length > 0 && h('section.seccion', h('div.titulo-lista', h('h2', t('masEn', { c: aqui.nombre })), a('a.ver-todo', '/c/' + cat, t('verTodo'), icono('flecha', 20))), h('div.rejilla.pareja', l.map(p => ficha(p)))); };
  await poner(); if (history.state?.filtros && ancha.matches) mostrar(true);
  const ruta = f.q || !fija ? migas([titulo.textContent]) : sububi ? migas([aqui.nombre, '/c/' + cat], [sububi.nombre]) : migas([aqui.nombre]);
  const frase = fija ? TEMAS[cat]?.[i() ? 2 : 1] : f.q ? '' : t(f.oferta ? 'fraseOfertas' : f.orden === 'nuevos' ? 'fraseNuevos' : 'fraseTodo');
  const propia = sububi && E.tienda.categorias.find(x => x.id === cat).subs.find(s => s.id === sub).foto;
  return [portada({ tema, titulo, frase, arriba: ruta, foto: fija ? propia && propia !== fotoTema(cat) && sububi.recorte ? propia : fotoTema(cat) : f.q ? null : { ofertas: '/fotos/tecnologia-1', novedades: '/fotos/calzado-16', mercado: '/fotos/deportes-10' }[tema], menor: fija && !sub ? '/fotos/' + TEMAS[cat][3] : null }),
    fija && aqui.subs.length > 1 && subsDe(aqui, sub), aviso,
    h('div.barra-lista', h('div.herramientas-lista', abrir, orden, cuenta), puestos),
    h('div.con-filtros', lado, salida), pieLegal()];
}
// Subcategorías con foto. La elegida se pinta del color de la categoría.
function subsDe(c, sub) {
  const x = (ruta, nombre, si, dibujo) => { const e = a('a.sub', ruta, { 'aria-current': si ? 'page' : null }, h('span.sub-foto', dibujo), h('span', nombre)); return e; };
  return h('nav.subs-foto', { 'aria-label': c.nombre, 'data-tema': c.id }, x('/c/' + c.id, t('todoCat'), !sub, icono('flecha', 32)), c.subs.map(s => x(`/c/${c.id}/${s.id}`, s.nombre, s.id === sub, imagen(s.foto, { width: 96, height: 96, sizes: '(min-width:900px) 9rem, 6rem', solo: [400] }))));
}
