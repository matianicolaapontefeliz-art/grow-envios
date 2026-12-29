import { h, api, btn, hacer, sello } from '/panel-js/comun.js';

export async function proveedores() {
  const lista = await api('panel/proveedores');
  return [h('h1', 'Proveedores'), lista.map(c => h('div.tarjeta', h('div.fila', h('h3', c.nombre), sello(!c.activo ? 'Pausado' : c.fallas ? `${c.fallas} fallos` : 'Bien', c.activo && c.fallas ? 'mal' : c.activo ? 'bien' : '')),
      h('p.gris', `${c.productos} productos · ` + c.paises.filter(x => x.dias).map(x => `${x.pais} ${x.dias[0]}–${x.dias[1]} días`).join(' · ')), c.error && h('p.mal-texto', c.error),
      h('div.botones', btn(c.activo ? 'Pausar' : 'Activar', () => hacer('proveedores/' + c.id, { activo: !c.activo }))),
      c.simulado && [h('p.gris', 'Probar un fallo:'), h('div.opciones', [['bien', 'Responde bien'], ['caido', 'Caído'], ['corte', 'Cortar a mitad']].map(([m, n]) => h('button.opcion', { type: 'button', 'aria-pressed': String(c.modo === m), onclick: () => hacer('proveedores/' + c.id, { modo: m }) }, n)))]))];
}
