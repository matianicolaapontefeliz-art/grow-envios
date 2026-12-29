import { h, api, nota, fecha, icono, boton } from '/comun.js';
import { T, ESTADOS, MOTIVOS, ERRORES } from '/textos.js';
import { LEGAL } from '/legales.js';

const app = document.getElementById('app');
const guardar = (k, v) => localStorage.setItem('ge-' + k, JSON.stringify(v));
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem('ge-' + k)) ?? d; } catch { return d; } };
let tienda, yo = null, carrito = leer('carrito', []), filtro = '', instalar = null;
const i = () => tienda?.pais?.idioma === 'en' ? 1 : 0;
const t = (k, v = {}) => Object.entries(v).reduce((s, [a, b]) => s.replace(`{${a}}`, b), T[k][i()]);
const estado = e => (ESTADOS[e] || [e, e])[i()];
const formatos = {}; // crear el formato cuesta en un teléfono modesto: se guarda uno por moneda
const dinero = (v, moneda = tienda.pais.moneda) => { const zona = i() ? 'en-US' : moneda === 'EUR' ? 'es-ES' : 'es-DO'; return (formatos[zona + moneda] ||= new Intl.NumberFormat(zona, { style: 'currency', currency: moneda })).format(v / 100); };
const textoError = e => (ERRORES[e.codigo] || ERRORES.OTRO)[i()].replace('{campo}', T[e.datos?.campo]?.[i()] || e.datos?.campo || '');
const error = e => nota(textoError(e), true);
const dia = ms => fecha(ms, tienda.pais.idioma);
const ir = r => { history.pushState(null, '', r); if (r === '/carrito') document.getElementById('nota').className = ''; pintar(); window.scrollTo(0, 0); };
const a = (sel, ruta, ...x) => h(sel, { href: ruta, onclick: e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); ir(ruta); } }, ...x);
const btn = (contenido, accion, clase = '', extra = {}) => boton(contenido, accion, clase, extra, error);
const irBoton = (texto, ruta, clase = '') => btn(texto, () => ir(ruta), clase);
const cuantos = () => carrito.reduce((s, l) => s + l.c, 0);
const ponerCarrito = c => { carrito = c; guardar('carrito', c); marco(); };
const vacio = (dibujo, titulo, ayuda, ...acciones) => h('div.vacio', h('div.marco-icono', icono(dibujo, 40)), h('h2', titulo), ayuda && h('p', ayuda), ...acciones);
const etiqueta = e => h('span.etiqueta' + (['entregado', 'enviado', 'pagado', 'reembolsada', 'aprobada'].includes(e) ? '.bien' : ['perdido', 'retenido'].includes(e) ? '.mal' : ''), estado(e));
const foto = (ruta, alt = '', extra = {}) => h('span.foto', h('img', { src: ruta + '-c.webp', alt, width: 400, height: 400, loading: 'lazy', ...extra }));

// Sin ?pais el servidor responde República Dominicana, y la página ya la va pidiendo mientras carga
async function cargarTienda(codigo) { tienda = await api('tienda' + (codigo && codigo !== 'DO' ? '?pais=' + codigo : '')); guardar('pais', tienda.pais?.codigo); document.documentElement.lang = tienda.pais?.idioma || 'es'; }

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
  app.replaceChildren(
    h('header.barra', a('a.logo-barra', '/', h('img', { src: '/logo-barra.webp', alt: 'GROW Envíos', width: 213, height: 64 })),
      h('nav.arriba-nav', { 'aria-label': t('menu') }, MENU.map(menu)),
      h('div.pais', icono('mundo', 20), h('select', { 'aria-label': t('enviarA'), onchange: async e => { await cargarTienda(e.target.value); cotizaciones.clear(); ponerCarrito(carrito); pintar(); } }, tienda.paises.map(p => h('option', { value: p.codigo, selected: p.codigo === tienda.pais.codigo }, p.nombre))))),
    h('div.prueba', t('demo')),
    principal || h('main'),
    h('nav.pie', { 'aria-label': t('menu') }, MENU.map(menu)));
  document.body.classList.toggle('con-accion', !!principal?.querySelector('.accion'));
}

