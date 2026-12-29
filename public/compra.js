// Carrito y pago en 3 pasos: dirección, entrega y confirmación.
import { h, api, nota, icono } from '/comun.js';
import { E, t, par, a, ir, btn, irBoton, dinero, dia, leer, guardar, foto, vacio, migas, ponerCarrito, alCarrito, textoError, formulario, recordar, olvidar, pieLegal } from '/base.js';
import { T } from '/textos.js';
import { camposDireccion, dirigida } from '/direccion.js';

export function desglose(q, rotulo = 'total') {
  const f = (k, v, clase = '') => h('div.fila' + clase, h('span', k), h('span', v));
  return h('div.desglose', f(t('productos'), dinero(q.productos, q.moneda)), q.descuento > 0 && f(t('descuento'), '−' + dinero(q.descuento, q.moneda), '.ahorro'), f(t('envio'), dinero(q.envio, q.moneda)), q.aduana > 0 && f(t('aduana'), dinero(q.aduana, q.moneda)),
    q.impuesto > 0 && f(q.impuestoNombre || E.tienda.pais.impuesto, dinero(q.impuesto, q.moneda)), f(t('comision'), dinero(q.comision, q.moneda)),
    h('div.fila.total', h('span', t(rotulo)), h('span', dinero(q.total, q.moneda))));
}
// El total se recuerda un minuto entre un paso y otro. Al confirmar, el servidor lo vuelve a calcular siempre.
const cotizar = (entrega = 'normal') => { const d = { pais: E.tienda.pais.codigo, lineas: E.carrito, entregas: true, entrega }; return recordar('cotizar' + JSON.stringify(d), () => api('cotizar', d)); };
export const barraTotal = (total, moneda, accion) => h('div.accion', h('span.cifra', h('strong', dinero(total, moneda)), h('span', t('totalCorto'))), accion);
const llegada = q => h('ul.datos', h('li', icono('camion'), h('div', h('strong', t('llega', { a: dia(q.llega[0]), b: dia(q.llega[1]) })), q.paquetes.length > 1 && h('span.gris', t('paquetes', { n: q.paquetes.length })))));

