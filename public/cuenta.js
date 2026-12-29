// Todo lo del cliente en un solo lugar: pedidos, comprar otra vez, direcciones, devoluciones, avisos, guardados y ayuda.
import { h, api, nota, icono } from '/comun.js';
import { E, t, i, par, a, ir, btn, irBoton, dia, vacio, migas, tira, ficha, traer, guardados, entroCuenta, etiqueta, foto, doble, formulario, pieLegal } from '/base.js';
import { encabezado } from '/formas.js';
import { MOTIVOS, PREGUNTAS } from '/textos.js';
import { camposDireccion, dirigida } from '/direccion.js';

const campo = (nombre, texto, tipo, auto, extra = {}) => h('label.campo', texto, h('input', { name: nombre, type: tipo, required: true, autocomplete: auto, ...extra }));
const enviarBtn = texto => h('button.btn.principal.ancho', { type: 'submit' }, texto);

/* ───── Entrar, crear cuenta o encontrar un pedido sin cuenta ───── */
let modo = 'entrar';
export function entrar(sigue) {
  sigue ||= new URLSearchParams(location.search).get('sigue') || '/cuenta';
  if (!/^\/(cuenta|pagar|avisos|devoluciones|direcciones|pedidos(\/\d+)?|p\/[a-z0-9-]+|rastreo\/[A-Za-z0-9]+)$/.test(sigue)) sigue = '/cuenta';
  const caja = h('div.columna');
  const poner = () => {
    const nuevo = modo === 'crear', enviar = enviarBtn(t(nuevo ? 'crear' : 'entrar'));
    const pestana = k => h('button', { type: 'button', role: 'tab', 'aria-selected': String(modo === k), onclick: () => { modo = k; poner(); } }, t(k));
    caja.replaceChildren(h('div.pestanas', { role: 'tablist' }, pestana('entrar'), pestana('crear')),
      formulario({ 'data-modo': modo }, enviar, async d => { await entroCuenta(await api(nuevo ? 'registro' : 'entrar', d)); ir(sigue); },
        nuevo && campo('nombre', t('nombre'), 'text', 'name', { minlength: '2' }), campo('correo', t('correo'), 'email', 'email'), campo('clave', t('clave'), 'password', nuevo ? 'new-password' : 'current-password', { minlength: '8' }), enviar),
      h('p.gris', t('separada')));
  };
  poner();
  return [encabezado('cuenta', h('h1', t('tuCuenta')), migas([t('cuenta')])), caja, a('a.btn.ancho', '/encontrar', icono('buscar', 20), t('encontrar'))];
}
export function encontrar() {
  const enviar = enviarBtn(t('verMiPedido'));
  return [encabezado('pedidos', h('h1', t('encontrar')), migas([t('cuenta'), '/cuenta'], [t('encontrar')])),
    formulario({}, enviar, async d => { const r = await api('pedidos/encontrar', d); E.yo = await api('yo'); E.avisosYa(); ir('/pedidos/' + r.numero); },
      campo('numero', t('numeroPedido'), 'text', 'off', { inputmode: 'numeric' }), campo('codigo', t('codigoPedido'), 'text', 'off', { autocapitalize: 'characters', maxlength: '12' }), enviar), pieLegal()];
}
// Un invitado pone una contraseña y sus pedidos quedan en su cuenta
export function crearClave() {
  const enviar = enviarBtn(t('crear'));
  return h('details.tarjeta', h('summary', h('span', t('creaClave')), icono('abajo')), h('p.gris', t('creaClaveT')),
    formulario({}, enviar, async d => { await entroCuenta(await api('registro', { ...d, correo: E.yo.correo, nombre: E.yo.nombre })); nota(t('tuCuenta')); E.pintar(); }, h('p', E.yo.correo), campo('clave', t('clave'), 'password', 'new-password', { minlength: '8' }), enviar));
}