/* ───── Productos ───── */
const ficha = (p, k = 9) => {
  const varios = new Set(p.variantes.filter(v => v.total).map(v => v.total)).size > 1;
  return a('a.ficha', '/p/' + p.id, foto(p.foto, '', k < 2 ? { loading: 'eager' } : {}), h('span.nombre', p.nombre), h('span.precio-ficha', varios && h('small', t('desde')), dinero(p.desde)));
};
const pieLegal = () => h('nav.pie-legal', a('a', '/legal/terminos', t('terminos')), a('a', '/legal/privacidad', t('privacidad')), a('a', '/legal/devoluciones', t('devoluciones')), a('a', '/legal/creditos', t('creditos')));
const categorias = () => [...new Set(tienda.productos.map(p => p.cat))];

let enfocarBusqueda = false, primeraVez = true;
function inicio() {
  const rejilla = h('div.rejilla'), tira = h('div.categorias', { role: 'group' }), titulo = h('h2'), cuenta = h('span.gris');
  if (filtro && !categorias().includes(filtro)) filtro = '';
  const teja = (c, k) => {
    const muestra = c && tienda.productos.find(p => p.cat === c);
    return h('button.categoria', { type: 'button', 'aria-pressed': String(filtro === c), onclick: () => { filtro = c; poner(); } },
      h('span.marco-foto', muestra ? h('img', { src: muestra.foto + '-c.webp', alt: '', width: 80, height: 80, loading: k < 5 ? 'eager' : 'lazy' }) : icono('todo', 32)), c ? tienda.categorias[c] : t('todo'));
  };
  const tejas = ['', ...categorias()].map((c, k) => [c, teja(c, k)]);
  const poner = () => {
    const lista = tienda.productos.filter(p => !filtro || p.cat === filtro);
    for (const [c, b] of tejas) b.setAttribute('aria-pressed', String(filtro === c));
    titulo.textContent = filtro ? tienda.categorias[filtro] : t('todos'); cuenta.textContent = t('nProductos', { n: lista.length });
    // La primera vez se dibujan 4 y el resto cuando ya llegaron las fotos que se ven: así no les quitan internet
    if (primeraVez) {
      primeraVez = false; rejilla.replaceChildren(...lista.slice(0, 4).map(ficha));
      const completar = () => { clearTimeout(tope); removeEventListener('scroll', completar); if (rejilla.children.length === Math.min(4, lista.length)) rejilla.append(...lista.slice(4).map(ficha)); };
      const tope = setTimeout(completar, 2500); addEventListener('scroll', completar, { passive: true, once: true });
      requestAnimationFrame(() => Promise.all([...document.querySelectorAll('main img:not([loading=lazy])')].map(x => x.decode().catch(() => {}))).then(completar));
    } else rejilla.replaceChildren(...lista.map(ficha));
  };
  tira.append(...tejas.map(x => x[1])); poner();
  const vitrina = ['cocina-2', 'hogar-5', 'calzado-4', 'hogar-2'].map(id => tienda.productos.find(p => p.id === id)).filter(Boolean).slice(0, 2);
  const lupa = a('a.buscador', '/buscar', icono('buscar'), h('span', t('buscarPon')));
  lupa.addEventListener('click', () => { enfocarBusqueda = true; }, true);
  return [lupa,
    h('section.portada', h('div', h('h1', t('lema').split(/(?<=\.) /).map(x => h('span', x + ' '))), h('p', t('precioFinal'))), h('div.fotos', vitrina.map((p, k) => h('img', { src: p.foto + '-c.webp', alt: '', width: 400, height: 400, ...(k ? { loading: 'lazy' } : { fetchpriority: 'high' }) })))),
    tira, h('div.titulo-lista', titulo, cuenta), rejilla, pieLegal()];
}

