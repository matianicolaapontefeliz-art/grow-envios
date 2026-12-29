// Recorre una tienda GROW Envíos ya encendida (local o en la nube) como cliente y como dueño.
// Uso: node herramientas/probar-web.js <dirección> [clave-del-panel secreto-totp]
// Crea una cuenta y pedidos de prueba con datos inventados, y al final borra esa cuenta.
import { randomBytes } from 'node:crypto';
import { totp } from '../src/cripto.js';

const [url, claveDueno, secreto] = process.argv.slice(2), origen = new URL(url).origin;
let fallos = 0;
const bien = (ok, que, dato = '') => { if (!ok) fallos++; console.log(`${ok ? 'BIEN ' : 'FALLA'} ${que}${ok ? '' : '  ' + JSON.stringify(dato).slice(0, 300)}`); };
const persona = () => {
  const galletas = {};
  return async (ruta, cuerpo, extra = {}) => {
    const r = await fetch(origen + ruta, { method: cuerpo ? 'POST' : 'GET', body: cuerpo && JSON.stringify(cuerpo), headers: { cookie: Object.entries(galletas).map(x => x.join('=')).join('; '), ...(cuerpo ? { origin: origen, 'x-grow-envios': '1', 'content-type': 'application/json' } : {}), ...extra } });
    for (const g of r.headers.getSetCookie()) { const [k, v] = g.split(';')[0].split('='); if (v) galletas[k] = v; else delete galletas[k]; }
    const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
    return { estado: r.status, j, h: r.headers };
  };
};
const cliente = persona(), otro = persona();

for (const [ruta, e] of [['/', 200], ['/panel', 200], ['/p/cocina-1', 200], ['/carrito', 200], ['/no-existe', 404], ['/app.js', 200], ['/estilos.css', 200], ['/fotos/cocina-1-400.webp', 200], ['/fotos/cocina-1-400.avif', 200], ['/logo.svg', 200], ['/api/no-existe', 404]]) { const r = await cliente(ruta); bien(r.estado === e, `${ruta} responde ${e}`, r.estado); }
const portada = await cliente('/');
bien(/default-src 'none'/.test(portada.h.get('content-security-policy') || '') && portada.h.get('x-frame-options') === 'DENY' && portada.h.get('x-robots-tag') === 'noindex', 'cabeceras de seguridad en la portada', [...portada.h.keys()]);
const panelHtml = await cliente('/panel'); bien(/panel\.js/.test(panelHtml.j), '/panel muestra el panel');

const t = (await cliente('/api/tienda')).j;
const surtido = async () => (await cliente('/api/catalogo?cuantos=1')).j.total;
bien(t.pais.codigo === 'DO' && t.categorias.length === 10 && await surtido() === 198, 'catálogo de República Dominicana', t.categorias?.length);
for (const x of ['tenis', 'zapatillas', 'tennis', 'audifonso']) { const b = (await cliente('/api/catalogo?q=' + x)).j; bien(b.total > 0, `buscar «${x}»`, b); }
const es = (await cliente('/api/tienda?pais=ES')).j; bien(es.pais.moneda === 'EUR', 'catálogo de España en euros', es.pais);
const v = (await cliente('/api/producto/cocina-1')).j.variantes[0].id;
let q = (await cliente('/api/cotizar', { pais: 'DO', lineas: [{ v, c: 2 }] })).j; bien(q.total > 0, 'cotización', q);
bien((await cliente('/api/yo')).estado === 401, 'sin sesión no hay datos');
bien((await cliente('/api/registro', { nombre: 'X' }, { origin: 'https://otro.ejemplo' })).estado === 403, 'rechaza pedidos desde otra web');

