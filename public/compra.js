// Carrito, dirección y pago de prueba.
import { h, api, nota, icono } from '/comun.js';
import { E, t, i, par, a, ir, btn, irBoton, dinero, dia, leer, guardar, foto, vacio, ponerCarrito, textoError, error } from '/base.js';
import { T } from '/textos.js';

export function desglose(q, rotulo = 'total') {
  const f = (k, v, clase = '') => h('div.fila' + clase, h('span', k), h('span', v));
  return h('div.desglose', f(t('productos'), dinero(q.productos, q.moneda)), q.descuento > 0 && f(t('descuento'), '−' + dinero(q.descuento, q.moneda), '.ahorro'), f(t('envio'), dinero(q.envio, q.moneda)), q.aduana > 0 && f(t('aduana'), dinero(q.aduana, q.moneda)),
    q.impuesto > 0 && f(q.impuestoNombre || E.tienda.pais.impuesto, dinero(q.impuesto, q.moneda)), f(t('comision'), dinero(q.comision, q.moneda)),
    h('div.fila.total', h('span', t(rotulo)), h('span', dinero(q.total, q.moneda))));
}
const cotizar = () => api('cotizar', { pais: E.tienda.pais.codigo, lineas: E.carrito });
export const barraTotal = (total, moneda, accion) => h('div.accion', h('span.cifra', h('strong', dinero(total, moneda)), h('span', t('totalCorto'))), accion);
const etapas = n => h('ol.etapas', ['etapaDir', 'etapaPago', 'etapaListo'].map((k, j) => h('li', { 'data-estado': j < n ? 'hecha' : null, 'aria-current': j === n ? 'step' : null }, t(k))));

export async function verCarrito() {
  const nada = () => [h('h1', t('carrito')), vacio('carrito', t('vacio'), t('vacioAyuda'), irBoton(t('seguir'), '/', 'principal'))];
  if (!E.carrito.length) return nada();
  const q = await cotizar();
  if (!E.carrito.length) return nada();
  const cambiar = (v, d) => { ponerCarrito(E.carrito.map(l => l.v === v ? { ...l, c: Math.min(10, l.c + d) } : l).filter(l => l.c > 0)); E.pintar(); };
  const nombreDe = v => { for (const p of E.tienda.productos) { const x = p.variantes.find(y => y.id === v); if (x) return `${p.nombre} · ${x.nombre}`; } return ''; };
  const quitados = q.quitar.map(x => h('div.alerta', icono('alerta'), h('div.columna', h('span', `${nombreDe(x.v)}: ${par(T[x.porque] || T.NO_DISPONIBLE)}`), btn(t('quitar'), () => { ponerCarrito(E.carrito.filter(l => l.v !== x.v)); E.pintar(); }))));
  const lineas = q.lineas.map(l => h('div.linea', a('a', '/p/' + l.p, foto(l.foto, l.nombre, { loading: 'eager' })),
    h('div.detalle', h('div', h('h3', l.nombre), h('div.gris', l.variante), l.oferta && h('b.rebaja', `−${l.oferta.pct}%`)),
      h('div.fila', h('div.cantidad', btn(icono('menos', 20), () => cambiar(l.v, -1), '', { 'aria-label': t('menosUno') }), h('output', String(l.c)), btn(icono('mas', 20), () => cambiar(l.v, 1), '', { 'aria-label': t('masUno'), disabled: l.c >= 10 })),
        btn(icono('basura'), () => cambiar(l.v, -99), 'plano.cuadro', { 'aria-label': `${t('quitar')} ${l.nombre}` })))));
  return [h('h1', t('carrito')),
    h('div.dos', h('div.columna', quitados, lineas),
      h('div.columna.lado', q.lineas.length > 0 && [h('div.tarjeta', desglose(q)),
        h('ul.datos', h('li', icono('camion'), h('div', h('strong', t('llega', { a: dia(q.llega[0]), b: dia(q.llega[1]) })), q.paquetes.length > 1 && h('span.gris', t('paquetes', { n: q.paquetes.length }))))),
        !q.quitar.length && barraTotal(q.total, q.moneda, irBoton(t('pagar'), E.yo ? '/pagar' : '/entrar?sigue=/pagar', 'principal.ancho'))]))];
}