/* ───── Cuenta ───── */
const enlace = (dibujo, texto, ruta) => h('li', a('a', ruta, icono(dibujo), h('span', texto), icono('derecha', 20)));
const fila = (dibujo, texto, accion, extra = {}) => h('li', btn([icono(dibujo), h('span', texto)], accion, 'fila-menu', extra));
function filaInstalar(instalar) {
  if (matchMedia('(display-mode: standalone)').matches) return null;
  if (instalar) return fila('telefono', t('instalar'), async () => { await instalar.prompt(); E.pintar(); });
  return /iphone|ipad/i.test(navigator.userAgent) ? h('li', h('p.nota-menu', icono('telefono'), t('instalarIOS'))) : null;
}
const menuAyuda = instalar => h('section.columna', h('h2', t('ayudaT')), h('ul.menu', enlace('ayuda', t('ayuda'), '/ayuda'), enlace('mensaje', t('contacto'), '/contacto'), enlace('camion', t('enviosCostos'), '/legal/envios'), filaInstalar(instalar)));
export async function cuenta(instalar) {
  if (!E.yo) return [...entrar('/cuenta'), h('ul.menu', enlace('corazon', t('favoritos'), '/favoritos')), menuAyuda(instalar), pieLegal()];
  const otra = await traer('comprado').catch(() => []);
  const salir = async () => { E.yo = null; E.avisos = []; sessionStorage.removeItem('ge-borrador'); ir('/'); };
  return [encabezado('cuenta', h('h1', E.yo.invitado ? t('invitado') : t('hola', { n: E.yo.nombre.split(' ')[0] })), migas([t('cuenta')]), E.yo.correo),
    E.yo.invitado && crearClave(),
    h('section.columna', h('h2', t('comprarYVer')), h('ul.menu', enlace('pedidos', t('pedidos'), '/pedidos'), enlace('volver', t('devoluciones'), '/devoluciones'), enlace('corazon', t('favoritos'), '/favoritos'), enlace('campana', t('avisos'), '/avisos'))),
    h('section.columna', { id: 'otra-vez' }, h('h2', t('comprarOtra')), otra.length ? tira(otra) : h('p.gris', t('comprarOtraVacio'))),
    menuAyuda(instalar),
    h('section.columna', h('h2', t('tusDatos')), h('ul.menu', enlace('lugar', t('direcciones'), '/direcciones'), fila('salir', t('salir'), async () => { await api('salir', {}); await salir(); }),
      h('li', doble([icono('basura'), h('span', t('borrar'))], async () => { await api('borrar-cuenta', { confirmo: true }); await salir(); }, 'fila-menu')))),
    h('p.gris', t('separada')), pieLegal()];
}
export async function favoritos() {
  const ids = guardados(), l = ids.length ? await traer('fichas', { ids: ids.slice(0, 60).join(',') }) : [];
  return [encabezado('favoritos', h('h1', t('favoritos')), migas([t('cuenta'), '/cuenta'], [t('favoritos')])), l.length ? h('div.rejilla', l.map(p => ficha(p))) : vacio('corazon', t('favoritos'), t('favVacio'), irBoton(t('seguir'), '/', 'principal')), pieLegal()];
}

/* ───── Direcciones ───── */
export async function direcciones() {
  const todas = await api('direcciones'), aqui = E.tienda.pais.codigo, caja = h('div.columna');
  const editar = x => {
    const { id, pais: _, ...datos } = x || {}, enviar = enviarBtn(t('guardarCambios'));
    caja.replaceChildren(h('div.tarjeta', h('h2', t(x ? 'editar' : 'nuevaDir')), formulario({ id: 'direccion' }, enviar, async direccion => { await api('direcciones', { pais: aqui, direccion, id }); nota(t('dirGuardada')); E.pintar(); }, camposDireccion(x ? datos : { nombre: E.yo.invitado ? '' : E.yo.nombre }), enviar)));
    caja.scrollIntoView({ block: 'start', behavior: 'smooth' }); caja.querySelector('input').focus({ preventScroll: true });
  };
  return [encabezado('direcciones', h('h1', t('direcciones')), migas([t('cuenta'), '/cuenta'], [t('direcciones')])),
    todas.length ? todas.map(x => h('div.tarjeta', dirigida(x), h('div.botones', x.pais === aqui && btn(t('editar'), () => editar(x)), doble(t('quitar'), async () => { await api(`direcciones/${x.id}/quitar`, {}); E.pintar(); })))) : h('p.gris', t('sinDirecciones')),
    btn([icono('mas', 20), t('nuevaDir')], () => editar(null), todas.length ? '' : 'principal'), caja, pieLegal()];
}