function buscar() {
  const rejilla = h('div.rejilla'), cuenta = h('p.gris', { role: 'status' }), sin = h('div');
  const n = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const poner = q => {
    const r = tienda.productos.filter(p => n(p.nombre + ' ' + p.texto).includes(n(q.trim())));
    rejilla.replaceChildren(...r.map(ficha)); cuenta.textContent = r.length ? t('nProductos', { n: r.length }) : '';
    sin.hidden = r.length > 0; cuenta.hidden = !r.length;
    sin.replaceChildren(...(r.length ? [] : [vacio('buscar', t('sinResultados', { q: q.trim().slice(0, 40) }), t('sinResultadosAyuda'),
      h('div.opciones', categorias().map(c => h('button.opcion', { type: 'button', onclick: () => { filtro = c; ir('/'); } }, tienda.categorias[c]))))]));
  };
  const campo = h('input', { type: 'search', 'aria-label': t('buscarPon'), placeholder: t('buscarPon'), oninput: e => poner(e.target.value), enterkeyhint: 'search' });
  if (enfocarBusqueda) { enfocarBusqueda = false; requestAnimationFrame(() => campo.focus()); }
  poner('');
  return [h('label.buscador', icono('buscar'), campo), cuenta, sin, rejilla];
}

/* ───── Un producto ───── */
const cotizaciones = new Map(); // una consulta por talla, para no preguntar dos veces
const cotizarUno = v => { const k = tienda.pais.codigo + v; if (!cotizaciones.has(k)) cotizaciones.set(k, api('cotizar', { pais: tienda.pais.codigo, lineas: [{ v, c: 1 }] }).catch(e => { cotizaciones.delete(k); throw e; })); return cotizaciones.get(k); };

function producto(id) {
  const p = tienda.productos.find(x => x.id === id); if (!p) return [vacio('alerta', t('noExiste'), '', irBoton(t('seguir'), '/', 'principal'))];
  let v = p.variantes.find(x => x.total);
  const precio = h('p.precio'), cifra = h('strong'), carro = () => { const x = icono('carrito'); x.classList.add('ico-carrito'); return x; }, opciones = h('div.opciones', { role: 'group', 'aria-label': p.eje }), llega = h('li');
  const entrega = async () => {
    const pedida = v.id;
    llega.replaceChildren(icono('camion'), h('div.columna', h('div.esq.alto-1'), h('div.esq.alto-1.corto')));
    try {
      const q = await cotizarUno(pedida); if (v.id !== pedida || !q.llega) return;
      llega.replaceChildren(icono('camion'), h('div', h('strong', t('llega', { a: dia(q.llega[0]), b: dia(q.llega[1]) })), h('span.gris', t('envioN', { v: dinero(q.envio, q.moneda) }))));
    } catch { if (v.id === pedida) llega.replaceChildren(); }
  };
  const botones = p.variantes.map(x => h('button.opcion', { type: 'button', disabled: !x.total, onclick: () => { v = x; poner(); } }, x.total ? x.nombre : `${x.nombre} · ${t('agotado')}`));
  const poner = () => {
    precio.textContent = cifra.textContent = dinero(v.total);
    botones.forEach((b, k) => b.setAttribute('aria-pressed', String(p.variantes[k] === v)));
    entrega();
  };
  opciones.append(...botones); poner();

  const agregar = btn([carro(), h('span', t('agregar'))], b => {
    const c = carrito.map(x => ({ ...x })), ya = c.find(x => x.v === v.id); if (ya) ya.c = Math.min(10, ya.c + 1); else c.push({ v: v.id, c: 1 });
    ponerCarrito(c);
    b.replaceChildren(icono('bien'), h('span', t('agregadoB')));
    clearTimeout(b.reloj); b.reloj = setTimeout(() => b.replaceChildren(carro(), h('span', t('agregar'))), 1600);
    nota(t('agregado'), false, a('a', '/carrito', t('verCarrito')));
  }, 'principal.ancho');

  const corazon = yo && btn(icono('corazon'), async b => {
    const si = !yo.favoritos.includes(p.id); yo.favoritos = await api('favoritos', { p: p.id, si });
    b.setAttribute('aria-pressed', String(si)); b.setAttribute('aria-label', t(si ? 'guardado' : 'favorito'));
  }, 'cuadro.corazon', { 'aria-pressed': String(yo.favoritos.includes(p.id)), 'aria-label': t(yo.favoritos.includes(p.id) ? 'guardado' : 'favorito') });

  return [h('article.prod',
    h('div.galeria', h('span.foto', h('img', { src: p.foto + '.webp', alt: p.nombre, width: 900, height: 900, fetchpriority: 'high' })),
      h('button.btn.cuadro.volver', { type: 'button', 'aria-label': t('volver'), onclick: () => history.length > 1 ? history.back() : ir('/') }, icono('atras')), corazon),
    h('div.info',
      h('div', h('h1', p.nombre), precio, h('p.gris', t('incluye'))),
      h('div.grupo', h('h3', p.eje), opciones),
      h('div.accion', h('span.cifra.sola', cifra), agregar),
      h('ul.datos', llega, h('li', icono('volver'), h('div', h('strong', t('devoluciones')), h('span.gris', t('devolN', { n: tienda.pais.devolucion }))))),
      h('div.grupo', h('h3', t('descripcion')), h('p', p.texto))))];
}

