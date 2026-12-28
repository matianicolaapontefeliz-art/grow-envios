import { h, api, nota, fecha } from '/comun.js';
import { T, ESTADOS, MOTIVOS, ERRORES } from '/textos.js';
import { LEGAL } from '/legales.js';

const app = document.getElementById('app');
const guardar = (k, v) => localStorage.setItem('ge-' + k, JSON.stringify(v));
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem('ge-' + k)) ?? d; } catch { return d; } };
let tienda, yo = null, carrito = leer('carrito', []), filtro = '', instalar = null;
const i = () => tienda?.pais?.idioma === 'en' ? 1 : 0;
const t = (k, v = {}) => Object.entries(v).reduce((s, [a, b]) => s.replace(`{${a}}`, b), T[k][i()]);
const estado = e => (ESTADOS[e] || [e, e])[i()];
const dinero = (v, moneda = tienda.pais.moneda) => new Intl.NumberFormat(i() ? 'en-US' : moneda === 'EUR' ? 'es-ES' : 'es-DO', { style: 'currency', currency: moneda }).format(v / 100);
const error = e => nota((ERRORES[e.codigo] || ERRORES.OTRO)[i()].replace('{campo}', T[e.datos?.campo]?.[i()] || e.datos?.campo || ''), true);
const ir = r => { history.pushState(null, '', r); pintar(); window.scrollTo(0, 0); };
const enlace = (ruta, ...x) => h('a', { href: ruta, onclick: e => { e.preventDefault(); ir(ruta); } }, ...x);
const boton = (texto, accion, clase = '') => h('button' + (clase && '.' + clase), { type: 'button', onclick: async e => { const b = e.currentTarget; b.disabled = true; try { await accion(b); } catch (x) { error(x); } finally { b.disabled = false; } } }, texto);
const doble = (texto, accion) => { let listo = false; return boton(texto, async b => { if (!listo) { listo = true; b.textContent = t('seguro'); return; } await accion(); }, 'rojo'); };
const cuantos = () => carrito.reduce((s, l) => s + l.c, 0);
const ponerCarrito = c => { carrito = c; guardar('carrito', c); marco(); };

async function cargarTienda(codigo) { tienda = await api('tienda' + (codigo ? '?pais=' + codigo : '')); guardar('pais', tienda.pais?.codigo); document.documentElement.lang = tienda.pais?.idioma || 'es'; }

let principal;
function marco() {
  const r = location.pathname;
  const tab = (ruta, texto, numero) => { const a = enlace(ruta, h('b', numero ?? '•'), texto); if (r === ruta) a.setAttribute('aria-current', 'page'); return a; };
  app.replaceChildren(
    h('header.barra', enlace('/', h('span.marca', h('img', { src: '/iconos/icono-64.png', alt: '' }), 'GROW Envíos')),
      h('select', { 'aria-label': t('enviarA'), onchange: async e => { await cargarTienda(e.target.value); ponerCarrito(carrito); pintar(); } }, tienda.paises.map(p => h('option', { value: p.codigo, selected: p.codigo === tienda.pais.codigo }, p.nombre)))),
    h('div.prueba', t('demo')),
    principal || h('main'),
    h('nav.pie', tab('/', t('inicio')), tab('/buscar', t('buscar')), tab('/carrito', t('carrito'), String(cuantos())), tab('/pedidos', t('pedidos')), tab('/cuenta', t('cuenta'))));
}

const ficha = p => enlace('/p/' + p.id, h('div.ficha', h('img', { src: p.foto + '-c.webp', alt: p.nombre, loading: 'lazy', width: 400, height: 400 }), h('span', p.nombre), h('small', t('desde') + ' '), h('strong', dinero(p.desde))));

function inicio() {
  const cats = [...new Set(tienda.productos.map(p => p.cat))];
  const rejilla = h('div.rejilla'), fichas = h('div.fichas');
  const poner = () => { rejilla.replaceChildren(...tienda.productos.filter(p => !filtro || p.cat === filtro).map(ficha)); fichas.replaceChildren(...['', ...cats].map(c => h('button.claro', { type: 'button', 'aria-pressed': String(filtro === c), onclick: () => { filtro = c; poner(); } }, c ? tienda.categorias[c] : t('todo')))); };
  poner();
  return [h('section.lema', h('h1', t('lema'))), fichas, rejilla, h('p.gris', t('incluye')), pieLegal()];
}
function pieLegal() {
  return h('div.enlaces', enlace('/legal/terminos', t('terminos')), enlace('/legal/privacidad', t('privacidad')), enlace('/legal/devoluciones', t('devoluciones')));
}
function buscar() {
  const rejilla = h('div.rejilla'), sin = h('p', t('nada'));
  const poner = q => { const n = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), r = tienda.productos.filter(p => n(p.nombre + ' ' + p.texto).includes(n(q))); rejilla.replaceChildren(...r.map(ficha)); sin.hidden = r.length > 0; };
  poner('');
  return [h('h1', t('buscar')), h('input', { type: 'search', 'aria-label': t('buscar'), placeholder: t('buscar'), oninput: e => poner(e.target.value) }), sin, rejilla];
}

