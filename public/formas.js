// EL MERCADO: cada categoría tiene su color, sus formas, su foto recortada y su frase. Los colores están en mercado.css
// con el mismo nombre ([data-tema=…]).
import { h, svg, icono, recorte, imagen } from '/comun.js';

// [foto recortada, frase en español, frase en inglés, foto pequeña que la acompaña en pantallas anchas]
export const TEMAS = {
  ropa: ['ropa-3', 'Ligera para el calor, lista para salir.', 'Light for the heat, ready to go out.', 'ropa-5'],
  calzado: ['calzado-11', 'Pasos cómodos y bolsos con carácter.', 'Comfy steps and bags with character.', 'calzado-20'],
  hogar: ['hogar-6', 'Rincones que dan ganas de quedarse.', 'Corners that make you want to stay.', 'hogar-5'],
  cocina: ['cocina-2', 'Lo que hace falta para que huela rico.', 'Everything it takes to smell delicious.', 'cocina-17'],
  tecnologia: ['tecnologia-1', 'Sonido, carga y apoyo para tu día.', 'Sound, power and support for your day.', 'tecnologia-2'],
  mascotas: ['mascotas-1', 'Mimos para los que mandan en casa.', 'Treats for the real bosses at home.', 'mascotas-3'],
  deportes: ['deportes-16', 'Muévete a tu ritmo, en casa o afuera.', 'Move at your own pace, in or out.', 'deportes-4'],
  juguetes: ['juguetes-10', 'Para jugar con las manos y la imaginación.', 'For busy hands and big imaginations.', 'juguetes-12'],
  belleza: ['belleza-14', 'Cada cosa en su sitio y tú a tu gusto.', 'Everything in place, just how you like it.', 'belleza-2'],
  herramientas: ['herramientas-8', 'Para arreglarlo tú y presumirlo.', 'Fix it yourself and brag about it.', 'herramientas-19'],
};
export const fotoTema = c => TEMAS[c] && '/fotos/' + TEMAS[c][0];

// Dibujos grandes y planos, como papel recortado. a = tono del mismo color, b = color de contraste, l = línea gruesa
const p = (d, c) => svg('path', { d, class: c }), o = (cx, cy, r, c) => svg('circle', { cx, cy, r, class: c }), e = (cx, cy, rx, ry, g, c) => svg('ellipse', { cx, cy, rx, ry, class: c, transform: `rotate(${g} ${cx} ${cy})` });
const r = (x, y, w, al, rx, g, c) => svg('rect', { x, y, width: w, height: al, rx, class: c, transform: `rotate(${g} ${x + w / 2} ${y + al / 2})` });
const DIBUJOS = {
  // telas al viento
  ropa: () => [p('M-40 120C70 20 170 210 300 110S520 30 660 130', 'l'), p('M-40 250C70 150 170 340 300 240S520 160 660 260', 'l'), p('M-40 380C70 280 170 470 300 370S520 290 660 390', 'l b')],
  // pisadas
  calzado: () => [[90, 300, -24], [230, 150, -24], [370, 290, 18], [500, 120, 18]].map(([x, y, g], k) => svg('g', { transform: `translate(${x} ${y}) rotate(${g})` }, svg('ellipse', { cx: 0, cy: -38, rx: 34, ry: 52, class: k === 1 ? 'b' : 'a' }), svg('ellipse', { cx: 2, cy: 48, rx: 23, ry: 25, class: k === 1 ? 'b' : 'a' }))),
  // arcos de una casa
  hogar: () => [p('M20 420V210a110 110 0 0 1 220 0v210z', 'a'), p('M75 420V215a55 55 0 0 1 110 0v205z', 'b'), p('M280 420V130a150 150 0 0 1 300 0v290z', 'a')],
  // platos y medios platos
  cocina: () => [o(110, 90, 105, 'a'), o(110, 90, 58, 'c'), p('M250 420a165 165 0 0 1 330 0z', 'a'), p('M320 420a95 95 0 0 1 190 0z', 'b'), o(420, 60, 46, 'a')],
  // ondas de sonido
  tecnologia: () => [80, 170, 260, 350].map((x, k) => svg('circle', { cx: 440, cy: 250, r: x, class: k === 0 ? 'b' : 'l' })),
  // huellas y pelota
  mascotas: () => [[130, 230, 1.25, 'a'], [470, 110, .9, 'a']].map(([x, y, k, c]) => svg('g', { transform: `translate(${x} ${y}) scale(${k}) rotate(-16)` }, e(0, 34, 58, 46, 0, c), e(-62, -22, 20, 28, -22, c), e(-22, -56, 21, 31, -8, c), e(24, -56, 21, 31, 8, c), e(64, -22, 20, 28, 22, c))).concat(o(330, 350, 74, 'b')),
  // líneas de cancha
  deportes: () => [svg('circle', { cx: 300, cy: 200, r: 110, class: 'l' }), p('M300-20V420', 'l'), p('M-20 60h130v280H-20', 'l'), p('M620 60H490v280h130', 'l b')],
  // bloques
  juguetes: () => [p('M40 380 150 180l110 200z', 'a'), r(330, 40, 150, 150, 10, 14, 'a'), o(120, 80, 60, 'b'), p('M330 420a120 120 0 0 1 240 0z', 'a')],
  // pétalos
  belleza: () => [[150, 130, 1], [470, 300, 1.25]].flatMap(([x, y, k], n) => [0, 60, 120, 180, 240, 300].map(g => svg('ellipse', { cx: x, cy: y - 70 * k, rx: 32 * k, ry: 62 * k, class: 'a', transform: `rotate(${g} ${x} ${y})` })).concat(o(x, y, 26 * k, n ? 'b' : 'c'))),
  // tuercas
  herramientas: () => [[120, 110, 105, 'a'], [480, 290, 140, 'a'], [520, 60, 52, 'b']].flatMap(([x, y, k, c]) => [p(`M${[0, 1, 2, 3, 4, 5].map(n => `${x + k * Math.cos(n * Math.PI / 3 + .3)} ${y + k * Math.sin(n * Math.PI / 3 + .3)}`).join('L')}z`, c), o(x, y, k * .46, 'c')]),
  // la flecha del logo, en grande
  mercado: () => [p('M40 420 330 130M150 130h180v180', 'l'), p('M330 460 590 200M430 200h160v160', 'l b')],
};
DIBUJOS.ofertas = () => [p('M-20 420 210 190M60 190h150v150', 'l'), p('M250 420 560 110M380 110h180v180', 'l b')];
export const formas = tema => svg('svg', { viewBox: '0 0 600 400', preserveAspectRatio: 'xMidYMid slice', class: 'formas', 'aria-hidden': 'true' }, (DIBUJOS[tema] || DIBUJOS.mercado)());

