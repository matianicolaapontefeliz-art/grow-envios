// Hoy: primero lo que necesita atención, luego cómo va el día.
import { h, api, usd, icono, btn, hacer, filaPedido, P, cuando } from '/panel-js/comun.js';

export async function hoy() {
  const d = P.hoy = await api('panel/hoy'), x = d.porHacer; P.paises = d.paises;
  const ir = (n, uno, varios, seccion, filtro, urge) => n > 0 && h('button.pendiente' + (urge ? '.urge' : ''), { type: 'button', onclick: () => P.ir(seccion, filtro) }, icono(urge ? 'alerta' : 'campana'), h('span', `${n} ${n === 1 ? uno : varios}`), icono('derecha', 20));
  const tareas = [ir(d.proveedores.length, 'proveedor con fallos', 'proveedores con fallos', 'proveedores', {}, true), ir(x.preguntas, 'pregunta sin responder', 'preguntas sin responder', 'clientes', { ver: 'preguntas' }), ir(x.mensajes, 'mensaje sin atender', 'mensajes sin atender', 'clientes', { ver: 'mensajes' }),
    ir(x.agotados, 'producto agotado', 'productos agotados', 'productos', { estado: 'agotado' }), ir(x.ofertasPorVencer, 'oferta vence en las próximas 24 horas', 'ofertas vencen en las próximas 24 horas', 'ofertas', {}),
    d.faltaContacto && h('button.pendiente', { type: 'button', onclick: () => P.ir('ajustes') }, icono('mensaje'), h('span', 'Falta poner tu correo o WhatsApp para los clientes'), icono('derecha', 20))].filter(Boolean);
  const cifra = (titulo, v, detalle) => h('div.clave-numero', h('span', titulo), h('strong', v), h('span', detalle));
  return [h('h1', 'Hoy'),
    h('section.columna', { id: 'atencion' }, h('h2', `Necesita tu atención (${d.totalProblemas + tareas.length})`),
      d.problemas.map((p, k) => filaPedido(p, { abierto: k === 0 && d.totalProblemas < 3, avisos: [`Desde ${cuando(p.desde)}: ${p.detalles[0].detalle}`] })),
      d.totalProblemas > d.problemas.length && btn(`Ver los ${d.totalProblemas} pedidos con problemas`, () => P.ir('pedidos', { grupo: 'problema' })),
      tareas, !d.totalProblemas && !tareas.length && h('div.tarjeta.suave', 'Todo en orden. No hay nada pendiente.')),
    h('h2', 'Cómo va el día'), h('div.claves', cifra('Vendido hoy', usd(d.ventas.cobrado), `${d.ventas.pedidos} ${d.ventas.pedidos === 1 ? 'pedido' : 'pedidos'}`), cifra('Te queda hoy', usd(d.ventas.ganancia), 'Después de costos')),
    d.simulado && h('div.tarjeta.gris-fondo', h('h3', 'Botones de la demo'), btn('Avanzar los envíos un paso', () => hacer('demo/avanzar', {})), h('p.gris', 'Simula que el proveedor mueve cada paquete: enviado, aduana, entregado.'))];
}