{ // comprar sin crear cuenta
  const invitado = persona(), l = [{ v, c: 1 }], c = (await invitado('/api/cotizar', { pais: 'DO', lineas: l })).j, pedido = { clave: randomBytes(12).toString('hex'), pais: 'DO', lineas: l, totalVisto: c.total, correo: `invitado-${randomBytes(4).toString('hex')}@ejemplo.test`, direccion: { nombre: 'Cliente de prueba', telefono: '8095550100', documento: '402-0000000-4', calle: 'Calle de Prueba 1', ciudad: 'Santiago', provincia: 'Santiago' } };
  const x = (await invitado('/api/pedidos', pedido)).j, y = (await invitado('/api/pedidos', pedido)).j; bien(x.numero && x.numero === y.numero && x.codigo, 'comprar sin cuenta, sin repetir el pedido', [x, y]);
  bien((await persona()('/api/pedidos/encontrar', { numero: x.numero, codigo: x.codigo })).estado === 200, 'encontrar el pedido con su código');
  await invitado(`/api/pedidos/${x.numero}/cancelar`, {});
}
const correo = `prueba-${randomBytes(4).toString('hex')}@ejemplo.test`, clave = 'clave-inventada-1';
let r = await cliente('/api/registro', { nombre: 'Cliente de prueba', correo, clave }); bien(r.estado === 200 && r.j.correo === correo, 'crear cuenta', r.j);
bien((await otro('/api/entrar', { correo, clave: 'mala-mala-mala' })).estado === 401, 'contraseña mala no entra');
bien((await cliente('/api/favoritos', { p: 'cocina-1', si: true })).j.includes?.('cocina-1'), 'guardar favorito');
const direccion = { nombre: 'Cliente de prueba', telefono: '8095550100', documento: '402-0000000-4', calle: 'Calle de Prueba 1', ciudad: 'Santiago', provincia: 'Santiago' };
const compra = async (lineas, id = randomBytes(12).toString('hex')) => { const c = (await cliente('/api/cotizar', { pais: 'DO', lineas })).j; return cliente('/api/pedidos', { clave: id, pais: 'DO', lineas, totalVisto: c.total, direccion }); };
const idCompra = randomBytes(12).toString('hex');
const [a1, a2] = await Promise.all([compra([{ v, c: 2 }], idCompra), compra([{ v, c: 2 }], idCompra)]);
bien(a1.estado === 200 && a2.estado === 200 && a1.j.numero === a2.j.numero, 'doble clic = un solo pedido', [a1.j, a2.j]);
const n = a1.j.numero;
bien((await cliente('/api/demo/pagar', { sesion: a1.j.sesion, resultado: 'rechazado' })).j.rechazado, 'pago rechazado');
r = await cliente('/api/demo/pagar', { sesion: a1.j.sesion, resultado: 'aprobado' }); bien(r.estado === 200 && r.j.numero === n, 'pago aprobado', r.j);
r = await cliente('/api/pedidos/' + n); bien(r.j.estado === 'preparando' && r.j.paquetes.every(p => p.estado === 'confirmado'), 'el proveedor recibió el pedido', r.j);
const segundo = (await compra([{ v, c: 1 }])).j;
r = await cliente(`/api/pedidos/${segundo.numero}/cancelar`, {}); bien(r.j.cancelado === true, 'cancelar un pedido sin pagar', r.j);
bien((await cliente('/api/borrar-cuenta', { confirmo: true })).j.error === 'PEDIDOS_ABIERTOS', 'no deja borrar la cuenta con pedidos en camino');

