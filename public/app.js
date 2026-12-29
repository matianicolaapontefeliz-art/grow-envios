// Arranque: marco (barra y menú), cuenta, textos legales y qué pantalla toca.
import { h, api, nota, icono } from '/comun.js';
import { E, t, i, a, ir, btn, irBoton, cargarTienda, leer, anotar, cuantos, ponerCarrito, vacio, ficha, textoError, error, ahora, resta, pieLegal, sinLeer } from '/base.js';
import { inicio, buscar, buscador } from '/inicio.js';

// Lo que no hace falta para mostrar la primera pantalla se pide al entrar en ella
const deProducto = () => import('/producto.js'), deCompra = () => import('/compra.js'), dePedidos = () => import('/pedidos.js');
const olvidarProductos = () => deProducto().then(m => m.olvidarProductos());

const app = document.getElementById('app');
let instalar = null;

/* ───── Marco: barra de arriba, menú y contenido ───── */
let principal, antes = cuantos();
const MENU = [['/', 'inicio'], ['/buscar', 'buscar'], ['/carrito', 'carrito'], ['/pedidos', 'pedidos'], ['/cuenta', 'cuenta']];
function marco() {
  const r = location.pathname, n = cuantos(), salta = n > antes ? '.salta' : ''; antes = n;
  const menu = ([ruta, k]) => {
    const activo = r === ruta || (ruta !== '/' && r.startsWith(ruta + '/')) || (ruta === '/' && r.startsWith('/p/'));
    const x = a('a', ruta, icono(k), h('span', t(k)), k === 'carrito' && n > 0 && h('b.globo' + salta, String(n)));
    if (activo) x.setAttribute('aria-current', 'page');
    return x;
  };
  const conBusca = r === '/' || r === '/buscar', nuevos = E.yo ? sinLeer() : 0;
  app.replaceChildren(
    h('header.barra' + (conBusca ? '.con-busca' : ''), a('a.logo-barra', '/', h('img', { src: '/logo-barra.webp', alt: 'GROW Envíos', width: 213, height: 64 })),
      h('nav.arriba-nav', { 'aria-label': t('menu') }, MENU.filter(x => x[0] !== '/buscar').map(menu)),
      conBusca && buscador(),
      h('div.pais', icono('mundo', 20), h('select', { 'aria-label': t('enviarA'), onchange: async e => { await cargarTienda(e.target.value); await olvidarProductos(); ponerCarrito(E.carrito); pintar(); } }, E.tienda.paises.map(p => h('option', { value: p.codigo, selected: p.codigo === E.tienda.pais.codigo }, p.nombre)))),
      a('a.campana', '/avisos', icono('campana'), h('span.oculto', t('avisos')), nuevos > 0 && h('b.globo', String(nuevos)))),
    h('div.prueba', t('demo')),
    principal || h('main'),
    h('nav.pie', { 'aria-label': t('menu') }, MENU.map(menu)));
  document.body.classList.toggle('con-accion', !!principal?.querySelector('.accion'));
}
E.marco = marco;

/* ───── Cuenta ───── */
let modo = 'entrar';
function entrar(sigue) {
  sigue ||= new URLSearchParams(location.search).get('sigue') || '/cuenta';
  if (!/^\/(cuenta|pagar|avisos|pedidos(\/\d+)?|rastreo\/[A-Za-z0-9]+)$/.test(sigue)) sigue = '/cuenta';
  const caja = h('div.columna');
  const c = (nombre, tipo, auto) => h('label.campo', t(nombre), h('input', { name: nombre, type: tipo, required: true, autocomplete: auto, minlength: nombre === 'clave' ? '8' : null }));
  const poner = () => {
    const nuevo = modo === 'crear', enviar = h('button.btn.principal.ancho', { type: 'submit' }, t(nuevo ? 'crear' : 'entrar'));
    const pestana = k => h('button', { type: 'button', role: 'tab', 'aria-selected': String(modo === k), onclick: () => { modo = k; poner(); } }, t(k));
    caja.replaceChildren(h('div.pestanas', { role: 'tablist' }, pestana('entrar'), pestana('crear')),
      h('form', { 'data-modo': modo, onsubmit: async e => { e.preventDefault(); if (enviar.getAttribute('aria-busy')) return; enviar.setAttribute('aria-busy', 'true'); try { E.yo = await api(nuevo ? 'registro' : 'entrar', Object.fromEntries(new FormData(e.target))); E.avisosYa(); ir(sigue); } catch (x) { error(x); enviar.removeAttribute('aria-busy'); } } },
        nuevo && c('nombre', 'text', 'name'), c('correo', 'email', 'email'), c('clave', 'password', nuevo ? 'new-password' : 'current-password'), enviar),
      h('p.gris', t('separada')));
  };
  poner();
  return [h('h1', t('tuCuenta')), caja];
}