/* ───── Devoluciones ───── */
export function formDevolucion(p) {
  const enviar = enviarBtn(t('pedirDev'));
  return formulario({}, enviar, async d => { await api(`pedidos/${p.numero}/devolver`, d); document.activeElement?.blur(); nota(t('devPedidaOk')); await E.pintar(); },
    p.devolverHasta && h('p.gris', t('devolverHasta', { d: dia(p.devolverHasta) })), h('label.campo', t('motivo'), h('select', { name: 'motivo' }, Object.entries(MOTIVOS).map(([k, v]) => h('option', { value: k }, v[i()])))), h('label.campo', t('detalle'), h('textarea', { name: 'detalle', maxlength: '500' })), enviar);
}
export async function devoluciones() {
  const l = await api('pedidos'), hechas = l.filter(p => p.devolucion), pueden = l.filter(p => p.puedeDevolver);
  const fotos = p => h('div.miniaturas', p.lineas.filter(x => x.foto).slice(0, 5).map(x => foto(x.foto, x.nombre)));
  return [encabezado('devoluciones', h('h1', t('devoluciones')), migas([t('cuenta'), '/cuenta'], [t('devoluciones')])),
    pueden.length > 0 && h('section.columna', h('h2', t('seDevuelve')), pueden.map(p => h('details.tarjeta', h('summary', h('span.columna-corta', h('strong', `${t('pedido')} #${p.numero}`), fotos(p)), icono('abajo')), formDevolucion(p)))),
    hechas.length > 0 && h('section.columna', h('h2', t('enProceso')), hechas.map(p => a('a.tarjeta', '/pedidos/' + p.numero, h('div.fila', h('strong', `${t('pedido')} #${p.numero}`), etiqueta(p.devolucion.estado)), fotos(p)))),
    !pueden.length && !hechas.length && vacio('volver', t('sinDevolver'), t('sinDevolverT'), irBoton(t('pedidos'), '/pedidos', 'principal')),
    a('a.enlace', '/legal/devoluciones', t('politicaDev')), pieLegal()];
}

/* ───── Ayuda y contacto ───── */
export function ayuda() {
  const n = new URLSearchParams(location.search).get('pedido'), hay = /^\d+$/.test(n || '');
  return [encabezado('ayuda', h('h1', hay ? t('ayudaPedido', { n }) : t('ayuda')), hay ? migas([t('pedidos'), '/pedidos'], [`#${n}`, '/pedidos/' + n], [t('ayuda')]) : migas([t('ayuda')])),
    h('div.columna', PREGUNTAS.map(([q, r]) => h('details.tarjeta', h('summary', h('span', par(q)), icono('abajo')), h('p', par(r))))),
    irBoton(t('contacto'), '/contacto', 'principal'), irBoton(hay ? t('verPedido') : t('pedidos'), hay ? '/pedidos/' + n : '/pedidos'), pieLegal()];
}
export function contacto() {
  const c = E.tienda.contacto, enviar = enviarBtn(t('enviarMensaje')), dato = (dibujo, titulo, valor, href) => valor && h('li', icono(dibujo), h('div', h('strong', titulo), href ? h('a.enlace', { href, ...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {}) }, valor) : h('span', valor)));
  const hay = c.correo || c.whatsapp;
  return [encabezado('contacto', h('h1', t('contacto')), migas([t('contacto')])),
    hay ? h('ul.datos.tarjeta', dato('mensaje', t('correo'), c.correo, 'mailto:' + c.correo), dato('telefono', t('whatsapp'), c.whatsapp, 'https://wa.me/' + (c.whatsapp || '').replace(/\D/g, '')), dato('reloj', t('horario'), c.horario), dato('lugar', t('direccionTienda'), c.direccion)) : h('p.gris', t('sinContacto')),
    h('h2', t('escribenos')), formulario({}, enviar, async (d, f) => { await api('contacto', d); f.reset(); nota(t('mensajeOk')); }, campo('correo', t('tuCorreo'), 'email', 'email', { value: E.yo?.correo || '' }), h('label.campo', t('tuMensaje'), h('textarea', { name: 'texto', required: true, minlength: '10', maxlength: '1000' })), enviar), pieLegal()];
}