/* ───── Carrito y pago ───── */
function desglose(q, rotulo = 'total') {
  const f = (k, v) => h('div.fila', h('span', k), h('span', v));
  return h('div.desglose', f(t('productos'), dinero(q.productos, q.moneda)), f(t('envio'), dinero(q.envio, q.moneda)), q.aduana > 0 && f(t('aduana'), dinero(q.aduana, q.moneda)),
    q.impuesto > 0 && f(q.impuestoNombre || tienda.pais.impuesto, dinero(q.impuesto, q.moneda)), f(t('comision'), dinero(q.comision, q.moneda)),
    h('div.fila.total', h('span', t(rotulo)), h('span', dinero(q.total, q.moneda))));
}
const cotizar = () => api('cotizar', { pais: tienda.pais.codigo, lineas: carrito });
const barraTotal = (total, moneda, accion) => h('div.accion', h('span.cifra', h('strong', dinero(total, moneda)), h('span', t('totalCorto'))), accion);
const etapas = n => h('ol.etapas', ['etapaDir', 'etapaPago', 'etapaListo'].map((k, j) => h('li', { 'data-estado': j < n ? 'hecha' : null, 'aria-current': j === n ? 'step' : null }, t(k))));

async function verCarrito() {
  const nada = () => [h('h1', t('carrito')), vacio('carrito', t('vacio'), t('vacioAyuda'), irBoton(t('seguir'), '/', 'principal'))];
  if (!carrito.length) return nada();
  const q = await cotizar();
  if (!carrito.length) return nada();
  const cambiar = (v, d) => { ponerCarrito(carrito.map(l => l.v === v ? { ...l, c: Math.min(10, l.c + d) } : l).filter(l => l.c > 0)); pintar(); };
  const nombreDe = v => { for (const p of tienda.productos) { const x = p.variantes.find(y => y.id === v); if (x) return `${p.nombre} · ${x.nombre}`; } return ''; };
  const quitados = q.quitar.map(x => h('div.alerta', icono('alerta'), h('div.columna', h('span', `${nombreDe(x.v)}: ${T[x.porque][i()]}`), btn(t('quitar'), () => { ponerCarrito(carrito.filter(l => l.v !== x.v)); pintar(); }))));
  const lineas = q.lineas.map(l => h('div.linea', a('a', '/p/' + l.p, foto(l.foto, l.nombre, { loading: 'eager' })),
    h('div.detalle', h('div', h('h3', l.nombre), h('div.gris', l.variante)),
      h('div.fila', h('div.cantidad', btn(icono('menos', 20), () => cambiar(l.v, -1), '', { 'aria-label': t('menosUno') }), h('output', String(l.c)), btn(icono('mas', 20), () => cambiar(l.v, 1), '', { 'aria-label': t('masUno'), disabled: l.c >= 10 })),
        btn(icono('basura'), () => cambiar(l.v, -99), 'plano.cuadro', { 'aria-label': `${t('quitar')} ${l.nombre}` })))));
  return [h('h1', t('carrito')),
    h('div.dos', h('div.columna', quitados, lineas),
      h('div.columna.lado', q.lineas.length > 0 && [h('div.tarjeta', desglose(q)),
        h('ul.datos', h('li', icono('camion'), h('div', h('strong', t('llega', { a: dia(q.llega[0]), b: dia(q.llega[1]) })), q.paquetes.length > 1 && h('span.gris', t('paquetes', { n: q.paquetes.length }))))),
        !q.quitar.length && barraTotal(q.total, q.moneda, irBoton(t('pagar'), yo ? '/pagar' : '/entrar?sigue=/pagar', 'principal.ancho'))]))];
}

