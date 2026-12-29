// La portada: anuncios, categorías, ofertas, precios bajos, novedades y "Para ti".
import { h, icono, imagen, urgente } from '/comun.js';
import { E, t, a, leer, tira, traer, rejilla, cuantosVer, pieLegal } from '/base.js';

/* ───── Anuncios propios ───── */
// Foto de un anuncio: recorte alto para el celular (hasta 1200 px) y ancho para lo demás. La de 3840 px solo se ofrece a
// pantallas de 1400 px o más: un celular no la puede bajar nunca.
function fotoAnuncio(nombre, primera) {
  const lista = (corte, medidas, tipo) => medidas.map(m => `/fotos/anuncio-${nombre}-${corte}-${m}.${tipo} ${m}w`).join(', ');
  const fuentes = [['(min-width:1400px)', 'ancho', [1200, 2000, 3840], '74vw'], ['(min-width:600px)', 'ancho', [800, 1200, 2000], 'max(70vw, 640px)'], [null, 'alto', [400, 800, 1200], '52vw']];
  const img = h('img', { alt: '', width: 1200, height: 1200, ...(primera ? { fetchpriority: 'high' } : { decoding: 'async' }) });
  const caja = h('picture', fuentes.flatMap(([media, corte, medidas, sizes]) => ['avif', 'webp'].map(tipo => h('source', { media, type: 'image/' + tipo, sizes, srcset: lista(corte, medidas, tipo) }))), img);
  if (primera) urgente(img);
  img.src = `/fotos/anuncio-${nombre}-alto-400.webp`; // al final: Safari la pediría antes de ver las medidas
  return caja;
}
function carrusel() {
  const { ofertas, nuevos, mayorRebaja } = E.tienda.portada;
  const anuncios = [
    ofertas.length && ['.oscuro', 'anOfertas', mayorRebaja ? t('anOfertasT', { n: mayorRebaja }) : t('anOfertasN'), '/buscar?oferta=1', 'ofertas'],
    nuevos.length && ['.verde', 'anNovedades', t('anNovedadesT'), '/buscar?orden=nuevos', 'novedades'],
    ['.claro', 'anHogar', t('anHogarT'), '/c/hogar', 'hogar'],
    ['.gris-anuncio', 'anTec', t('anTecT'), '/c/tecnologia', 'tecnologia'],
  ].filter(Boolean);
  const carril = h('div.carril', anuncios.map(([clase, titulo, texto, ruta, nombre], k) => a('a.anuncio' + clase, ruta,
    h('span.anuncio-texto', h('strong', t(titulo)), h('span.anuncio-sub', texto), h('span.anuncio-boton', t('verYa'))),
    h('span.anuncio-foto', !k && fotoAnuncio(nombre, true)))));
  // Los otros anuncios bajan su foto cuando la pantalla ya cargó, o en cuanto alguien toca el carrusel
  let pedidas = false;
  const pedir = () => { if (pedidas) return; pedidas = true; carril.querySelectorAll('.anuncio-foto').forEach((x, k) => { if (k) x.append(fotoAnuncio(anuncios[k][4])); }); };
  setTimeout(pedir, 3000); carril.addEventListener('scroll', pedir, { passive: true, once: true });
  const paso = () => carril.firstElementChild.offsetWidth;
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
      h('span.marco-foto', imagen(`/fotos/cat-${c.id}`, { circulo: true, sizes: '(min-width:600px) 12vw, 80px', width: 80, height: 80, loading: k < 5 ? 'eager' : 'lazy' })), h('span', c.nombre)))),
    seccion(t('ofertasHoy'), ofertas, '/buscar?oferta=1', true),
    seccion(t('menosDiez'), baratos, '/buscar?precio=0'),
    seccion(t('novedades'), nuevos, '/buscar?orden=nuevos'),
    h('section.seccion', h('h2', t('paraTi')), paraTi),
    pieLegal(),
  ];
}
