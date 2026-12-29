// Arranque: marco (barra y menú), textos legales y qué pantalla toca.
import { h, api, nota, icono } from '/comun.js';
import { E, t, i, a, irBoton, cargarTienda, leer, cuantos, ponerCarrito, vacio, migas, btn, textoError, ahora, resta, pieLegal, sinLeer, anotar, ponerCorazones } from '/base.js';
import { inicio } from '/inicio.js';
import { buscador } from '/buscador.js';

// Lo que no hace falta para mostrar la primera pantalla se pide al entrar en ella
const deProducto = () => import('/producto.js'), deLista = () => import('/catalogo.js'), 
  // Se piden juntas las piezas que cada pantalla usa, no una detrás de otra
  con = (yo, ...otras) => { for (const x of otras) import(x).catch(() => {}); return import(yo); },
  deCompra = () => con('/compra.js', '/direccion.js'), deCuenta = () => con('/cuenta.js', '/direccion.js'), dePedidos = () => con('/pedidos.js', '/compra.js', '/cuenta.js', '/direccion.js');

const app = document.getElementById('app');
let instalar = null;

/* ───── Marco: barra de arriba, menú y contenido ───── */
let principal;
// El mismo menú y el mismo orden en todas las pantallas
const MENU = [['/', 'inicio', 'inicio'], ['/categorias', 'categorias', 'todo'], ['/carrito', 'carrito', 'carrito'], ['/pedidos', 'pedidos', 'pedidos'], ['/cuenta', 'cuenta', 'cuenta']];
const DENTRO = { '/categorias': /^\/(c|p)\/|^\/(buscar|comparar)$/, '/carrito': /^\/pagar$/, '/pedidos': /^\/(pedidos|pasarela|rastreo)\//, '/cuenta': /^\/(entrar|encontrar|favoritos|direcciones|devoluciones|avisos)$/ };
let cajaBusca;
function marco() {
  const r = location.pathname, n = cuantos();
  const menu = ([ruta, k, dibujo]) => {
    const activo = r === ruta || DENTRO[ruta]?.test(r), x = a('a', ruta, icono(dibujo), h('span', t(k)), k === 'carrito' && n > 0 && h('b.globo', String(n)));
    if (activo) x.setAttribute('aria-current', 'page');
    return x;
  };
  // Si están escribiendo en el buscador no se vuelve a crear, para no borrar lo escrito
  const conBusca = !/^\/(pagar|pasarela)/.test(r), nuevos = E.yo ? sinLeer() : 0;
  if (!cajaBusca?.contains(document.activeElement)) cajaBusca = buscador();
  app.replaceChildren(
    h('div.prueba', t('demo')),
    h('header.barra' + (conBusca ? '.con-busca' : ''), a('a.logo-barra', '/', h('img', { src: '/logo.svg', alt: 'GROW Envíos', width: 951, height: 286 })),
      h('nav.arriba-nav', { 'aria-label': t('menu') }, MENU.map(menu)),
      conBusca && cajaBusca,
      h('div.pais', icono('mundo', 20), h('select', { 'aria-label': t('enviarA'), onchange: async e => { const c = e.target; try { await cargarTienda(c.value); } catch (x) { c.value = E.tienda.pais.codigo; return nota(textoError(x), true); } ponerCarrito(E.carrito); pintar(); } }, E.tienda.paises.map(p => h('option', { value: p.codigo, selected: p.codigo === E.tienda.pais.codigo }, p.nombre)))),
      a('a.campana', '/avisos', icono('campana'), h('span.oculto', t('avisos')), nuevos > 0 && h('b.globo', String(nuevos))),
      h('div.toldo', { 'aria-hidden': 'true' })),
    principal || h('main'),
    h('nav.pie', { 'aria-label': t('menu') }, MENU.map(menu)));
  document.body.classList.toggle('con-accion', !!principal?.querySelector('.accion'));
}
E.marco = marco;
// Al cambiar el carrito solo se toca su número: lo demás de la página se queda quieto
let habia = cuantos();
E.marcarCarrito = () => {
  const n = cuantos(), sube = n > habia; habia = n;
  for (const x of document.querySelectorAll('nav a[href="/carrito"]')) { if (x.closest('main')) continue; x.querySelector('.globo')?.remove(); x.classList.remove('salta'); if (n) x.append(h('b.globo', String(n))); if (sube) { void x.offsetWidth; x.classList.add('salta'); } }
};

async function legal(k) {
  const [titulo, partes] = (await import('/legales.js')).LEGAL[k][i()];
  return [migas([titulo]), h('div', h('h1', titulo), k !== 'creditos' && h('p.etiqueta', i() ? 'Draft pending legal review' : 'Borrador pendiente de revisión legal')), h('div.lectura.columna', partes.map(([x, y]) => h('section', h('h2', x), h('p', y.replace('{n}', E.tienda.pais.devolucion))))), pieLegal()];
}
const noExiste = () => [vacio('alerta', t('noExiste'), '', irBoton(t('seguir'), '/', 'principal'))];

/* ───── Qué pantalla toca ───── */
// [ruta, pantalla, necesita cuenta]
const RUTAS = [
  [/^\/$/, () => inicio()], [/^\/categorias$/, () => deLista().then(x => x.categorias())], [/^\/c\/([a-z]+)(?:\/([a-z]+))?$/, m => deLista().then(x => x.lista(m[1], m[2]))], [/^\/buscar$/, () => deLista().then(x => x.lista())],
  [/^\/p\/([a-z0-9-]+)$/, m => deProducto().then(x => x.producto(m[1]))], [/^\/comparar$/, () => deProducto().then(x => x.comparar())],
  [/^\/carrito$/, () => deCompra().then(x => x.verCarrito())], [/^\/pagar$/, () => deCompra().then(x => x.pagarPagina())], [/^\/pasarela\/([\w-]+)$/, m => deCompra().then(x => x.pasarela(m[1])), true],
  [/^\/pedidos$/, () => dePedidos().then(x => x.pedidos()), true], [/^\/pedidos\/(\d+)$/, m => dePedidos().then(x => x.detalle(m[1])), true], [/^\/avisos$/, () => dePedidos().then(x => x.avisos()), true], [/^\/rastreo\/([A-Za-z0-9]+)$/, m => dePedidos().then(x => x.rastreo(m[1])), true],
  [/^\/cuenta$/, () => deCuenta().then(x => x.cuenta(instalar))], [/^\/entrar$/, () => deCuenta().then(x => x.entrar())], [/^\/encontrar$/, () => deCuenta().then(x => x.encontrar())], [/^\/favoritos$/, () => deCuenta().then(x => x.favoritos())],
  [/^\/direcciones$/, () => deCuenta().then(x => x.direcciones()), true], [/^\/devoluciones$/, () => deCuenta().then(x => x.devoluciones()), true], [/^\/ayuda$/, () => deCuenta().then(x => x.ayuda())], [/^\/contacto$/, () => deCuenta().then(x => x.contacto())],
  [/^\/legal\/(envios|terminos|privacidad|devoluciones|creditos)$/, m => legal(m[1])],
];
const esqueleto = r => /^\/(buscar|c\/)/.test(r) ? [h('div.esq.alto-2.corto'), h('div.rejilla', [1, 2, 3, 4].map(() => h('div.esq.cuadrado')))] : r.startsWith('/p/') ? [h('div.esq.alto-1.corto'), h('div.esq.cuadrado.limite'), h('div.esq.alto-2')] : r === '/' ? null : [h('div.esq.alto-2.corto'), h('div.esq.alto-3'), h('div.esq.alto-3')];
const MEDIAS = /^\/(carrito|pagar|favoritos)/; // carrito y pago: más anchas que un formulario, sin estirarse de lado a lado
const ANGOSTAS = /^\/(entrar|encontrar|cuenta|pedidos$|pasarela|legal|ayuda|contacto|avisos|rastreo|devoluciones|direcciones)/;
let turno = 0, pintada = '', sesion;
async function pintar() {
  const r = location.pathname, mio = ++turno, nueva = r !== pintada, alto = scrollY; let x;
  const clase = 'main' + (ANGOSTAS.test(r) ? '.angosto' : MEDIAS.test(r) ? '.medio' : '');
  if (nueva && esqueleto(r)) { principal = h(clase, { 'aria-busy': 'true' }, esqueleto(r)); marco(); }
  if (!/^\/($|buscar|categorias|c\/)/.test(r)) await sesion; // la portada y las listas no necesitan saber quién eres para mostrarse
  if (mio !== turno) return;
  try {
    const ruta = RUTAS.find(([re]) => re.test(r));
    x = !ruta ? noExiste() : ruta[2] && !E.yo ? (await deCuenta()).entrar(r) : await ruta[1](ruta[0].exec(r));
  } catch (e) {
    if (!e.codigo) console.error(e);
    x = e.codigo === 'NO_EXISTE' && r.startsWith('/p/') ? noExiste() : [vacio('alerta', textoError(e), '', btn(t('reintentar'), () => pintar(), 'principal'), irBoton(t('inicio'), '/'))];
  }
  if (mio !== turno) return;
  pintada = r; principal = h(clase + (nueva ? '.entra' : ''), x); document.body.dataset.tema = principal.querySelector('.portada')?.dataset.tema || principal.querySelector('[data-pagina]')?.dataset.pagina || ''; marco();
  document.title = r === '/' ? 'GROW Envíos' : `${principal.querySelector('h1')?.textContent || ''} · GROW Envíos`;
  if (!nueva) window.scrollTo(0, alto);
}
E.pintar = pintar;

// Avisos: se mira cada tanto; si llega uno nuevo, se dice y se marca en la campana
let ultimoVisto = null;
E.avisosYa = async () => {
  if (!E.yo) return;
  try { E.avisos = await api('avisos'); } catch { return; }
  const nuevo = E.avisos[0];
  if (nuevo && ultimoVisto !== null && nuevo.cuando > ultimoVisto) nota(nuevo.asunto, false, a('a', '/pedidos/' + nuevo.pedido, t('verPedido')));
  ultimoVisto = nuevo?.cuando || 0;
  const campana = document.querySelector('.campana'), n = sinLeer();
  if (campana) { campana.querySelector('.globo')?.remove(); if (n) campana.append(h('b.globo', String(n))); }
};
setInterval(() => { if (!document.hidden) E.avisosYa(); }, 15000);

// Contadores de oferta: cuando una vence, se piden los precios nuevos
let renovando = false;
setInterval(async () => {
  let vencio = false;
  for (const x of document.querySelectorAll('[data-fin]')) {
    const falta = +x.dataset.fin - ahora(); if (falta <= 0) vencio = true;
    x.lastElementChild.textContent = t('terminaEn', { t: resta(falta) });
  }
  if (vencio && !renovando) {
    renovando = true;
    try { await cargarTienda(E.tienda.pais.codigo); await pintar(); nota(t('ofertaVencio')); } catch { /* sin señal */ }
    setTimeout(() => { renovando = false; }, 5000);
  }
}, 1000);

for (const p of ['DO', 'US', 'ES']) localStorage.removeItem('ge-dir-' + p); // versiones anteriores guardaban aquí la cédula: se borra
history.scrollRestoration = 'manual';
addEventListener('popstate', async () => {
  if (E.saltarAtras) { E.saltarAtras = false; return; } // se cerró una hoja con su botón: ya estamos en la misma página
  if (E.capa) return E.capa.atras(); // Atrás con una hoja abierta: solo se cierra la hoja
  const y = history.state?.y || 0; pintada = ''; await pintar(); window.scrollTo(0, y); senalar(); });
// Al volver a una lista se marca un momento el producto que se había abierto
const senalar = () => { const id = history.state?.ultimo, x = id && document.querySelector(`.ficha[data-id="${CSS.escape(id)}"]`); if (x) { x.classList.add('por-aqui'); setTimeout(() => x.classList.remove('por-aqui'), 1200); } };
// Si se recarga la página también se vuelve al mismo sitio
addEventListener('pagehide', () => anotar({ y: scrollY }));
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (location.pathname === '/cuenta') pintar(); });
addEventListener('online', () => { if (principal?.querySelector('.vacio')) pintar(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
// La pieza de esta pantalla se pide a la vez que los datos, no después
[[/^\/(p\/|comparar)/, deProducto], [/^\/(c\/|categorias|buscar)/, deLista], [/^\/(carrito|pagar)/, deCompra], [/^\/pedidos/, dePedidos], [/^\/(cuenta|entrar|favoritos|direcciones|devoluciones|ayuda|contacto|encontrar)/, deCuenta]].find(([r]) => r.test(location.pathname))?.[1]().catch(() => {});
try {
  sesion = api('yo').then(u => { E.yo = u; }, () => {});
  sesion.then(() => { ponerCorazones(); E.avisosYa(); });
  await cargarTienda(leer('pais', '')); await pintar();
  if (history.state?.y) window.scrollTo(0, history.state.y);
} catch (e) { if (e.codigo !== 'SIN_RED') console.error(e); app.replaceChildren(h('main', vacio('alerta', 'No hay conexión. Intenta de nuevo.', '', h('button.btn.principal', { type: 'button', onclick: () => location.reload() }, 'Reintentar')))); }
