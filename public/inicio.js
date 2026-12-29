// La portada: anuncios, categorías, ofertas, precios bajos, novedades y "Para ti".
import { h, icono } from '/comun.js';
import { E, t, a, leer, tira, traer, rejilla, cuantosVer, pieLegal } from '/base.js';

/* ───── Anuncios propios ───── */
function carrusel() {
  const { ofertas, nuevos, mayorRebaja } = E.tienda.portada;
  const anuncios = [
    ['.oscuro', 'anOfertas', mayorRebaja ? t('anOfertasT', { n: mayorRebaja }) : t('anOfertasN'), '/buscar?oferta=1', (ofertas[0] || nuevos[0])?.foto],
    ['.verde', 'anNovedades', t('anNovedadesT'), '/buscar?orden=nuevos', nuevos[0]?.foto],
    ['.claro', 'anHogar', t('anHogarT'), '/c/hogar', '/fotos/hogar-2'],
    ['.gris-anuncio', 'anTec', t('anTecT'), '/c/tecnologia', '/fotos/tecnologia-1'],
  ].filter(x => x[4]);
  const carril = h('div.carril', anuncios.map(([clase, titulo, texto, ruta, imagen], k) => a('a.anuncio' + clase, ruta,
    h('span.anuncio-texto', h('strong', t(titulo)), h('span.anuncio-sub', texto), h('span.anuncio-boton', t('verYa'))),
    h('span.anuncio-foto', h('img', { src: imagen + '-c.webp', alt: '', width: 400, height: 400, ...(k ? { loading: 'lazy' } : { fetchpriority: 'high' }) })))));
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
  h('div.titulo-lista', h('h2', titulo), a('a.ver-todo', ruta, t('verTodo'), icono('derecha', 20))), tira(lista, arriba ? 0 : 9));

export function inicio() {
  const { ofertas, baratos, nuevos } = E.tienda.portada;
  // "Para ti" llega aparte: primero las categorías que se han mirado
  const paraTi = h('div.columna', h('div.rejilla', [1, 2, 3, 4].map(() => h('div.esq.cuadrado')))), filtros = { orden: 'mezcla', gustos: leer('gustos', []).join(',') };
  traer('catalogo', { ...filtros, cuantos: cuantosVer('n') }).then(r => { paraTi.replaceChildren(...rejilla(r, filtros, 'n', 9)); }, () => paraTi.replaceChildren());
  return [
    h('div.lema', h('h1', t('lema')), h('p.gris', t('precioFinal'))),
    carrusel(),
    h('nav.categorias', { 'aria-label': t('categorias') }, E.tienda.categorias.map((c, k) => a('a.categoria', '/c/' + c.id,
      h('span.marco-foto', h('img', { src: `/fotos/cat-${c.id}.webp`, alt: '', width: 80, height: 80, loading: k < 5 ? 'eager' : 'lazy' })), h('span', c.nombre)))),
    seccion(t('ofertasHoy'), ofertas, '/buscar?oferta=1', true),
    seccion(t('menosDiez'), baratos, '/buscar?precio=0'),
    seccion(t('novedades'), nuevos, '/buscar?orden=nuevos'),
    h('section.seccion', h('h2', t('paraTi')), paraTi),
    pieLegal(),
  ];
}
