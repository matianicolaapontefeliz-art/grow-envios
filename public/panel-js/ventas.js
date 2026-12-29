import { h, api, usd, tabla, nombrePais, miniatura, P } from '/panel-js/comun.js';

const PERIODOS = [['hoy', 'Hoy'], ['semana', '7 días'], ['mes', '30 días'], ['todo', 'Todo']];
export async function ventas(f) {
  f.periodo ||= 'mes';
  const d = await api('panel/ventas?periodo=' + f.periodo), t = d.total, linea = (k, v) => h('div.fila', h('span', k), h('span', usd(v)));
  return [h('h1', 'Ventas'), h('div.opciones', { role: 'group', 'aria-label': 'Período' }, PERIODOS.map(([k, n]) => h('button.opcion', { type: 'button', 'aria-pressed': String(k === f.periodo), onclick: () => { f.periodo = k; P.pintar(); } }, n))),
    h('div.tarjeta', h('h2', 'Ganancia real (US$)'), h('div.desglose', linea('Cobrado', t.cobrado), linea('Proveedores', -(t.proveedores || 0)), linea('Aduana', -(t.aduana || 0)), linea('Impuestos', -(t.impuestos || 0)), linea('Comisiones', -(t.comisiones || 0)), linea('Reembolsos', -(t.reembolsos || 0)),
      h('div.fila.total', h('span', 'Te queda'), h('span' + ((t.ganancia || 0) < 0 ? '.mal-texto' : ''), usd(t.ganancia))))),
    d.porPais.length ? [h('h2', 'Por país'), tabla(['País', 'Te queda', 'Cobrado', 'Pedidos'], d.porPais.map(x => [nombrePais(x.pais), usd(x.ganancia), usd(x.cobrado), String(x.pedidos)]))] : h('p', 'No hay ventas en este período.'),
    d.masVendidos.length > 0 && [h('h2', 'Lo más vendido'), h('div.tarjeta', d.masVendidos.map(p => h('div.articulo', miniatura(p.foto), h('span', `${p.unidades} × ${p.nombre}`))))]];
}
