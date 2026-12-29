// El panel: entrada, menú, búsqueda rápida y qué sección toca. Cada sección está en /panel-js/.
import { h, api, icono, btn, error, textoError, miniatura, P, local } from '/panel-js/comun.js';

const app = document.getElementById('app');
const VISTAS = { hoy: 'Hoy', ventas: 'Ventas', pedidos: 'Pedidos', productos: 'Productos', ofertas: 'Ofertas', clientes: 'Clientes', proveedores: 'Proveedores', ajustes: 'Ajustes' };
let vista = 'hoy', filtros = {}, turno = 0, pintada = null, buscadorPanel;

/* ───── Búsqueda rápida: un número de pedido, un producto o un cliente ───── */
function buscador() {
  const caja = h('div.sugerencias', { hidden: true }); let reloj, mio = 0;
  const campo = h('input', { type: 'search', placeholder: 'Buscar pedido, producto o cliente', 'aria-label': 'Buscar pedido, producto o cliente', autocomplete: 'off' });
  const opcion = (dibujo, texto, detalle, accion) => h('button.sugerencia', { type: 'button', onclick: () => { campo.value = ''; caja.hidden = true; accion(); } }, dibujo, h('span', texto), detalle && h('small', detalle));
  campo.addEventListener('input', () => { clearTimeout(reloj); const q = campo.value.trim(), t = ++mio; if (!q) { caja.hidden = true; return; } reloj = setTimeout(async () => {
    try {
      const r = await api('panel/buscar?q=' + encodeURIComponent(q)); if (t !== mio) return;
      const hay = [...r.pedidos.map(p => opcion(icono('pedidos', 20), `Pedido #${p.numero}`, local(p.total, p.moneda), () => P.ir('pedidos', { q: String(p.numero) }))), ...r.clientes.map(c => opcion(icono('cuenta', 20), c.nombre, `${c.pedidos} pedidos`, () => P.ir('clientes', { q: c.correo }))), ...r.productos.map(p => opcion(miniatura(p.foto), p.nombre, '', () => P.ir('productos', { q: p.id })))];
      caja.replaceChildren(...(hay.length ? hay : [h('p.gris', 'No encontramos nada con eso.')])); caja.hidden = false;
    } catch (e) { error(e); }
  }, 200); });
  return h('div.busca-panel', { role: 'search', onkeydown: e => { if (e.key === 'Escape') { caja.hidden = true; campo.value = ''; } } }, h('label.buscador', icono('buscar'), campo), caja);
}

const barra = salir => h('header.barra', h('span.panel-marca', h('img', { src: '/logo-barra.webp', alt: 'GROW Envíos', width: 213, height: 64 }), h('span.etiqueta', 'Panel')), salir && btn([icono('salir', 20), h('span', 'Salir')], async () => { await api('panel/salir', {}); entrar(); }, 'plano'));
P.ir = (k, f = {}) => { vista = k; filtros = f; history.pushState({ vista, filtros: f }, '', '#' + k); window.scrollTo(0, 0); return P.pintar(); };
P.salio = () => entrar();
P.pintar = async () => {
  const mio = ++turno, nueva = pintada !== vista, alto = scrollY;
  if (nueva && app.querySelector('.vistas')) { app.querySelector('.contenido').replaceChildren(h('div.esq.alto-2'), h('div.esq.alto-3')); marcar(); }
  let x;
  try {
    if (!P.paises.length && vista !== 'hoy') { P.hoy = await api('panel/hoy'); P.paises = P.hoy.paises; }
    x = await (await import(`/panel-js/${vista}.js`))[vista](filtros);
  } catch (e) { if (mio !== turno) return; if (e.codigo === 'ENTRA_PRIMERO') return entrar(); if (!e.codigo) console.error(e); x = [h('div.alerta', { role: 'alert' }, icono('alerta'), h('div.columna', h('span', textoError(e)), btn('Reintentar', () => P.pintar())))]; }
  if (mio !== turno) return;
  document.body.classList.add('sin-menu'); pintada = vista; buscadorPanel ||= buscador();
  if (!app.querySelector('.vistas')) app.replaceChildren(barra(true), h('div.prueba', 'Modo de prueba: proveedores y pagos simulados.'), h('main', buscadorPanel, h('nav.vistas', { 'aria-label': 'Secciones' }, Object.entries(VISTAS).map(([k, n]) => h('button.opcion', { type: 'button', 'data-vista': k, onclick: () => P.ir(k) }, n))), h('div.contenido.columna')));
  app.querySelector('.contenido').replaceChildren(...x.flat(Infinity).filter(Boolean)); marcar();
  if (!nueva) window.scrollTo(0, alto);
};
function marcar() {
  const n = P.hoy?.totalProblemas || 0;
  for (const b of app.querySelectorAll('.vistas button')) { b.setAttribute('aria-pressed', String(b.dataset.vista === vista)); if (b.dataset.vista === 'hoy') b.replaceChildren('Hoy', ...(n ? [h('b.globo', String(n))] : [])); }
}
function entrar() {
  document.body.classList.add('sin-menu'); pintada = null; turno++;
  const enviar = h('button.btn.principal.ancho', { type: 'submit' }, 'Entrar');
  app.replaceChildren(h('main', h('div.entrada', h('img', { src: '/grow-envios-logo.png', alt: 'GROW Envíos', width: 951, height: 286 }), h('h1', 'Mi panel'),
    h('form', { onsubmit: async e => { e.preventDefault(); enviar.setAttribute('aria-busy', 'true'); try { await api('panel/entrar', Object.fromEntries(new FormData(e.target))); app.replaceChildren(); await P.pintar(); } catch (x) { error(x); enviar.removeAttribute('aria-busy'); } } },
      h('label.campo', 'Clave', h('input', { name: 'clave', type: 'password', required: true, autocomplete: 'current-password' })),
      h('label.campo', 'Código de 6 números de tu teléfono', h('input', { name: 'codigo', inputmode: 'numeric', pattern: '\\d{6}', maxlength: '6', required: true, autocomplete: 'one-time-code' })),
      enviar))));
}
const deUrl = () => { vista = VISTAS[location.hash.slice(1)] ? location.hash.slice(1) : 'hoy'; filtros = history.state?.filtros || {}; };
addEventListener('popstate', () => { deUrl(); P.pintar(); });
deUrl(); P.pintar();