/* ───── Carrito ───── */
const despues = () => leer('despues', []);
export async function verCarrito() {
  const apartados = despues(), seccionDespues = apartados.length > 0 && h('section.columna', { id: 'despues' }, h('h2', t('guardadoDespues')), apartados.map(l => h('div.linea', a('a', '/p/' + l.p, foto(l.foto, l.nombre)),
    h('div.detalle', h('div', h('h3', l.nombre), h('div.gris', l.variante)), h('div.botones', btn(t('alCarrito'), () => { guardar('despues', despues().filter(x => x.v !== l.v)); alCarrito(l.v, l.c); E.pintar(); }),
      btn(icono('basura'), () => { guardar('despues', despues().filter(x => x.v !== l.v)); E.pintar(); }, 'plano.cuadro', { 'aria-label': `${t('quitar')} ${l.nombre}` }))))));
  const nada = () => [migas([t('carrito')]), h('h1', t('carrito')), vacio('carrito', t('vacio'), t('vacioAyuda'), irBoton(t('seguir'), '/', 'principal')), seccionDespues, pieLegal()];
  if (!E.carrito.length) return nada();
  let q, tope = null;
  try { q = await cotizar(); } catch (x) { if (x.codigo !== 'SUPERA_TOPE') throw x; tope = x.datos; q = { ...tope, quitar: tope.quitar }; }
  if (!E.carrito.length) return nada();
  const poner = c => { ponerCarrito(c); return E.pintar(); };
  const cambiar = (v, c) => poner(E.carrito.map(l => l.v === v ? { ...l, c: Math.min(10, Math.max(0, c)) } : l).filter(l => l.c > 0));
  const apartar = l => { guardar('despues', [{ v: l.v, c: l.c || 1, p: l.p, foto: l.foto, nombre: l.nombre, variante: l.variante }, ...despues().filter(x => x.v !== l.v)].slice(0, 30)); return cambiar(l.v, 0); };
  const quitados = q.quitar.map(x => h('div.alerta', icono('alerta'), h('div.columna', h('span', `${x.nombre ? `${x.nombre} · ${x.variante}: ` : ''}${par(T[x.porque] || T.NO_DISPONIBLE)}`), h('div.botones', btn(t('quitar'), () => cambiar(x.v, 0)), x.p && btn(t('guardarDespues'), () => apartar(x))))));
  const lineas = q.lineas.map(l => h('div.linea', a('a', '/p/' + l.p, foto(l.foto, l.nombre, { loading: 'eager' })),
    h('div.detalle', h('div', h('h3', l.nombre), h('div.gris', l.variante), l.oferta && h('b.rebaja', `−${l.oferta.pct}%`)),
      h('div.fila', h('div.cantidad', btn(icono('menos', 20), () => cambiar(l.v, l.c - 1), '', { 'aria-label': `${t('menosUno')}: ${l.nombre}` }), h('output', String(l.c)), btn(icono('mas', 20), () => cambiar(l.v, l.c + 1), '', { 'aria-label': `${t('masUno')}: ${l.nombre}`, disabled: l.c >= 10 })),
        btn(icono('basura'), () => cambiar(l.v, 0), 'plano.cuadro', { 'aria-label': `${t('quitar')} ${l.nombre}` })),
      btn(t('guardarDespues'), () => apartar(l), 'plano.enlace-btn'))));
  return [migas([t('carrito')]), h('h1', t('carrito')),
    tope && h('div.alerta', { role: 'alert' }, icono('alerta'), h('div', h('strong', t('topeT')), h('p', t('topeA', { a: dinero(tope.productos, tope.moneda), b: dinero(tope.limite, tope.moneda) })))),
    h('div.dos', h('div.columna', quitados, lineas, seccionDespues),
      h('div.columna.lado', q.lineas.length > 0 && !tope && [h('div.tarjeta', desglose(q)), llegada(q), !E.yo && h('p.gris', t('sinCuenta')),
        !q.quitar.length && barraTotal(q.total, q.moneda, irBoton(t('pagar'), '/pagar', 'principal.ancho'))])), pieLegal()];
}

/* ───── Pago ───── */
// Lo escrito vive en esta pestaña: si se recarga o se cae la señal, sigue ahí; al cerrar la ventana se borra
const BORRADOR = 'ge-borrador';
const borrador = () => { try { return JSON.parse(sessionStorage.getItem(BORRADOR)) || {}; } catch { return {}; } };
const anotarBorrador = x => { try { sessionStorage.setItem(BORRADOR, JSON.stringify({ ...borrador(), ...x })); } catch { /* se sigue sin guardar */ } };
const PASOS = ['direccion', 'entrega', 'confirmar'];
const etapas = n => [h('p.gris.paso-n', t('pasoN', { n: n + 1 })), h('ol.etapas', ['pasoDir', 'pasoEntrega', 'pasoConfirmar'].map((k, j) => h('li', { 'data-estado': j < n ? 'hecha' : null, 'aria-current': j === n ? 'step' : null }, j < n ? a('a', '/pagar?paso=' + PASOS[j], t(k)) : t(k))))];
const resumen = (q, ...mas) => h('div.columna.lado', h('details.tarjeta', { open: matchMedia('(min-width:900px)').matches }, h('summary', h('span', t('verDetalle')), icono('abajo')), desglose(q)), ...mas);

export async function pagarPagina() {
  if (!E.carrito.length) return verCarrito();
  const d = borrador(), listo = d.direccion && d.pais === E.tienda.pais.codigo, pedido = new URLSearchParams(location.search).get('paso');
  const paso = listo && PASOS.includes(pedido) ? pedido : 'direccion';
  let q; try { q = await cotizar(d.entrega); } catch (x) { if (x.codigo === 'SUPERA_TOPE') return verCarrito(); throw x; }
  if (q.quitar.length) return verCarrito();
  return { direccion: pasoDireccion, entrega: pasoEntrega, confirmar: pasoConfirmar }[paso](q, d);
}