async function pagarPagina() {
  if (!yo) return entrar('/pagar');
  if (!carrito.length) return verCarrito();
  const q = await cotizar(); if (q.quitar.length) return verCarrito();
  const previa = leer('dir-' + tienda.pais.codigo, {});
  const campo = ([nombre, tipo, lista]) => h('label.campo', t(nombre), tipo === 'lista'
    ? h('select', { name: nombre, required: true }, h('option', { value: '' }, t('elige')), lista.map(x => h('option', { value: x, selected: previa[nombre] === x }, x)))
    : h('input', { name: nombre, type: tipo === 'tel' ? 'tel' : 'text', required: tipo !== 'opcional', value: previa[nombre] || (nombre === 'nombre' ? yo.nombre : ''), autocomplete: { nombre: 'name', telefono: 'tel-national', calle: 'address-line1', ciudad: 'address-level2', postal: 'postal-code' }[nombre] || 'off' }));
  // La misma clave viaja si se toca dos veces o se corta la señal: así no salen dos pedidos
  const huella = JSON.stringify([tienda.pais.codigo, carrito]); let intento = leer('intento', null);
  if (intento?.huella !== huella) { intento = { huella, clave: crypto.randomUUID() }; guardar('intento', intento); }
  const envio = h('button.btn.principal.ancho', { type: 'submit', form: 'envio' }, t('confirmar'));
  const enviar = async e => {
    e.preventDefault(); if (envio.getAttribute('aria-busy')) return; envio.setAttribute('aria-busy', 'true');
    const forma = e.target, direccion = Object.fromEntries(new FormData(forma));
    forma.querySelectorAll('.aviso-campo').forEach(x => x.remove()); forma.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
    try {
      const r = await api('pedidos', { clave: intento.clave, pais: tienda.pais.codigo, lineas: carrito, totalVisto: q.total, direccion });
      guardar('dir-' + tienda.pais.codigo, direccion); localStorage.removeItem('ge-intento'); sessionStorage.setItem('ge-pago', JSON.stringify({ sesion: r.sesion, numero: r.numero, total: q.total, moneda: q.moneda }));
      ponerCarrito([]); ir('/pedidos/' + r.numero); ir('/pasarela/' + r.sesion);
    } catch (x) {
      envio.removeAttribute('aria-busy');
      const mal = x.datos?.campo && forma.elements[x.datos.campo];
      // El error se dice una sola vez: junto al campo si se sabe cuál es, o abajo si no
      if (mal) { mal.setAttribute('aria-invalid', 'true'); mal.parentElement.append(h('span.aviso-campo', { role: 'alert' }, textoError(x))); mal.focus(); } else error(x);
      if (x.codigo === 'CAMBIO') pintar();
    }
  };
  const campos = tienda.pais.campos, deQuien = c => ['nombre', 'telefono', 'documento'].includes(c[0]);
  return [etapas(0), h('div', h('h1', t('direccion')), h('p.gris', `${tienda.pais.nombre} · ${tienda.pais.prefijo}`)),
    h('div.dos',
      h('form', { id: 'envio', onsubmit: enviar },
        h('fieldset', h('legend', t('quienRecibe')), campos.filter(deQuien).map(campo)),
        h('fieldset', h('legend', t('dondeVa')), campos.filter(c => !deQuien(c)).map(campo))),
      h('div.columna.lado',
        h('details.tarjeta', { open: matchMedia('(min-width:900px)').matches }, h('summary', h('span', t('verDetalle')), icono('abajo')), desglose(q)),
        barraTotal(q.total, q.moneda, envio)))];
}