function producto(id) {
  const p = tienda.productos.find(x => x.id === id); if (!p) return [h('p', t('noExiste')), enlace('/', t('seguir'))];
  let v = p.variantes.find(x => x.total);
  const precio = h('div.precio'), opciones = h('div.botones');
  const poner = () => { precio.textContent = dinero(v.total); opciones.replaceChildren(...p.variantes.map(x => h('button.claro', { type: 'button', disabled: !x.total, 'aria-pressed': String(x === v), onclick: () => { v = x; poner(); } }, x.total ? x.nombre : `${x.nombre} · ${t('agotado')}`))); };
  poner();
  const fav = yo?.favoritos.includes(p.id);
  return [h('article.producto', h('img', { src: p.foto + '.webp', alt: p.nombre, width: 900, height: 900 }),
    h('div.caja', h('h1', p.nombre), precio, h('p.gris', t('incluye')), h('p', p.texto), h('h3', p.eje), opciones,
      boton(t('agregar'), () => { const c = carrito.map(x => ({ ...x })), ya = c.find(x => x.v === v.id); if (ya) ya.c = Math.min(10, ya.c + 1); else c.push({ v: v.id, c: 1 }); ponerCarrito(c); nota(t('agregado')); }),
      yo && boton(t(fav ? 'guardado' : 'favorito'), async () => { yo.favoritos = await api('favoritos', { p: p.id, si: !fav }); pintar(); }, 'claro'),
      h('p.gris', t('devol', { n: tienda.pais.devolucion }))))];
}

function desglose(q) {
  const f = (k, v) => h('div.fila', h('span', k), h('span', v));
  return h('div.caja', f(t('productos'), dinero(q.productos, q.moneda)), f(t('envio'), dinero(q.envio, q.moneda)), q.aduana > 0 && f(t('aduana'), dinero(q.aduana, q.moneda)),
    q.impuesto > 0 && f(q.impuestoNombre || tienda.pais.impuesto, dinero(q.impuesto, q.moneda)), f(t('comision'), dinero(q.comision, q.moneda)),
    h('div.fila.total', h('span', t('total')), h('span', dinero(q.total, q.moneda))));
}
const cotizar = () => api('cotizar', { pais: tienda.pais.codigo, lineas: carrito });

async function verCarrito() {
  if (!carrito.length) return [h('h1', t('carrito')), h('p', t('vacio')), enlace('/', h('span.boton', t('seguir')))];
  const q = await cotizar();
  const cambiar = (v, d) => { ponerCarrito(carrito.map(l => l.v === v ? { ...l, c: Math.min(10, l.c + d) } : l).filter(l => l.c > 0)); pintar(); };
  const nombreDe = v => { for (const p of tienda.productos) { const x = p.variantes.find(y => y.id === v); if (x) return `${p.nombre} · ${x.nombre}`; } return ''; };
  return [h('h1', t('carrito')),
    q.quitar.map(x => h('div.caja', h('strong', nombreDe(x.v)), h('span.mal-texto', T[x.porque][i()]), boton(t('quitar'), () => { ponerCarrito(carrito.filter(l => l.v !== x.v)); pintar(); }, 'rojo'))),
    q.lineas.map(l => h('div.caja', h('div.linea', h('img', { src: l.foto + '-c.webp', alt: '' }), h('div', h('strong', l.nombre), h('div.gris', l.variante))),
      h('div.fila', h('div.cant', boton('−', () => cambiar(l.v, -1), 'claro'), h('strong', String(l.c)), boton('+', () => cambiar(l.v, 1), 'claro')), boton(t('quitar'), () => cambiar(l.v, -99), 'claro')))),
    q.lineas.length > 0 && [desglose(q), h('p', t('llega', { a: fecha(q.llega[0], tienda.pais.idioma), b: fecha(q.llega[1], tienda.pais.idioma) })), q.paquetes.length > 1 && h('p.gris', t('paquetes', { n: q.paquetes.length })),
      !q.quitar.length && boton(t('pagar'), () => ir(yo ? '/pagar' : '/entrar?sigue=/pagar'))]];
}

