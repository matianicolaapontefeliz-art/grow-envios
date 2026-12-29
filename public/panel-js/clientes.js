// Clientes: la lista y lo que escriben (preguntas, mensajes y reseñas).
import { h, api, usd, cuando, btn, hacer, sello, campoBusca, consulta, listaViva, paginas, miniatura, P } from '/panel-js/comun.js';

const VER = [['clientes', 'Clientes'], ['preguntas', 'Preguntas'], ['mensajes', 'Mensajes'], ['resenas', 'Reseñas']];
export async function clientes(f) {
  f.ver ||= 'clientes';
  const pestanas = h('div.opciones', { role: 'group', 'aria-label': 'Ver' }, VER.map(([k, n]) => h('button.opcion', { type: 'button', 'aria-pressed': String(k === f.ver), onclick: () => { f.ver = k; P.pintar(); } }, n)));
  if (f.ver === 'clientes') {
    const { caja, cargar } = listaViva(async () => {
      const r = await api('panel/clientes?' + consulta({ q: f.q, pagina: f.pagina }));
      return [h('p.gris', { role: 'status' }, `${r.total} ${r.total === 1 ? 'cliente' : 'clientes'}`), r.clientes.map(c => h('div.tarjeta', h('div.fila.arriba', h('div', h('strong', c.nombre), h('p.gris', c.correo)), c.invitado && sello('Sin cuenta')), h('p', `${c.pedidos} ${c.pedidos === 1 ? 'pedido' : 'pedidos'} · ${usd(c.gastado)} · desde ${cuando(c.desde)}`),
        c.pedidos > 0 && h('div.botones', btn('Ver sus pedidos', () => P.ir('pedidos', { cliente: c.id, nombreCliente: c.nombre }))))), !r.total && h('p', 'Todavía no hay clientes con eso.'), paginas(r, k => { f.pagina = k; cargar(); })];
    });
    return [h('h1', 'Clientes'), pestanas, campoBusca('Buscar por nombre o correo', f.q || '', v => { f.q = v; f.pagina = 0; cargar(); }), caja];
  }
  const d = await api('panel/atencion'), texto = () => h('textarea', { maxlength: '600', 'aria-label': 'Respuesta' });
  const listas = {
    preguntas: () => [h('p.gris', 'Una pregunta sale en la página del producto solo cuando la respondes.'), d.preguntas.map(q => { const r = texto(); return h('div.tarjeta', h('div.articulo', miniatura(q.foto), h('span', q.nombre)), h('strong', q.texto), h('span.gris', cuando(q.creado)), r, h('div.botones', btn('Responder y publicar', () => hacer('preguntas/' + q.id, { respuesta: r.value }, 'Respuesta publicada'), 'principal'), btn('Descartar', () => hacer('preguntas/' + q.id, { descartar: true }, 'Pregunta descartada'), 'plano'))); }), !d.preguntas.length && h('p', 'No hay preguntas sin responder.')],
    mensajes: () => [d.mensajes.map(m => h('div.tarjeta', h('div.fila.arriba', h('strong', m.correo), m.atendido ? sello('Atendido', 'bien') : sello('Nuevo')), h('p', m.texto), h('span.gris', cuando(m.creado)), !m.atendido && h('div.botones', btn('Marcar como atendido', () => hacer('mensajes/' + m.id, {}))))), !d.mensajes.length && h('p', 'No hay mensajes.')],
    resenas: () => [h('p.gris', 'Las de compras de prueba nunca se publican en la tienda.'), d.resenas.map(r => h('div.tarjeta', h('div.fila.arriba', h('strong', `${r.nota} de 5 · ${r.producto}`), sello(r.de_prueba ? 'De prueba' : r.oculta ? 'Oculta' : 'Publicada', !r.de_prueba && !r.oculta ? 'bien' : '')), r.texto && h('p', r.texto), h('span.gris', `${r.nombre} · pedido #${r.pedido} · ${cuando(r.creado)}`), !r.de_prueba && h('div.botones', btn(r.oculta ? 'Mostrar' : 'Ocultar', () => hacer('resenas/' + r.id, { oculta: !r.oculta }))))), !d.resenas.length && h('p', 'Todavía no hay reseñas.')],
  };
  return [h('h1', 'Clientes'), pestanas, ...listas[f.ver]()];
}