function pasarela(sesion) {
  let pago = null; try { pago = JSON.parse(sessionStorage.getItem('ge-pago')); } catch { /* sin total guardado */ }
  if (pago?.sesion !== sesion) pago = null;
  const rechazado = h('div.alerta', { role: 'alert', hidden: true }, icono('alerta'), h('span', t('rechazado')));
  const pagar = async resultado => { const r = await api('demo/pagar', { sesion, resultado }); rechazado.hidden = !r.rechazado; if (r.rechazado) return; nota(t('pagado')); ir('/pedidos/' + r.numero); };
  return [etapas(1), h('h1', t('pasarela')),
    h('div.tarjeta.suave', icono('escudo', 32), h('p', t('pasarelaT')), pago && h('div.fila', h('span', t('total')), h('strong.precio', dinero(pago.total, pago.moneda)))),
    rechazado,
    btn(t('aprobar'), () => pagar('aprobado'), 'principal'), btn(t('rechazar'), () => pagar('rechazado'))];
}

/* ───── Cuenta ───── */
let modo = 'entrar';
function entrar(sigue) {
  sigue ||= new URLSearchParams(location.search).get('sigue') || '/cuenta';
  if (!['/cuenta', '/pagar', '/pedidos'].includes(sigue)) sigue = '/cuenta';
  const caja = h('div.columna');
  const c = (nombre, tipo, auto) => h('label.campo', t(nombre), h('input', { name: nombre, type: tipo, required: true, autocomplete: auto, minlength: nombre === 'clave' ? '8' : null }));
  const poner = () => {
    const nuevo = modo === 'crear', enviar = h('button.btn.principal.ancho', { type: 'submit' }, t(nuevo ? 'crear' : 'entrar'));
    const pestana = k => h('button', { type: 'button', role: 'tab', 'aria-selected': String(modo === k), onclick: () => { modo = k; poner(); } }, t(k));
    caja.replaceChildren(h('div.pestanas', { role: 'tablist' }, pestana('entrar'), pestana('crear')),
      h('form', { 'data-modo': modo, onsubmit: async e => { e.preventDefault(); if (enviar.getAttribute('aria-busy')) return; enviar.setAttribute('aria-busy', 'true'); try { yo = await api(nuevo ? 'registro' : 'entrar', Object.fromEntries(new FormData(e.target))); ir(sigue); } catch (x) { error(x); enviar.removeAttribute('aria-busy'); } } },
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
  if (!yo) { const f = filaInstalar(); return [...entrar('/cuenta'), f && h('ul.menu', f), pieLegal()]; }
  const favs = tienda.productos.filter(p => yo.favoritos.includes(p.id));
  return [h('div', h('h2', yo.nombre), h('p.gris', yo.correo)),
    h('h2', t('favoritos')), favs.length ? h('div.rejilla', favs.map(ficha)) : vacio('corazon', t('favoritos'), t('favVacio'), irBoton(t('seguir'), '/', 'principal')),
    h('ul.menu', filaInstalar(),
      fila('salir', t('salir'), async () => { await api('salir', {}); yo = null; ir('/'); }),
      dobleFila('basura', t('borrar'), async () => { await api('borrar-cuenta', { confirmo: true }); yo = null; ir('/'); })),
    h('p.gris', t('separada')), pieLegal()];
}

/* ───── Pedidos ───── */
const miniaturas = lineas => h('div.miniaturas', lineas.filter(l => l.foto).slice(0, 5).map(l => foto(l.foto, l.nombre)));
async function pedidos() {
  if (!yo) return entrar('/pedidos');
  const lista = await api('pedidos');
  if (!lista.length) return [h('h1', t('pedidos')), vacio('pedidos', t('sinPedidos'), t('sinPedidosAyuda'), irBoton(t('seguir'), '/', 'principal'))];
  return [h('h1', t('pedidos')), lista.map(p => a('a.tarjeta', '/pedidos/' + p.numero,
    h('div.fila', h('strong', `${t('pedido')} #${p.numero}`), etiqueta(p.estado)), miniaturas(p.lineas),
    h('div.fila', h('span.gris', dia(p.creado)), h('strong', dinero(p.desglose.total, p.moneda)))))];
}

// Línea de tiempo: en el camino normal muestra lo hecho y lo que falta; si algo se salió del camino, solo lo que pasó
function linea(p) {
  const cuando = {}; for (const x of p.pasos) cuando[x.estado] ??= x.cuando;
  const dibujo = { por_pagar: 'escudo', pagado: 'bien', preparando: 'pedidos', enviado: 'camion', aduana: 'mundo', entregado: 'inicio' };
  const paso = (clave, como, momento) => h('li', { 'data-estado': como, 'aria-current': como === 'ahora' ? 'step' : null },
    h('span.punto', como === 'hecha' ? icono('bien', 20) : como === 'mal' ? icono('cerrar', 20) : como === 'ahora' ? icono(dibujo[clave] || 'alerta', 20) : null),
    h('div', h('strong', estado(clave)), momento && h('span', dia(momento))));
  const normal = ['por_pagar', 'pagado', 'preparando', 'enviado', ...(cuando.aduana || p.estado === 'aduana' ? ['aduana'] : []), 'entregado'];
  const hoy = normal.indexOf(p.estado);
  if (hoy < 0) return h('ol.tiempo', p.pasos.map((x, k) => paso(x.estado, k < p.pasos.length - 1 ? 'hecha' : ['cancelado', 'vencido', 'perdido'].includes(x.estado) ? 'mal' : 'ahora', x.cuando)));
  const visibles = p.estado === 'por_pagar' ? normal : normal.slice(1);
  return h('ol.tiempo', visibles.map(k => { const j = normal.indexOf(k); return paso(k, j < hoy || (j === hoy && k === 'entregado') ? 'hecha' : j === hoy ? 'ahora' : 'falta', j <= hoy ? cuando[k] : null); }));
}

async function detalle(n) {
  if (!yo) return entrar('/pedidos');
  const p = await api('pedidos/' + n);
  const motivo = h('select', Object.entries(MOTIVOS).map(([k, v]) => h('option', { value: k }, v[i()]))), texto = h('textarea', { maxlength: '500' });
  const fotos = new Map(p.lineas.map(l => [l.v, l.foto]));
  const terminado = ['entregado', 'cancelado', 'reemplazado', 'reembolsado', 'perdido'];
  const abiertos = p.paquetes.filter(q => !terminado.includes(q.estado));
  const porPagar = p.estado === 'por_pagar';
  return [
    h('div.estado-grande', h('p.gris', `${t('pedido')} #${p.numero} · ${dia(p.creado)}`), h('h1', estado(p.estado)),
      !porPagar && abiertos.length > 0 && !['cancelado', 'vencido'].includes(p.estado) && h('p', t('llega', { a: dia(Math.min(...abiertos.map(q => q.llega[0]))), b: dia(Math.max(...abiertos.map(q => q.llega[1]))) }))),
    h('div.dos',
      h('div.columna',
        h('div.tarjeta', linea(p)),
        p.paquetes.map((q, k) => h('div.tarjeta', h('div.fila', h('h3', `${t('paquete')} ${k + 1}`), etiqueta(q.estado)),
          q.articulos.map(x => h('div.articulo', fotos.get(x.v) && h('span.foto.miniatura', h('img', { src: fotos.get(x.v) + '-c.webp', alt: '' })), h('span', `${x.c} × ${x.nombre}`))),
          q.guia && h('div.gris', `${t('seguimiento')}: `, h('strong', q.guia))))),
      h('div.columna.lado',
        h('details.tarjeta', { open: matchMedia('(min-width:900px)').matches }, h('summary', h('span', `${t(porPagar ? 'total' : 'totalCorto')}: ${dinero(p.desglose.total, p.moneda)}`), icono('abajo')), desglose({ ...p.desglose, moneda: p.moneda }, porPagar ? 'total' : 'totalCorto')),
        p.reembolsado > 0 && h('p.mal-texto', `${t('devuelto')}: ${dinero(p.reembolsado, p.moneda)}`),
        p.devolucion && h('p', `${t('devolucion')}: ${estado(p.devolucion.estado)}`),
        porPagar && barraTotal(p.desglose.total, p.moneda, btn(t('pagarAhora'), () => { sessionStorage.setItem('ge-pago', JSON.stringify({ sesion: p.sesion, numero: p.numero, total: p.desglose.total, moneda: p.moneda })); ir('/pasarela/' + p.sesion); }, 'principal.ancho')),
        p.puedeDevolver && h('details.tarjeta', h('summary', h('span', t('pedirDev')), icono('abajo')), h('div.columna', h('label.campo', t('motivo'), motivo), h('label.campo', t('detalle'), texto), btn(t('pedirDev'), async () => { await api(`pedidos/${n}/devolver`, { motivo: motivo.value, detalle: texto.value }); pintar(); }, 'principal'))),
        p.puedeCancelar && doble(t('cancelar'), async () => { const r = await api(`pedidos/${n}/cancelar`, {}); nota(t(r.cancelado ? 'cancelado' : 'parcial')); pintar(); })))];
}
const doble = (texto, accion) => { let listo = false; return btn(texto, async b => { if (!listo) { listo = true; b.textContent = t('seguro'); b.classList.add('fallo'); return; } await accion(); }, 'plano'); };

function legal(k) {
  const [titulo, partes] = LEGAL[k][i()];
  return [h('div', h('h1', titulo), k !== 'creditos' && h('p.etiqueta', i() ? 'Draft pending legal review' : 'Borrador pendiente de revisión legal')), h('div.lectura.columna', partes.map(([x, y]) => h('section', h('h2', x), h('p', y))))];
}

/* ───── Qué pantalla toca ───── */
const esqueleto = r => r === '/pedidos' || r.startsWith('/pedidos/') || r === '/carrito' || r === '/pagar'
  ? [h('div.esq.alto-2.corto'), h('div.esq.alto-3'), h('div.esq.alto-3'), h('div.esq.alto-2')] : null;
const ANGOSTAS = /^\/(entrar|cuenta$|pedidos$|pasarela|legal)/;
let turno = 0, pintada = '', sesion;
async function pintar() {
  const r = location.pathname, mio = ++turno, nueva = r !== pintada; let x;
  const clase = 'main' + (ANGOSTAS.test(r) && !(r === '/cuenta' && yo?.favoritos.length) ? '.angosto' : '');
  if (nueva && esqueleto(r)) { principal = h(clase, { 'aria-busy': 'true' }, esqueleto(r)); marco(); }
  if (r !== '/' && r !== '/buscar') await sesion; // la portada no necesita saber quién eres para mostrarse
  if (mio !== turno) return;
  try {
    let m;
    x = r === '/' ? inicio() : r === '/buscar' ? buscar() : (m = /^\/p\/([\w-]+)$/.exec(r)) ? producto(m[1]) : r === '/carrito' ? await verCarrito() : r === '/pagar' ? await pagarPagina()
      : (m = /^\/pasarela\/([\w-]+)$/.exec(r)) ? pasarela(m[1]) : r === '/entrar' ? entrar() : r === '/pedidos' ? await pedidos() : (m = /^\/pedidos\/(\d+)$/.exec(r)) ? await detalle(m[1])
        : r === '/cuenta' || r === '/favoritos' ? cuenta() : (m = /^\/legal\/(terminos|privacidad|devoluciones|creditos)$/.exec(r)) ? legal(m[1]) : [vacio('alerta', t('noExiste'), '', irBoton(t('seguir'), '/', 'principal'))];
  } catch (e) {
    x = [vacio('alerta', textoError(e), '', e.codigo === 'SUPERA_TOPE' && btn(t('quitar'), () => { ponerCarrito([]); ir('/'); }), irBoton(t('seguir'), '/', 'principal'))];
  }
  if (mio !== turno) return;
  pintada = r; principal = h(clase + (nueva ? '.entra' : ''), x); marco();
}

addEventListener('popstate', pintar);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (location.pathname === '/cuenta') pintar(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
try { sesion = api('yo').then(u => { yo = u; }, () => {}); await cargarTienda(leer('pais', '')); await pintar(); }
catch { app.replaceChildren(h('main', vacio('alerta', 'No hay conexión. Intenta de nuevo.', '', h('button.btn.principal', { type: 'button', onclick: () => location.reload() }, 'Reintentar')))); }