async function pagarPagina() {
  if (!yo) return entrar('/pagar');
  if (!carrito.length) return verCarrito();
  const q = await cotizar(); if (q.quitar.length) return verCarrito();
  const previa = leer('dir-' + tienda.pais.codigo, {});
  const campo = ([nombre, tipo, lista]) => h('label', t(nombre), tipo === 'lista'
    ? h('select', { name: nombre, required: true }, h('option', { value: '' }, t('elige')), lista.map(x => h('option', { value: x, selected: previa[nombre] === x }, x)))
    : h('input', { name: nombre, type: tipo === 'tel' ? 'tel' : 'text', required: tipo !== 'opcional', value: previa[nombre] || (nombre === 'nombre' ? yo.nombre : ''), autocomplete: { nombre: 'name', telefono: 'tel-national', calle: 'address-line1', ciudad: 'address-level2', postal: 'postal-code' }[nombre] || 'off' }));
  // La misma clave viaja si se toca dos veces o se corta la señal: así no salen dos pedidos
  const huella = JSON.stringify([tienda.pais.codigo, carrito]); let intento = leer('intento', null);
  if (intento?.huella !== huella) { intento = { huella, clave: crypto.randomUUID() }; guardar('intento', intento); }
  const envio = h('button', { type: 'submit' }, `${t('confirmar')} · ${dinero(q.total)}`);
  return [h('h1', t('direccion')), h('p.gris', `${tienda.pais.nombre} · ${tienda.pais.prefijo}`),
    h('form', { onsubmit: async e => { e.preventDefault(); envio.disabled = true; const direccion = Object.fromEntries(new FormData(e.target)); try { const r = await api('pedidos', { clave: intento.clave, pais: tienda.pais.codigo, lineas: carrito, totalVisto: q.total, direccion }); guardar('dir-' + tienda.pais.codigo, direccion); localStorage.removeItem('ge-intento'); ponerCarrito([]); ir('/pedidos/' + r.numero); ir('/pasarela/' + r.sesion); } catch (x) { error(x); envio.disabled = false; if (x.codigo === 'CAMBIO') pintar(); } } },
      tienda.pais.campos.map(campo), desglose(q), envio)];
}

function pasarela(sesion) {
  const pagar = async resultado => { const r = await api('demo/pagar', { sesion, resultado }); if (r.rechazado) return nota(t('rechazado'), true); nota(t('pagado')); ir('/pedidos/' + r.numero); };
  return [h('h1', t('pasarela')), h('div.caja.suave', h('p', t('pasarelaT'))), boton(t('aprobar'), () => pagar('aprobado')), boton(t('rechazar'), () => pagar('rechazado'), 'claro')];
}

function entrar(sigue) {
  sigue ||= new URLSearchParams(location.search).get('sigue') || '/cuenta';
  if (!['/cuenta', '/pagar', '/pedidos'].includes(sigue)) sigue = '/cuenta';
  const forma = (titulo, ruta, campos) => h('form', { onsubmit: async e => { e.preventDefault(); try { yo = await api(ruta, Object.fromEntries(new FormData(e.target))); ir(sigue); } catch (x) { error(x); } } }, h('h2', titulo), campos, h('button', { type: 'submit' }, titulo));
  const c = (nombre, tipo, auto) => h('label', t(nombre), h('input', { name: nombre, type: tipo, required: true, autocomplete: auto, minlength: nombre === 'clave' ? '8' : null }));
  return [h('img.logo', { src: '/grow-envios-logo.png', alt: 'GROW Envíos' }), h('p.gris', t('separada')),
    forma(t('entrar'), 'entrar', [c('correo', 'email', 'email'), c('clave', 'password', 'current-password')]),
    forma(t('crear'), 'registro', [c('nombre', 'text', 'name'), c('correo', 'email', 'email'), c('clave', 'password', 'new-password')])];
}

async function pedidos() {
  if (!yo) return entrar('/pedidos');
  const lista = await api('pedidos');
  return [h('h1', t('pedidos')), !lista.length && h('p', t('sinPedidos')),
    lista.map(p => enlace('/pedidos/' + p.numero, h('div.caja', h('div.fila', h('strong', `${t('pedido')} #${p.numero}`), h('span.sello' + (['cancelado', 'vencido'].includes(p.estado) ? '.mal' : ''), estado(p.estado))), h('div.fila', h('span.gris', fecha(p.creado, tienda.pais.idioma)), h('strong', dinero(p.desglose.total, p.moneda))))))];
}

