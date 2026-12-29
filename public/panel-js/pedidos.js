import { h, api, selector, campoBusca, consulta, listaViva, paginas, filaPedido, P } from '/panel-js/comun.js';

const GRUPOS = [['', 'Todos'], ['problema', 'Con problemas'], ['preparar', 'Por preparar'], ['camino', 'En camino'], ['entregado', 'Entregados'], ['devolucion', 'Con devolución'], ['sin_pagar', 'Sin pagar'], ['cancelado', 'Cancelados']];
export function pedidos(f) {
  const { caja, cargar } = listaViva(async () => {
    const r = await api('panel/pedidos?' + consulta(f));
    return [h('p.gris', { role: 'status' }, `${r.total} ${r.total === 1 ? 'pedido' : 'pedidos'}`), r.pedidos.map(p => filaPedido(p, { abierto: r.total === 1 })), !r.total && h('p', 'No hay pedidos con ese filtro.'), paginas(r, k => { f.pagina = k; cargar(); })];
  });
  const cambia = k => v => { f[k] = v; f.pagina = 0; cargar(); };
  return [h('h1', 'Pedidos'), f.cliente && h('p', `Solo los de ${f.nombreCliente}. `, h('button.btn.enlace-btn', { type: 'button', onclick: () => P.ir('pedidos') }, 'Ver todos')),
    campoBusca('Número de pedido', f.q || '', cambia('q')), h('div.filtros-panel', selector('Estado', f.grupo || '', GRUPOS, cambia('grupo')), selector('País', f.pais || '', [['', 'Todos'], ...P.paises.filter(p => p.activo).map(p => [p.codigo, p.nombre])], cambia('pais'))), caja];
}
