// El inicio: portada con productos que flotan, ofertas, puestos de cada categoría, colección, pizarra de precios, novedades y "Para ti".
import { h, icono, imagen, recorte } from '/comun.js';
import { formas, fotoTema } from '/formas.js';
import { E, t, a, btn, plata, leer, tira, traer, rejilla, cuantosVer, pieLegal, categoria, ficha, elecciones, agregar, vistaRapida } from '/base.js';

/* Foto de sala de la colección. La de 3840 px solo se ofrece a pantallas de 1400 px o más: un celular no la puede bajar nunca. */
function fotoAnuncio(nombre) {
  const lista = (corte, medidas, tipo) => medidas.map(m => `/fotos/anuncio-${nombre}-${corte}-${m}.${tipo} ${m}w`).join(', '), sizes = '(min-width:900px) 56vw, 94vw';
  const img = h('img', { alt: '', width: 1200, height: 800, decoding: 'async', loading: 'lazy' });
  const caja = h('picture', [['(min-width:1400px)', 'ancho', [1200, 2000, 3840]], ['(min-width:600px)', 'ancho', [800, 1200, 2000]], [null, 'alto', [400, 800, 1200]]].flatMap(([media, corte, medidas]) => ['avif', 'webp'].map(tipo => h('source', { media, type: 'image/' + tipo, sizes, srcset: lista(corte, medidas, tipo) }))), img);
  img.src = `/fotos/anuncio-${nombre}-alto-400.webp`; // al final: Safari la pediría antes de ver las medidas
  return caja;
}
/* ───── Portada: productos recortados que flotan sobre mango. Cada uno lleva a su categoría ───── */
const FLOTAN = ['hogar-6', 'juguetes-10', 'tecnologia-1', 'deportes-16', 'calzado-16', 'cocina-2', 'juguetes-12'];
const frente = () => h('section.frente', { 'data-tema': 'mercado' }, formas('mercado'),
  h('div.frente-texto', h('h1', t('lema')), h('p', t('precioFinal')), h('div.botones', a('a.btn.principal', '/buscar?oferta=1', t('verOfertas')), a('a.btn', '/categorias', t('categorias')))),
  h('div.flotan', FLOTAN.map((x, k) => { const c = categoria(x.split('-')[0]); return c && a('a.flotante.n' + (k + 1), '/c/' + c.id, { 'aria-label': c.nombre }, h('span', recorte('/fotos/' + x, { sizes: `(min-width:900px) 20vw, ${k ? 30 : 50}vw`, ...(k === 6 ? { loading: 'lazy' } : {}) }))); })));

/* ───── Categorías: un mosaico de puestos, cada uno con su color ───── */
const mosaico = () => h('section.seccion', h('h2', t('lasCategorias')), h('nav.mosaico', { 'aria-label': t('categorias') }, E.tienda.categorias.map(c => a('a.puesto', '/c/' + c.id, { 'data-tema': c.id }, formas(c.id),
  h('strong', c.nombre), recorte(fotoTema(c.id), { loading: 'lazy', sizes: '(min-width:900px) 18vw, 44vw' })))));

/* ───── Colección destacada: una foto de sala y tres piezas que se asoman ───── */
const destacada = () => categoria('hogar') && h('section.editorial', { 'data-tema': 'hogar' }, h('div.editorial-foto', fotoAnuncio('hogar')),
  h('div.editorial-texto', formas('hogar'), h('h2', t('coleccionT')), h('p', t('coleccionF')), a('a.btn.negro.con-flecha', '/c/hogar', t('verHogar'), icono('flecha', 20)),
    h('div.editorial-fotos', ['hogar-2', 'hogar-6', 'hogar-5'].map(x => recorte('/fotos/' + x, { loading: 'lazy', sizes: '(min-width:900px) 13vw, 30vw' })))));

/* ───── Menos de US$10: la pizarra de precios del puesto ───── */
function renglon(p) {
  const f = h('span.foto', imagen(p.foto, { vista: p.vista, sizes: '96px', solo: [400], loading: 'lazy' }));
  return h('article.renglon', { 'data-id': p.id }, f, h('div', a('a.ficha-ir', '/p/' + p.id, h('span.nombre', p.nombre)), elecciones(p)), h('strong.precio-ficha', plata(p.desde)),
    btn(icono('mas'), () => p.v ? agregar(p.v, p, f.querySelector('img')) : vistaRapida(p), 'cuadro.sumar-renglon', { 'aria-label': `${t(p.v ? 'agregarCorto' : 'elegir')}: ${p.nombre}` }));
}
const cabeza = (titulo, ruta, sub) => h('div.titulo-lista', h('div', h('h2', titulo), sub && h('p', sub)), a('a.ver-todo', ruta, t('verTodo'), icono('flecha', 20)));

export function inicio() {
  const { ofertas, baratos, nuevos, mayorRebaja } = E.tienda.portada;
  // "Para ti" llega aparte: primero las categorías que se han mirado
  const paraTi = h('div.columna', h('div.rejilla', [1, 2, 3, 4].map(() => h('div.esq.cuadrado')))), filtros = { orden: 'mezcla', gustos: leer('gustos', []).join(',') };
  traer('catalogo', { ...filtros, cuantos: cuantosVer('n') }).then(r => { paraTi.replaceChildren(...rejilla(r, filtros, 'n', 9)); }, () => paraTi.replaceChildren());
  return [
    frente(),
    ofertas.length > 0 && h('section.banda', { 'data-tema': 'ofertas' }, formas('ofertas'), cabeza(t('ofertasHoy'), '/buscar?oferta=1', mayorRebaja ? t('anOfertasT', { n: mayorRebaja }) : ''), tira(ofertas)),
    mosaico(), destacada(),
    baratos.length > 0 && h('section.pizarra', cabeza(t('menosDiez'), '/buscar?precio=0'), h('div.renglones', baratos.slice(0, 9).map(renglon))),
    nuevos.length > 0 && h('section.seccion', cabeza(t('novedades'), '/buscar?orden=nuevos'), h('div.tira.a-color', nuevos.slice(0, 8).map(p => ficha(p, 9, true)))),
    h('section.seccion', h('h2', t('paraTi')), paraTi),
    pieLegal(),
  ];
}