export async function pagarPagina() {
  if (!E.carrito.length) return verCarrito();
  const q = await cotizar(); if (q.quitar.length) return verCarrito();
  const pais = E.tienda.pais, previa = leer('dir-' + pais.codigo, {});
  const campo = ([nombre, tipo, lista]) => h('label.campo', t(nombre), tipo === 'lista'
    ? h('select', { name: nombre, required: true }, h('option', { value: '' }, t('elige')), lista.map(x => h('option', { value: x, selected: previa[nombre] === x }, x)))
    : h('input', { name: nombre, type: tipo === 'tel' ? 'tel' : 'text', required: tipo !== 'opcional', value: previa[nombre] || (nombre === 'nombre' ? E.yo.nombre : ''), autocomplete: { nombre: 'name', telefono: 'tel-national', calle: 'address-line1', ciudad: 'address-level2', postal: 'postal-code' }[nombre] || 'off' }));
  // La misma clave viaja si se toca dos veces o se corta la señal: así no salen dos pedidos
  const huella = JSON.stringify([pais.codigo, E.carrito]); let intento = leer('intento', null);
  if (intento?.huella !== huella) { intento = { huella, clave: crypto.randomUUID() }; guardar('intento', intento); }
  const envio = h('button.btn.principal.ancho', { type: 'submit', form: 'envio' }, t('confirmar'));
  const enviar = async e => {
    e.preventDefault(); if (envio.getAttribute('aria-busy')) return; envio.setAttribute('aria-busy', 'true');
    const forma = e.target, direccion = Object.fromEntries(new FormData(forma));
    forma.querySelectorAll('.aviso-campo').forEach(x => x.remove()); forma.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
    try {
      const r = await api('pedidos', { clave: intento.clave, pais: pais.codigo, lineas: E.carrito, totalVisto: q.total, direccion });
      guardar('dir-' + pais.codigo, direccion); localStorage.removeItem('ge-intento'); sessionStorage.setItem('ge-pago', JSON.stringify({ sesion: r.sesion, numero: r.numero, total: q.total, moneda: q.moneda }));
      ponerCarrito([]); ir('/pedidos/' + r.numero); ir('/pasarela/' + r.sesion);
    } catch (x) {
      envio.removeAttribute('aria-busy');
      const mal = x.datos?.campo && forma.elements[x.datos.campo];
      // El error se dice una sola vez: junto al campo si se sabe cuál es, o abajo si no
      if (mal) { mal.setAttribute('aria-invalid', 'true'); mal.parentElement.append(h('span.aviso-campo', { role: 'alert' }, textoError(x))); mal.focus(); } else error(x);
      if (x.codigo === 'CAMBIO') E.pintar();
    }
  };
  const campos = pais.campos, deQuien = c => ['nombre', 'telefono', 'documento'].includes(c[0]);
  return [etapas(0), h('div', h('h1', t('direccion')), h('p.gris', `${pais.nombre} · ${pais.prefijo}`)),
    h('div.dos',
      h('form', { id: 'envio', onsubmit: enviar },
        h('fieldset', h('legend', t('quienRecibe')), campos.filter(deQuien).map(campo)),
        h('fieldset', h('legend', t('dondeVa')), campos.filter(c => !deQuien(c)).map(campo))),
      h('div.columna.lado',
        h('details.tarjeta', { open: matchMedia('(min-width:900px)').matches }, h('summary', h('span', t('verDetalle')), icono('abajo')), desglose(q)),
        barraTotal(q.total, q.moneda, envio)))];
}

export function pasarela(sesion) {
  let pago = null; try { pago = JSON.parse(sessionStorage.getItem('ge-pago')); } catch { /* sin total guardado */ }
  if (pago?.sesion !== sesion) pago = null;
  const rechazado = h('div.alerta', { role: 'alert', hidden: true }, icono('alerta'), h('span', t('rechazado')));
  const pagar = async resultado => { const r = await api('demo/pagar', { sesion, resultado }); rechazado.hidden = !r.rechazado; if (r.rechazado) return; nota(t('pagado')); ir('/pedidos/' + r.numero); };
  return [etapas(1), h('h1', t('pasarela')),
    h('div.tarjeta.suave', icono('escudo', 32), h('p', t('pasarelaT')), pago && h('div.fila', h('span', t('total')), h('strong.precio', dinero(pago.total, pago.moneda)))),
    rechazado,
    btn(t('aprobar'), () => pagar('aprobado'), 'principal'), btn(t('rechazar'), () => pagar('rechazado'))];
}