const fila = (dibujo, texto, accion, extra = {}) => h('li', h('button', { type: 'button', onclick: accion, ...extra }, icono(dibujo), h('span', texto)));
const dobleFila = (dibujo, texto, accion) => { let listo = false; return fila(dibujo, texto, async e => { const s = e.currentTarget.querySelector('span'); if (!listo) { listo = true; s.textContent = t('seguro'); s.className = 'mal-texto'; return; } try { await accion(); } catch (x) { error(x); } }); };
function filaInstalar() {
  if (matchMedia('(display-mode: standalone)').matches) return null;
  if (instalar) return fila('telefono', t('instalar'), async () => { await instalar.prompt(); instalar = null; pintar(); });
  return /iphone|ipad/i.test(navigator.userAgent) ? h('li', h('button', { type: 'button', disabled: true }, icono('telefono'), h('span.gris', t('instalarIOS')))) : null;
}
function cuenta() {
  if (!E.yo) { const f = filaInstalar(); return [...entrar('/cuenta'), h('ul.menu', fila('ayuda', t('ayuda'), () => ir('/ayuda')), f), pieLegal()]; }
  const favs = E.tienda.productos.filter(p => E.yo.favoritos.includes(p.id));
  const salir = async () => { E.yo = null; E.avisos = []; ir('/'); };
  return [h('div', h('h2', E.yo.nombre), h('p.gris', E.yo.correo)),
    h('h2', t('favoritos')), favs.length ? h('div.rejilla', favs.map(ficha)) : vacio('corazon', t('favoritos'), t('favVacio'), irBoton(t('seguir'), '/', 'principal')),
    h('ul.menu', fila('campana', t('avisos'), () => ir('/avisos')), fila('ayuda', t('ayuda'), () => ir('/ayuda')), filaInstalar(),
      fila('salir', t('salir'), async () => { await api('salir', {}); await salir(); }),
      dobleFila('basura', t('borrar'), async () => { await api('borrar-cuenta', { confirmo: true }); await salir(); })),
    h('p.gris', t('separada')), pieLegal()];
}

async function legal(k) {
  const [titulo, partes] = (await import('/legales.js')).LEGAL[k][i()];
  return [h('div', h('h1', titulo), k !== 'creditos' && h('p.etiqueta', i() ? 'Draft pending legal review' : 'Borrador pendiente de revisión legal')), h('div.lectura.columna', partes.map(([x, y]) => h('section', h('h2', x), h('p', y))))];
}
const noExiste = () => [vacio('alerta', t('noExiste'), '', irBoton(t('seguir'), '/', 'principal'))];

/* ───── Qué pantalla toca ───── */
// [ruta, pantalla, necesita cuenta]
const RUTAS = [
  [/^\/$/, () => inicio()], [/^\/buscar$/, () => buscar()], [/^\/p\/([\w-]+)$/, m => deProducto().then(x => x.producto(m[1]))],
  [/^\/carrito$/, () => deCompra().then(x => x.verCarrito())], [/^\/pagar$/, () => deCompra().then(x => x.pagarPagina()), true], [/^\/pasarela\/([\w-]+)$/, m => deCompra().then(x => x.pasarela(m[1]))],
  [/^\/entrar$/, () => entrar()], [/^\/pedidos$/, () => dePedidos().then(x => x.pedidos()), true], [/^\/pedidos\/(\d+)$/, m => dePedidos().then(x => x.detalle(m[1])), true],
  [/^\/avisos$/, () => dePedidos().then(x => x.avisos()), true], [/^\/ayuda$/, () => dePedidos().then(x => x.ayuda())], [/^\/rastreo\/([A-Za-z0-9]+)$/, m => dePedidos().then(x => x.rastreo(m[1])), true],
  [/^\/(cuenta|favoritos)$/, () => cuenta()], [/^\/legal\/(terminos|privacidad|devoluciones|creditos)$/, m => legal(m[1])],
];
const esqueleto = r => /^\/(pedidos|carrito|pagar|avisos|rastreo)/.test(r) ? [h('div.esq.alto-2.corto'), h('div.esq.alto-3'), h('div.esq.alto-3'), h('div.esq.alto-2')] : null;
const ANGOSTAS = /^\/(entrar|cuenta$|pedidos$|pasarela|legal|ayuda|avisos|rastreo)/;
let turno = 0, pintada = '', sesion;
async function pintar() {
  const r = location.pathname, mio = ++turno, nueva = r !== pintada, alto = scrollY; let x;
  const clase = 'main' + (ANGOSTAS.test(r) && !(r === '/cuenta' && E.yo?.favoritos.length) ? '.angosto' : '');
  if (nueva && esqueleto(r)) { principal = h(clase, { 'aria-busy': 'true' }, esqueleto(r)); marco(); }
  if (r !== '/' && r !== '/buscar') await sesion; // la portada no necesita saber quién eres para mostrarse
  if (mio !== turno) return;
  try {
    const ruta = RUTAS.find(([re]) => re.test(r));
    x = !ruta ? noExiste() : ruta[2] && !E.yo ? entrar(r) : await ruta[1](ruta[0].exec(r));
  } catch (e) {
    x = [vacio('alerta', textoError(e), '', e.codigo === 'SUPERA_TOPE' && btn(t('quitar'), () => { ponerCarrito([]); ir('/'); }), irBoton(t('seguir'), '/', 'principal'))];
  }
  if (mio !== turno) return;
  pintada = r; principal = h(clase + (nueva ? '.entra' : ''), x); marco();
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
    try { await cargarTienda(E.tienda.pais.codigo); await olvidarProductos(); await pintar(); nota(t('ofertaVencio')); } catch { /* sin señal */ }
    setTimeout(() => { renovando = false; }, 5000);
  }
}, 1000);

history.scrollRestoration = 'manual';
addEventListener('popstate', async () => { const y = history.state?.y || 0; pintada = ''; await pintar(); window.scrollTo(0, y); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (location.pathname === '/cuenta') pintar(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
try {
  sesion = api('yo').then(u => { E.yo = u; }, () => {});
  sesion.then(() => E.avisosYa());
  await cargarTienda(leer('pais', '')); await pintar();
} catch (e) { console.error(e); app.replaceChildren(h('main', vacio('alerta', 'No hay conexión. Intenta de nuevo.', '', h('button.btn.principal', { type: 'button', onclick: () => location.reload() }, 'Reintentar')))); }
