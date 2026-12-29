// Avisos al cliente y al dueño. En la demo NO salen correos: quedan guardados en la bandeja del panel.
const T = {
  pagado: ['Recibimos tu pago', 'We got your payment', 'Tu pedido {n} está confirmado. Total: {t}.', 'Your order {n} is confirmed. Total: {t}.'],
  revision: ['Estamos revisando tu pedido', 'We are reviewing your order', 'Por seguridad revisamos el pedido {n} antes de enviarlo.', 'For safety we are checking order {n} before shipping it.'],
  rechazado: ['El pago no pasó', 'Your payment did not go through', 'El pago del pedido {n} fue rechazado. No se te cobró.', 'The payment for order {n} was declined. You were not charged.'],
  preparando: ['Estamos preparando tu pedido', 'We are preparing your order', 'El pedido {n} ya está con el proveedor.', 'Order {n} is now with the supplier.'],
  enviado: ['Tu paquete va en camino', 'Your package is on the way', 'Pedido {n}. Número de seguimiento: {g}.', 'Order {n}. Tracking number: {g}.'],
  aduana: ['Tu paquete está en aduana', 'Your package is in customs', 'Pedido {n}. Seguimiento: {g}.', 'Order {n}. Tracking: {g}.'],
  entregado: ['Entregado', 'Delivered', 'Un paquete del pedido {n} fue entregado. Tienes 15 días para devoluciones.', 'A package from order {n} was delivered. You have 15 days to request a return.'],
  en_pais: ['Tu paquete llegó al país', 'Your package landed', 'Pedido {n}. Seguimiento: {g}.', 'Order {n}. Tracking: {g}.'],
  reparto: ['Tu paquete está en reparto', 'Out for delivery', 'Pedido {n}: hoy puede llegar. Seguimiento: {g}.', 'Order {n}: it may arrive today. Tracking: {g}.'],
  atraso: ['Tu paquete va atrasado', 'Your package is late', 'Pedido {n}: {m}. Nueva fecha estimada: {f}.', 'Order {n} is late. New estimated date: {f}.'],
  respuesta: ['Respondimos tu reporte', 'We answered your report', 'Abre el pedido {n} para ver la respuesta.', 'Open order {n} to read our answer.'],
  perdido: ['No encontramos tu paquete', 'We cannot find your package', 'Un paquete del pedido {n} parece perdido. Te lo reenviamos o te devolvemos el dinero.', 'A package from order {n} seems lost. We will resend it or refund you.'],
  cancelado: ['Pedido cancelado', 'Order cancelled', 'El pedido {n} fue cancelado.', 'Order {n} was cancelled.'],
  reembolso: ['Te devolvimos dinero', 'We refunded you', 'Pedido {n}: reembolso de {t}.', 'Order {n}: refund of {t}.'],
  devolucion_aprobada: ['Devolución aprobada', 'Return approved', 'Pedido {n}: envía el producto y te reembolsamos al recibirlo.', 'Order {n}: send the item back and we will refund you when it arrives.'],
  devolucion_rechazada: ['Devolución no aprobada', 'Return not approved', 'Pedido {n}: no pudimos aprobar la devolución. Escríbenos.', 'Order {n}: we could not approve the return. Please contact us.'],
};
export const dinero = (v, moneda, idioma) => new Intl.NumberFormat(idioma === 'en' ? 'en-US' : moneda === 'EUR' ? 'es-ES' : 'es-DO', { style: 'currency', currency: moneda }).format(v / 100);

export function crearAvisos({ cfg, b, cripto }) {
  return function avisar(pedido, tipo, { clave = tipo, monto, guia = '', motivo = '', fecha } = {}) {
    const i = pedido.idioma === 'en' ? 1 : 0, x = T[tipo], contacto = cripto.abrir(pedido.contacto);
    const cuerpo = x[2 + i].replace('{n}', '#' + pedido.numero).replace('{t}', dinero(monto ?? pedido.total, pedido.moneda, pedido.idioma)).replace('{g}', guia).replace('{m}', motivo).replace('{f}', fecha ? new Date(fecha).toLocaleDateString(i ? 'en-US' : 'es-DO', { day: 'numeric', month: 'long' }) : '');
    b.hacer('INSERT OR IGNORE INTO avisos VALUES(?,?,?,?,?,?,?)', `${pedido.numero}:${clave}`, pedido.numero, cripto.cifrar(contacto?.correo || ''), tipo, `GROW Envíos · ${x[i]}`, `${cuerpo}\n\n— GROW Envíos · ${i ? 'Shop easy. It arrives at your door.' : 'Compra fácil. Te llega a casa.'}`, cfg.ahora());
  };
}