async function pasoDireccion(q, d) {
  const pais = E.tienda.pais, deCuenta = E.yo && !E.yo.invitado;
  const libreta = deCuenta ? (await api('direcciones').catch(() => [])).filter(x => x.pais === pais.codigo) : [];
  const previa = d.pais === pais.codigo && d.direccion ? d.direccion : { nombre: deCuenta ? E.yo.nombre : '', ...(d.escrito || {}) };
  const enviar = h('button.btn.principal.ancho', { type: 'submit', form: 'envio' }, t('irEntrega'));
  const seguir = async (direccion, correo, guardarla) => { await api('direcciones/revisar', { pais: pais.codigo, direccion, ...(correo !== undefined ? { correo } : {}) }); anotarBorrador({ pais: pais.codigo, direccion, correo, guardar: guardarla }); ir('/pagar?paso=entrega'); };
  const forma = formulario({ id: 'envio', oninput: e => { const { correo, guardar: _, ...escrito } = Object.fromEntries(new FormData(e.currentTarget)); anotarBorrador({ escrito, ...(correo !== undefined ? { correo } : {}) }); } }, enviar,
    ({ correo, guardar: g, ...direccion }) => seguir(direccion, correo, g === 'si'),
    camposDireccion(previa, deCuenta ? [] : [h('label.campo.todo-ancho', t('correoPara'), h('input', { name: 'correo', type: 'email', required: true, autocomplete: 'email', value: d.correo || E.yo?.correo || '' }))]),
    deCuenta && h('label.casilla', h('input', { type: 'checkbox', name: 'guardar', value: 'si', checked: true }), t('guardarDir')));
  const otra = libreta.length ? h('details.tarjeta', { open: false }, h('summary', h('span', t('otraDir')), icono('abajo')), forma) : forma;
  if (libreta.length) { enviar.hidden = true; otra.addEventListener('toggle', () => { enviar.hidden = !otra.open; }); }
  return [etapas(0), h('h1', t('direccion')), !E.yo && h('p.gris', t('sinCuenta') + ' ', a('a.enlace', '/entrar?sigue=/pagar', t('entrar'))),
    h('div.dos', h('div.columna', libreta.length > 0 && h('div.columna', h('h2', t('tusDirecciones')), libreta.map(({ id: _, pais: __, ...x }) => btn([icono('lugar'), dirigida(x), icono('derecha', 20)], () => seguir(x, undefined, false), 'elegir'))), otra),
      resumen(q, barraTotal(q.total, q.moneda, enviar)))];
}

function pasoEntrega(q, d) {
  let elegida = q.entregas.some(x => x.id === d.entrega) ? d.entrega : 'normal';
  const ops = q.entregas.map(x => h('label.elegir.btn', h('input', { type: 'radio', name: 'entrega', value: x.id, checked: x.id === elegida, onchange: () => { elegida = x.id; anotarBorrador({ entrega: x.id }); E.pintar(); } }),
    h('span.columna-corta', h('strong', t(x.id)), h('span', t('llega', { a: dia(x.llega[0]), b: dia(x.llega[1]) })), h('span.gris', x.paquetes === 1 ? t('unPaquete') : t('nPaquetes', { n: x.paquetes }))), h('strong', dinero(x.total, q.moneda))));
  return [etapas(1), h('h1', t('comoLlega')), h('div.dos', h('div.columna', { role: 'radiogroup', 'aria-label': t('comoLlega') }, ops),
    resumen(q, barraTotal(q.total, q.moneda, btn(t('irConfirmar'), () => { anotarBorrador({ entrega: elegida }); ir('/pagar?paso=confirmar'); }, 'principal.ancho')), a('a.enlace', '/pagar?paso=direccion', t('volverPaso'))))];
}