if (claveDueno) {
  const dueno = persona();
  bien((await dueno('/api/panel/hoy')).estado === 401, 'el panel está cerrado sin clave');
  r = await dueno('/api/panel/entrar', { clave: claveDueno, codigo: totp(secreto, Math.floor(Date.now() / 30000)) }); bien(r.estado === 200, 'entrar al panel con clave y código', r.j);
  for (let i = 0; i < 5; i++) await dueno('/api/panel/demo/avanzar', {});
  r = await cliente('/api/pedidos/' + n); bien(r.j.estado === 'entregado' && r.j.puedeDevolver, 'envíos avanzan hasta entregado', r.j.estado);
  r = await cliente(`/api/pedidos/${n}/devolver`, { motivo: 'danado', detalle: 'prueba' }); bien(r.j.devolucion?.estado === 'pedida', 'pedir devolución', r.j);
  await dueno(`/api/panel/pedidos/${n}`, { accion: 'devolucion_aprobar' }); await dueno(`/api/panel/pedidos/${n}`, { accion: 'devolucion_recibida' });
  r = await cliente('/api/pedidos/' + n); bien(r.j.devolucion.estado === 'reembolsada' && r.j.reembolsado === r.j.desglose.total, 'devolución con reembolso completo', [r.j.devolucion, r.j.reembolsado]);
  const ver = async x => (await dueno('/api/panel/' + x)).j, [hoy, ajustes, pedidos, productos, ofertas] = await Promise.all(['hoy', 'ajustes', 'pedidos', 'productos', 'ofertas'].map(ver));
  bien(hoy.ventas && ajustes.registroSano && ajustes.avisos.length && pedidos.total >= 2 && productos.total === 200 && ofertas.length === 30, 'datos del panel y registro sin alteraciones', [hoy.error, ajustes.registroSano, pedidos.total, productos.total, ofertas.length]);
  r = await dueno('/api/panel/productos/varios', { ids: ['cocina-2', 'cocina-3'], accion: 'pausar' }); bien(r.j.hechos === 2 && await surtido() === 196, 'cambiar varios productos a la vez', r.j); await dueno('/api/panel/productos/varios', { ids: ['cocina-2', 'cocina-3'], accion: 'vender' });
  bien((await dueno('/api/panel/productos/cocina-1', { pausado: true })).estado === 200 && await surtido() === 197, 'pausar un producto lo quita de la tienda');
  await dueno('/api/panel/productos/cocina-1', { pausado: false });
  await dueno('/api/panel/proveedores/cercana', { modo: 'caido' });
  const tercero = (await compra([{ v, c: 1 }])).j; await cliente('/api/demo/pagar', { sesion: tercero.sesion, resultado: 'aprobado' });
  await dueno('/api/panel/proveedores/cercana', { modo: 'bien' });
  for (let i = 0; i < 20; i++) { r = await cliente('/api/pedidos/' + tercero.numero); if (r.j.estado === 'preparando') break; await new Promise(ok => setTimeout(ok, 3000)); }
  bien(r.j.estado === 'preparando', 'con un proveedor caído, el pedido sale igual (reintento o respaldo)', r.j);
  for (let i = 0; i < 5; i++) await dueno('/api/panel/demo/avanzar', {});
  // Se corta la conexión justo al enviar: nadie más toca nada y el reintento tiene que salir solo
  for (const p of ['origen', 'cercana']) await dueno(`/api/panel/proveedores/${p}`, { modo: 'corte' });
  const cuarto = (await compra([{ v, c: 1 }])).j; await cliente('/api/demo/pagar', { sesion: cuarto.sesion, resultado: 'aprobado' });
  const antes = (await cliente('/api/pedidos/' + cuarto.numero)).j.estado;
  for (let i = 0; i < 30; i++) { r = await cliente('/api/pedidos/' + cuarto.numero); if (r.j.estado === 'preparando') break; await new Promise(ok => setTimeout(ok, 3000)); }
  bien(antes === 'pagado' && r.j.estado === 'preparando', 'un envío cortado se reintenta solo (trabajo en segundo plano)', [antes, r.j.estado]);
  for (const p of ['origen', 'cercana']) await dueno(`/api/panel/proveedores/${p}`, { modo: 'bien' });
  for (let i = 0; i < 5; i++) await dueno('/api/panel/demo/avanzar', {});
  r = await dueno('/api/panel/salir', {}); bien((await dueno('/api/panel/hoy')).estado === 401, 'salir del panel');
  r = await cliente('/api/borrar-cuenta', { confirmo: true }); bien(r.estado === 200, 'borrar la cuenta', r.j);
  bien((await cliente('/api/yo')).estado === 401 && (await otro('/api/entrar', { correo, clave })).estado === 401, 'la cuenta borrada ya no entra');
}
console.log(fallos ? `${fallos} FALLOS` : 'Todo bien');
process.exit(fallos ? 1 : 0);