async function detalle(n) {
  if (!yo) return entrar('/pedidos');
  const p = await api('pedidos/' + n), idioma = tienda.pais.idioma;
  const motivo = h('select', Object.entries(MOTIVOS).map(([k, v]) => h('option', { value: k }, v[i()]))), texto = h('textarea', { maxlength: '500' });
  return [h('h1', `${t('pedido')} #${p.numero}`), h('span.sello' + (['cancelado', 'vencido'].includes(p.estado) ? '.mal' : ''), estado(p.estado)),
    p.estado === 'por_pagar' && boton(t('pagarAhora'), () => ir('/pasarela/' + p.sesion)),
    p.paquetes.map((q, k) => h('div.caja', h('div.fila', h('strong', `${t('paquete')} ${k + 1}`), h('span.sello' + (['cancelado', 'perdido'].includes(q.estado) ? '.mal' : ''), estado(q.estado))),
      q.articulos.map(a => h('div', `${a.c} × ${a.nombre}`)), q.guia && h('div', `${t('seguimiento')}: `, h('strong', q.guia)), !['entregado', 'cancelado', 'reemplazado', 'reembolsado'].includes(q.estado) && h('div.gris', t('llega', { a: fecha(q.llega[0], idioma), b: fecha(q.llega[1], idioma) })))),
    desglose({ ...p.desglose, moneda: p.moneda }),
    p.reembolsado > 0 && h('p.mal-texto', `${t('devuelto')}: ${dinero(p.reembolsado, p.moneda)}`),
    p.devolucion && h('p', `${t('devolucion')}: ${estado(p.devolucion.estado)}`),
    h('ul.pasos', p.pasos.map(x => h('li', h('strong', estado(x.estado)), ' · ', fecha(x.cuando, idioma)))),
    p.puedeDevolver && h('details.caja', h('summary', t('pedirDev')), h('label', t('motivo'), motivo), h('label', t('detalle'), texto), boton(t('pedirDev'), async () => { await api(`pedidos/${n}/devolver`, { motivo: motivo.value, detalle: texto.value }); pintar(); })),
    p.puedeCancelar && doble(t('cancelar'), async () => { const r = await api(`pedidos/${n}/cancelar`, {}); nota(t(r.cancelado ? 'cancelado' : 'parcial')); pintar(); })];
}

function cuenta() {
  if (!yo) return [...entrar('/cuenta'), instalacion(), pieLegal()];
  const favs = tienda.productos.filter(p => yo.favoritos.includes(p.id));
  return [h('h1', yo.nombre), h('p.gris', yo.correo), h('p.gris', t('separada')), favs.length > 0 && [h('h2', t('favoritos')), h('div.rejilla', favs.map(ficha))], instalacion(),
    boton(t('salir'), async () => { await api('salir', {}); yo = null; ir('/'); }, 'claro'), doble(t('borrar'), async () => { await api('borrar-cuenta', { confirmo: true }); yo = null; ir('/'); }), pieLegal()];
}
function instalacion() {
  if (matchMedia('(display-mode: standalone)').matches) return null;
  if (instalar) return boton(t('instalar'), async () => { await instalar.prompt(); instalar = null; }, 'claro');
  return /iphone|ipad/i.test(navigator.userAgent) ? h('p.gris', t('instalarIOS')) : null;
}
function legal(k) {
  const [titulo, partes] = LEGAL[k][i()];
  return [h('img.logo', { src: '/grow-envios-logo.png', alt: 'GROW Envíos' }), h('h1', titulo), h('p.gris', i() ? 'Draft pending legal review.' : 'Borrador pendiente de revisión legal.'), partes.map(([a, b]) => h('section', h('h2', a), h('p', b)))];
}

let turno = 0;
async function pintar() {
  const r = location.pathname, mio = ++turno; let x;
  try {
    let m;
    x = r === '/' ? inicio() : r === '/buscar' ? buscar() : (m = /^\/p\/([\w-]+)$/.exec(r)) ? producto(m[1]) : r === '/carrito' ? await verCarrito() : r === '/pagar' ? await pagarPagina()
      : (m = /^\/pasarela\/([\w-]+)$/.exec(r)) ? pasarela(m[1]) : r === '/entrar' ? entrar() : r === '/pedidos' ? await pedidos() : (m = /^\/pedidos\/(\d+)$/.exec(r)) ? await detalle(m[1])
        : r === '/cuenta' || r === '/favoritos' ? cuenta() : (m = /^\/legal\/(terminos|privacidad|devoluciones)$/.exec(r)) ? legal(m[1]) : [h('p', t('noExiste')), enlace('/', t('seguir'))];
  } catch (e) { error(e); x = [h('p', (ERRORES[e.codigo] || ERRORES.OTRO)[i()]), e.codigo === 'SUPERA_TOPE' && boton(t('quitar'), () => { ponerCarrito([]); ir('/'); }, 'rojo'), enlace('/', t('seguir'))]; }
  if (mio !== turno) return;
  principal = h('main', x); marco();
}

addEventListener('popstate', pintar);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (location.pathname === '/cuenta') pintar(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
try { await cargarTienda(leer('pais', '')); yo = await api('yo').catch(() => null); await pintar(); }
catch { app.replaceChildren(h('main', h('img.logo', { src: '/grow-envios-logo.png', alt: 'GROW Envíos' }), h('p', 'No hay conexión. Intenta de nuevo.'))); }