function pasoConfirmar(q, d) {
  import('/pedidos.js').catch(() => {}); // la pantalla que sigue, lista desde ya
  // La misma clave viaja si se toca dos veces o se corta la señal: así no salen dos pedidos
  const huella = JSON.stringify([d.pais, E.carrito]); let intento = leer('intento', null);
  if (intento?.huella !== huella) { intento = { huella, clave: crypto.randomUUID() }; guardar('intento', intento); }
  let resultado = 'aprobado';
  const simular = [['aprobado', 'simAprobado'], ['rechazado', 'simRechazado']].map(([k, v]) => h('label.casilla', h('input', { type: 'radio', name: 'simular', checked: k === resultado, onchange: () => { resultado = k; } }), t(v)));
  const confirmar = async () => {
    let r;
    try { r = await api('pedidos', { clave: intento.clave, pais: d.pais, lineas: E.carrito, totalVisto: q.total, direccion: d.direccion, entrega: d.entrega || 'normal', guardar: !!d.guardar, ...(d.correo !== undefined ? { correo: d.correo } : {}) }); }
    catch (x) {
      if (x.datos?.campo) { nota(textoError(x), true); return ir('/pagar?paso=direccion'); }
      if (x.codigo === 'CAMBIO') { olvidar(); nota(textoError(x), true); return E.pintar(); }
      throw x;
    }
    // El pedido ya existe: el carrito y el borrador se vacían. Si el pago falla, se paga desde el pedido.
    localStorage.removeItem('ge-intento'); sessionStorage.removeItem(BORRADOR); ponerCarrito([]);
    const yo = E.yo ? null : api('yo').then(u => { E.yo = u; }, () => { /* se pide al abrir el pedido */ });
    let pago = null; if (r.sesion) try { pago = await api('demo/pagar', { sesion: r.sesion, resultado }); } catch { pago = { rechazado: true }; }
    await yo; history.replaceState(null, '', '/pedidos'); ir(`/pedidos/${r.numero}?${pago?.rechazado ? 'pago=no' : 'listo=1'}`);
  };
  const bloque = (titulo, paso, ...hijos) => h('section.tarjeta', h('div.fila', h('h2', titulo), paso && a('a.enlace', paso, t('cambiar'))), ...hijos);
  return [etapas(2), h('h1', t('revisa')), h('div.dos', h('div.columna',
    bloque(t('seEnviaA'), '/pagar?paso=direccion', dirigida(d.direccion), (d.correo || E.yo?.correo) && h('p.gris', d.correo || E.yo.correo)),
    bloque(t('entrega'), '/pagar?paso=entrega', llegada(q)),
    bloque(t('tusProductos'), '/carrito', q.lineas.map(l => h('div.articulo', h('span.foto.miniatura', h('img', { src: l.foto + '-c.webp', alt: '' })), h('span', `${l.c} × ${l.nombre} · ${l.variante}`)))),
    bloque(t('pagoPrueba'), null, h('p.gris', t('pagoPruebaT')), h('div', { role: 'radiogroup', 'aria-label': t('pagoPrueba') }, simular))),
    h('div.columna.lado', h('div.tarjeta', desglose(q)), barraTotal(q.total, q.moneda, btn(t('confirmarPedido'), confirmar, 'principal.ancho')), a('a.enlace', '/pagar?paso=entrega', t('volverPaso'))))];
}

// Para pagar después un pedido que quedó pendiente
export function pasarela(sesion) {
  let pago = null; try { pago = JSON.parse(sessionStorage.getItem('ge-pago')); } catch { /* sin total guardado */ }
  if (pago?.sesion !== sesion) pago = null;
  const rechazado = h('div.alerta', { role: 'alert', hidden: true }, icono('alerta'), h('span', t('rechazado')));
  const pagar = async resultado => { const r = await api('demo/pagar', { sesion, resultado }); rechazado.hidden = !r.rechazado; if (r.rechazado) return; nota(t('pagado')); ir('/pedidos/' + r.numero); };
  return [migas([t('pedidos'), '/pedidos'], [t('pasarela')]), h('h1', t('pasarela')),
    h('div.tarjeta.suave', icono('escudo', 32), h('p', t('pasarelaT')), pago && h('div.fila', h('span', t('total')), h('strong.precio', dinero(pago.total, pago.moneda)))),
    rechazado,
    btn(t('aprobar'), () => pagar('aprobado'), 'principal'), btn(t('rechazar'), () => pagar('rechazado'))];
}
