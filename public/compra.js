// Carrito y pago en 3 pasos: dirección, entrega y confirmación.
import { h, api, nota, icono, imagen } from '/comun.js';
import { E, t, par, a, ir, btn, irBoton, dinero, dia, leer, guardar, foto, vacio, migas, ponerCarrito, alCarrito, textoError, formulario, recordar, olvidar, pieLegal, traer, ficha, quieto, error, plata } from '/base.js';
import { formas, canasta, sello } from '/formas.js';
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
export const barraTotal = (total, moneda, accion) => h('div.accion', h('span.cifra', h('strong', plata(total, moneda)), h('span', t('totalCorto'))), accion);
const llegada = q => h('ul.datos', h('li', sello(24), h('div', h('strong', t('llega', { a: dia(q.llega[0]), b: dia(q.llega[1]) })), q.paquetes.length > 1 && h('span.gris', t('paquetes', { n: q.paquetes.length })))));

/* ───── Carrito ───── */
const despues = () => leer('despues', []);
// Suma de comprar cada cosa suelta y sin oferta. Lo que baja de ahí es ahorro de verdad.
function ahorroReal(q, fichas) {
  let sueltos = 0, conOferta = 0;
  for (const l of q.lineas) { const v = fichas.get(l.p)?.variantes.find(x => x.id === l.v); if (!v) return null; sueltos += (v.antes || v.total) * l.c; conOferta += v.total * l.c; }
  const todo = sueltos - q.total, juntos = conOferta - q.total;
  return todo > 0 ? { todo, juntos: Math.max(0, juntos) } : null;
}
// Hasta 4 cosas de menos de US$10, empezando por las categorías que ya lleva
async function sugerencias(titulo, valores, quitar = []) {
  const r = await traer('catalogo', { ...valores, cuantos: 24 }).catch(() => null), l = r?.productos.filter(p => !p.agotado && !quitar.includes(p.id)).slice(0, 4) || [];
  return l.length > 0 && h('section.seccion.sugeridos', h('h2', titulo), h('div.rejilla.pareja.de-cuatro', l.map(p => ficha(p))));
}
export async function verCarrito() {
  const aparte = h('div'), apartados = despues();
  if (apartados.length) aparte.append(h('section.columna.despues', { id: 'despues' }, h('h2', t('guardadoDespues')), h('div.apartados', apartados.map(l => h('div.apartado', a('a', '/p/' + l.p, foto(l.foto, l.nombre)),
    h('div.detalle', h('h3', l.nombre), h('span.gris', l.variante), h('div.botones', btn(t('alCarrito'), () => { guardar('despues', despues().filter(x => x.v !== l.v)); alCarrito(l.v, l.c); E.pintar(); }),
      btn(icono('basura', 20), () => { const era = despues(); guardar('despues', era.filter(x => x.v !== l.v)); E.pintar(); avisarQuitado(l.nombre, () => { guardar('despues', era); E.pintar(); }); }, 'plano.cuadro', { 'aria-label': `${t('quitar')} ${l.nombre}` }))))))));
  const avisarQuitado = (nombre, volver) => { const b = h('button.nota-boton', { type: 'button', onclick: () => { document.getElementById('nota').className = ''; volver(); } }, t('deshacer')); nota(t('quitado', { x: nombre }), false, b, null, 7000); };
  const nada = async () => [h('section.carro-vacio', { 'data-tema': 'mercado' }, canasta(), h('h1', t('vacioT')), h('p', t('vacioA')), irBoton(t('seguir'), '/', 'principal')), aparte.firstChild,
    await sugerencias(t('paraEmpezar'), { oferta: 1 }), pieLegal()];
  if (!E.carrito.length) return nada();
  let q, tope = null;
  try { q = await cotizar(); } catch (x) { if (x.codigo !== 'SUPERA_TOPE') throw x; tope = x.datos; q = { ...tope, quitar: tope.quitar }; }
  if (!E.carrito.length) return nada();
  const ids = [...new Set(q.lineas.map(l => l.p))], fichas = new Map((ids.length ? await traer('fichas', { ids: ids.join(','), variantes: 1 }).catch(() => []) : []).map(x => [x.id, x]));
  const poner = c => { ponerCarrito(c); return E.pintar(); };
  const cambiar = (v, c) => poner(E.carrito.map(l => l.v === v ? { ...l, c: Math.min(10, Math.max(1, c)) } : l));
  // Quitar se puede deshacer: vuelve a su mismo lugar con su misma cantidad
  const sacar = async (l, b) => {
    const era = E.carrito, caja = b?.closest('.linea,.alerta');
    if (caja && !quieto()) await caja.animate([{ opacity: 1, height: caja.offsetHeight + 'px' }, { opacity: 0, height: 0, paddingBlock: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
    await poner(era.filter(x => x.v !== l.v)); avisarQuitado(l.nombre || '', () => poner(era));
  };
  const apartar = l => { guardar('despues', [{ v: l.v, c: l.c || 1, p: l.p, foto: l.foto, nombre: l.nombre, variante: l.variante }, ...despues().filter(x => x.v !== l.v)].slice(0, 30)); nota(t('apartado', { x: l.nombre })); return poner(E.carrito.filter(x => x.v !== l.v)); };
  // Otra talla o color: si esa ya estaba en el carrito, se juntan
  const otraOpcion = (l, v) => { const c = []; for (const x of E.carrito.map(y => y.v === l.v ? { ...y, v } : y)) { const ya = c.find(y => y.v === x.v); if (ya) ya.c = Math.min(10, ya.c + x.c); else c.push(x); } return poner(c); };
  const quitados = q.quitar.map(x => h('div.alerta', icono('alerta'), h('div.columna', h('span', `${x.nombre ? `${x.nombre} · ${x.variante}: ` : ''}${par(T[x.porque] || T.NO_DISPONIBLE)}`), h('div.botones', btn(t('quitar'), b => sacar(x, b)), x.p && btn(t('guardarDespues'), () => apartar(x))))));
  const lineas = q.lineas.map(l => {
    const f = fichas.get(l.p), v = f?.variantes.find(x => x.id === l.v), varias = f?.variantes.length > 1;
    return h('article.linea', { 'data-tema': f?.cat || l.cat }, h('div.linea-foto', a('a', '/p/' + l.p, { 'aria-label': l.nombre }, foto(l.foto, '', { loading: 'eager', vista: f?.vista, sizes: '(min-width:900px) 14rem, 38vw' })), l.oferta && h('b.rebaja', `−${l.oferta.pct}%`)),
      h('div.detalle', h('div.linea-nombre', h('h3', l.nombre), v && h('span.precios', h('strong', plata(v.total * l.c)), v.antes && h('s', h('span.oculto', t('antes') + ' '), plata(v.antes * l.c)), l.c > 1 && h('small', t('cUno', { a: plata(v.total) })))),
        varias ? h('label.elige-opcion', h('span', f.eje), h('select', { 'aria-label': `${f.eje}: ${l.nombre}`, onchange: e => otraOpcion(l, +e.target.value).catch(error) }, f.variantes.map(x => h('option', { value: String(x.id), selected: x.id === l.v, disabled: !!x.agotado }, x.agotado ? `${x.nombre} · ${t('agotado')}` : x.nombre)))) : h('span.gris', l.variante),
        h('div.linea-pie', h('div.cantidad', btn(icono('menos', 20), () => cambiar(l.v, l.c - 1), '', { 'aria-label': `${t('menosUno')}: ${l.nombre}`, disabled: l.c <= 1 }), h('output', String(l.c)), btn(icono('mas', 20), () => cambiar(l.v, l.c + 1), '', { 'aria-label': `${t('masUno')}: ${l.nombre}`, disabled: l.c >= 10 })),
          btn(t('guardarDespues'), () => apartar(l), 'plano.enlace-btn'), btn(icono('basura'), b => sacar(l, b), 'plano.cuadro', { 'aria-label': `${t('quitar')} ${l.nombre}` }))));
  });
  const ahorro = !tope && q.lineas.length > 0 && ahorroReal(q, fichas), n = q.lineas.reduce((s, l) => s + l.c, 0);
  return [h('div.titulo-carrito', { 'data-pagina': 'mercado' }, h('h1', t('carrito')), n > 0 && h('span.cartel', t(n === 1 ? 'unProducto' : 'nProductos', { n }))),
    tope && h('div.alerta', { role: 'alert' }, icono('alerta'), h('div', h('strong', t('topeT')), h('p', t('topeA', { a: dinero(tope.productos, tope.moneda), b: dinero(tope.limite, tope.moneda) })))),
    h('div.dos.carro', h('div.columna', quitados, h('div.lineas', lineas)),
      h('div.columna.lado', q.lineas.length > 0 && !tope && [recibo(q, ahorro), !E.yo && h('p.gris', t('sinCuenta')),
        !q.quitar.length && barraTotal(q.total, q.moneda, irBoton(t('pagar'), '/pagar', 'principal.ancho'))])),
    aparte.firstChild,
    await sugerencias(t('completa'), { orden: 'mezcla', precio: 0, gustos: [...new Set(q.lineas.map(l => fichas.get(l.p)?.cat).filter(Boolean))].join(',') }, ids), pieLegal()];
}
// El recibo: cuándo llega, qué incluye y cuánto es, en papel de caja registradora
export function recibo(q, ahorro) {
  return h('div.recibo', { 'data-tema': 'mercado' }, formas('mercado'), h('div.papel',
    h('div.papel-fecha', h('span.sello-flecha', icono('flecha', 24)), h('div', h('strong', t('llega', { a: dia(q.llega[0]), b: dia(q.llega[1]) })), q.paquetes.length > 1 && h('span.gris', t('paquetes', { n: q.paquetes.length })))),
    desglose(q), ahorro && h('p.papel-ahorro', h('strong', t('ahorroTotal', { a: plata(ahorro.todo, q.moneda) })), ahorro.juntos > 0 && h('span', t('ahorroJuntos', { a: plata(ahorro.juntos, q.moneda) })))));
}

/* ───── Pago ───── */
// Lo escrito vive en esta pestaña: si se recarga o se cae la señal, sigue ahí; al cerrar la ventana se borra
const BORRADOR = 'ge-borrador';
const borrador = () => { try { return JSON.parse(sessionStorage.getItem(BORRADOR)) || {}; } catch { return {}; } };
const anotarBorrador = x => { try { sessionStorage.setItem(BORRADOR, JSON.stringify({ ...borrador(), ...x })); } catch { /* se sigue sin guardar */ } };
const PASOS = ['direccion', 'entrega', 'confirmar'];
const etapas = n => [h('p.gris.paso-n', t('pasoN', { n: n + 1 })), h('ol.etapas', ['pasoDir', 'pasoEntrega', 'pasoConfirmar'].map((k, j) => h('li', { 'data-estado': j < n ? 'hecha' : null, 'aria-current': j === n ? 'step' : null }, j < n ? a('a', '/pagar?paso=' + PASOS[j], t(k)) : t(k))))];
const resumen = (q, ...mas) => h('div.columna.lado', h('div.recibo', { 'data-tema': 'mercado' }, formas('mercado'), h('div.papel', h('details', { open: matchMedia('(min-width:900px)').matches }, h('summary', h('span', t('verDetalle')), icono('abajo')), desglose(q)))), ...mas);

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
    bloque(t('tusProductos'), '/carrito', q.lineas.map(l => h('div.articulo', h('span.foto.miniatura', imagen(l.foto)), h('span', `${l.c} × ${l.nombre} · ${l.variante}`)))),
    bloque(t('pagoPrueba'), null, h('p.gris', t('pagoPruebaT')), h('div', { role: 'radiogroup', 'aria-label': t('pagoPrueba') }, simular))),
    h('div.columna.lado', recibo(q), barraTotal(q.total, q.moneda, btn(t('confirmarPedido'), confirmar, 'principal.ancho')), a('a.enlace', '/pagar?paso=entrega', t('volverPaso'))))];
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