// Un producto sobre color: recortado si se puede; si no, su foto entera en una hoja blanca
export const sobreColor = (x, extra = {}) => x.recorte ? recorte(x.foto, extra) : h('span.hoja-blanca', imagen(x.foto, { vista: x.vista, ...extra }));

// Portada de color de una categoría o de una lista
// Un título largo se escribe más pequeño para que ninguna palabra se parta
const largo = x => x.length > 14 || x.split(' ').some(y => y.length > 10);
export function portada({ tema, titulo, frase, foto, menor, arriba }) {
  return h('section.portada' + (foto ? '' : '.sin-foto') + (largo(titulo.textContent) ? '.larga' : ''), { 'data-tema': tema }, formas(tema),
    h('div.portada-texto', arriba, titulo, frase && h('p', frase)),
    foto && h('div.portada-fotos', menor && h('span.menor', recorte(menor, { sizes: '(min-width:900px) 16vw, 1px' })), h('span.mayor', recorte(foto, { sizes: '(min-width:900px) 32vw, 58vw', fetchpriority: 'high' }))));
}
// Portada baja para las páginas del cliente. Cada una con su color y su producto.
const PAGINAS = { cuenta: ['mercado', 'ropa-9'], pedidos: ['novedades', 'calzado-16'], favoritos: ['ofertas', 'juguetes-10'], direcciones: ['cocina', 'hogar-6'], devoluciones: ['juguetes', 'calzado-16'], avisos: ['tecnologia', 'tecnologia-1'], ayuda: ['mascotas', 'juguetes-12'], contacto: ['belleza', 'tecnologia-1'] };
export function encabezado(pagina, titulo, arriba, frase) {
  const [tema, foto] = PAGINAS[pagina], e = portada({ tema, titulo, frase, arriba, foto: '/fotos/' + foto });
  e.classList.add('corta'); return e;
}
// Cartel de mercado con el precio, torcido como los de cartón
export const cartel = (...x) => h('span.cartel', ...x);
export const sello = (tam = 20) => h('span.sello-flecha', icono('flecha', tam));

// Carrito vacío: una canasta de mercado con tenis que salió a buscar qué cargar. Dibujo propio.
export function canasta() {
  const l = (d, c) => p(d, c);
  return svg('svg', { viewBox: '0 0 340 270', class: 'canasta', 'aria-hidden': 'true' },
    e(178, 252, 104, 9, 0, 'sombra'), l('M34 118h34M20 146h40M40 174h26', 'viento'),
    svg('g', { class: 'cuerpo' },
      l('M128 96C96 66 92 34 104 10c26 14 40 44 38 86z', 'hoja'), l('M150 96c-6-44 8-72 34-88 14 30 8 64-12 88z', 'hoja clara'), l('M196 96c4-30 24-52 54-58-2 32-18 52-40 60z', 'hoja'),
      l('M106 14c14 26 24 52 28 82M182 12c-14 28-20 54-22 84M246 42c-22 16-34 34-42 54', 'nervio'),
      r(76, 92, 196, 100, 14, 0, 'madera'), l('M76 126h196M76 160h196', 'tabla'), r(60, 80, 228, 26, 13, 0, 'borde'),
      o(140, 136, 15, 'ojo'), o(196, 136, 15, 'ojo'), o(145, 138, 7, 'negro'), o(201, 138, 7, 'negro'), l('M154 166q16 14 30 0', 'boca'),
      l('M232 176 254 154M238 154h16v16', 'marca')),
    svg('g', { class: 'pierna uno' }, l('M136 190v34', 'pata'), l('M118 246v-16q0-10 10-10h14q4 12 22 14 8 2 8 12z', 'tenis'), r(114, 242, 62, 10, 5, 0, 'suela')),
    svg('g', { class: 'pierna dos' }, l('M212 190v34', 'pata'), l('M194 246v-16q0-10 10-10h14q4 12 22 14 8 2 8 12z', 'tenis'), r(190, 242, 62, 10, 5, 0, 'suela')));
}
