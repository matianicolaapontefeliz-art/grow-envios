// 30 pedidos simulados a 3 países, con fallos a propósito. Usa datos temporales.
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';
import { crearConfig } from '../src/config.js';
import { crearNucleo } from '../src/nucleo.js';

export const clave = () => randomBytes(32).toString('base64');
export function preparar(extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'ge-')); let hora = Date.parse('2027-01-05T12:00:00Z');
  const cfg = crearConfig({ BASE_DATOS: join(dir, 'b.db'), RESPALDOS: join(dir, 'r'), CLAVE_DATOS: clave(), CLAVE_FIRMA: clave(), CLAVE_PAGOS: clave(), ESPERA_BASE: '0', ahora: () => hora, ...extra });
  const n = crearNucleo(cfg);
  return { ...n, dir, pasar: dias => { hora += dias * 864e5; }, limpiar() { n.b.cruda.close(); rmSync(dir, { recursive: true, force: true }); } };
}
export const DIRECCION = {
  DO: i => ({ nombre: 'Cliente Prueba', telefono: '809-555-' + String(1000 + i), documento: '40200000004', calle: `Calle de prueba ${i}`, ciudad: 'Santiago', provincia: 'Santiago' }),
  US: i => ({ nombre: 'Test Customer', telefono: '305-555-' + String(1000 + i), calle: `${100 + i} Test Street`, ciudad: 'Miami', estado: 'FL', postal: '33101' }),
  ES: i => ({ nombre: 'Cliente Prueba', telefono: '600 00 ' + String(10000 + i).slice(-4), calle: `Calle de prueba ${i}`, postal: '28001', ciudad: 'Madrid' }),
};
export function cliente(n, i) {
  const correo = `cliente${i}@ejemplo.test`;
  return Number(n.b.hacer('INSERT INTO clientes(correo_idx,datos,clave,creado) VALUES(?,?,?,?)', n.cripto.indice(correo), n.cripto.cifrar({ nombre: 'Cliente ' + i, correo }), 'x', 0).lastInsertRowid);
}
export const variante = (n, producto, j = 0) => n.catalogo.variantes(producto)[j].id;
export function pagar(n, numero, resultado = 'aprobado', paisTarjeta) {
  const g = n.b.uno('SELECT * FROM pagos WHERE pedido=?', numero), a = n.pagos.simularAviso({ sesion: g.sesion, monto: g.monto, moneda: g.moneda, resultado, paisTarjeta: paisTarjeta || n.pedidos.pedido(numero).pais });
  return { r: n.pedidos.confirmarPago(a.crudo, a.firma), aviso: a };
}
export const vueltas = async (n, v = 12) => { for (let i = 0; i < v; i++) await n.pedidos.procesar(); };

export async function escenario() {
  const n = preparar(), casos = [], pedidos = {};
  const caso = (nombre, bien, detalle = '') => casos.push({ nombre, bien: !!bien, detalle });
  const { b, prov } = n, sim = id => prov.dar(id).simular;
  const comprar = (i, pais, lineas, extra = {}) => {
    const q = n.precios.cotizar(pais, lineas).publico, cli = cliente(n, i);
    const d = { clave: 'simulacion-pedido-' + String(i).padStart(3, '0'), pais, lineas, totalVisto: q.total, direccion: DIRECCION[pais](i), ...extra };
    const r = n.pedidos.comprar(cli, d); pedidos[i] = { ...r, cli, d, pais }; return pedidos[i];
  };
  const paq = k => b.todos('SELECT * FROM paquetes WHERE pedido=? ORDER BY grupo', pedidos[k].numero);
  const est = k => n.pedidos.pedido(pedidos[k].numero).estado;
  const enProveedores = id => b.todos("SELECT * FROM sim_pedidos WHERE ref LIKE ? AND estado!='cancelado'", `%-${id}`);
  const sinStock = (skus, id) => { for (const s of skus) b.hacer(`UPDATE sim_stock SET existencia=0 WHERE sku=?${id ? ' AND proveedor=?' : ''}`, ...(id ? [s, id] : [s])); };

  const PRODUCTOS = ['cocina-1', 'hogar-3', 'ropa-1', 'calzado-1', 'cocina-3', 'deportes-3', 'mascotas-1', 'belleza-4', 'hogar-4', 'herramientas-2'];
  const lineasDe = i => [{ v: variante(n, PRODUCTOS[(i - 1) % 10]), c: 1 + (i % 2) }];
  const paisDe = i => i <= 10 ? 'DO' : i <= 20 ? 'US' : 'ES';
  const especiales = new Set([4, 7, 8, 12, 13, 25]);
  for (let i = 1; i <= 30; i++) if (!especiales.has(i)) comprar(i, paisDe(i), lineasDe(i));

  // Pago rechazado y luego aprobado / rechazado tres veces
  pagar(n, pedidos[3].numero, 'rechazado'); caso('Pago rechazado no despacha nada', est(3) === 'por_pagar' && paq(3).every(q => q.estado === 'pendiente') && !b.uno("SELECT 1 x FROM tareas WHERE dato=?", paq(3)[0].id));
  comprar(4, 'DO', lineasDe(4)); for (let k = 0; k < 3; k++) pagar(n, pedidos[4].numero, 'rechazado');
  caso('Tres rechazos cierran el pedido y avisan fraude', est(4) === 'vencido' && b.uno("SELECT 1 x FROM problemas WHERE pedido=? AND tipo='fraude'", pedidos[4].numero));

  // Pedido repetido
  const otra = n.pedidos.comprar(pedidos[5].cli, pedidos[5].d);
  caso('Comprar dos veces con el mismo botón crea un solo pedido', otra.repetido && otra.numero === pedidos[5].numero);
  const { aviso } = pagar(n, pedidos[5].numero), rep = n.pedidos.confirmarPago(aviso.crudo, aviso.firma);
  caso('El aviso de pago repetido se ignora', rep.repetido);
  let falso = false; try { n.pedidos.confirmarPago(aviso.crudo.replace('aprobado', 'aprobadO'), aviso.firma); } catch (e) { falso = e.codigo === 'FIRMA'; }
  caso('Un aviso de pago falsificado se rechaza', falso);

  // Pagar el resto
  for (const i of Object.keys(pedidos).map(Number)) if (![4, 5].includes(i)) pagar(n, pedidos[i].numero, 'aprobado', i === 23 ? 'US' : undefined);
  await vueltas(n);

  // Busca un producto con dos proveedores, y si el respaldo deja ganancia o no
  const buscar = (pais, cubre) => {
    for (const x of n.catalogo.productos()) {
      const v = variante(n, x.id), ofertas = n.catalogo.ofertas(v); if (ofertas.length < 2 || !ofertas.every(o => o.existencia > 3)) continue;
      const r = n.precios.cotizar(pais, [{ v, c: 1 }]); if (!r.interno) continue;
      const k = r.interno.plan[0], otro = ofertas.find(o => o.proveedor !== k.proveedor), alt = n.precios.paquete(n.paises.leer(pais), otro.proveedor, [{ ...k.lineas[0], sku: otro.sku, costo: otro.costo }]);
      if ((alt.mercancia + alt.envio + alt.aduana <= n.precios.neto(k.parte, r.interno.tasa, r.interno.cambio)) === cubre) return { v, principal: k.proveedor, respaldo: otro.proveedor };
    }
    throw new Error(`No hay producto para probar el respaldo en ${pais}`);
  };
  const conFalla = async (i, pais, cubre, falla) => {
    const x = buscar(pais, cubre); comprar(i, pais, [{ v: x.v, c: 1 }]); pagar(n, pedidos[i].numero);
    falla(x, paq(i)[0]); await vueltas(n); sim(x.principal).modo('bien');
    return { x, q: paq(i)[0] };
  };
  const caido = await conFalla(7, 'DO', true, x => sim(x.principal).modo('caido'));
  caso('Proveedor caído: entra el de respaldo', caido.q.proveedor === caido.x.respaldo && caido.q.estado === 'confirmado', `${caido.x.principal} → ${caido.q.proveedor}`);
  await n.catalogo.sincronizar();
  const agot = await conFalla(12, 'DO', false, (x, q) => sinStock(JSON.parse(q.lineas).map(l => l.sku), x.principal));
  caso('Agotado y el respaldo daría pérdida: se detiene, no despacha', agot.q.estado === 'retenido' && !enProveedores(agot.q.id).length && b.uno("SELECT 1 x FROM problemas WHERE pedido=? AND tipo='perdida'", pedidos[12].numero), agot.q.estado);
  await n.pedidos.accion(pedidos[12].numero, 'reembolsar', agot.q.id);
  await n.catalogo.sincronizar();

  // Se corta la conexión DESPUÉS de enviar: se insiste con el mismo, sin duplicar
  comprar(8, 'DO', lineasDe(8)); pagar(n, pedidos[8].numero); const p8 = paq(8)[0]; sim(p8.proveedor).modo('corte'); await vueltas(n);
  const s8 = enProveedores(p8.id);
  caso('Conexión cortada a mitad: el proveedor tiene UN solo pedido', s8.length === 1 && s8[0].llamadas === 2 && paq(8)[0].estado === 'confirmado', `llamadas: ${s8[0]?.llamadas}`);

  comprar(13, 'US', [{ v: variante(n, 'deportes-5'), c: 1 }]); pagar(n, pedidos[13].numero); sinStock(JSON.parse(paq(13)[0].lineas).map(l => l.sku)); await vueltas(n);
  caso('Agotado en todos: queda detenido y a la vista', paq(13)[0].estado === 'retenido');
  await n.pedidos.accion(pedidos[13].numero, 'reembolsar', paq(13)[0].id);
  caso('...y se reembolsa completo', est(13) === 'cancelado' && n.pedidos.ver(n.pedidos.pedido(pedidos[13].numero)).reembolsado === n.pedidos.pedido(pedidos[13].numero).total);
  await n.catalogo.sincronizar();
  let agotado; const r = n.precios.cotizar('US', [{ v: variante(n, 'deportes-5'), c: 1 }]).publico; agotado = r.quitar[0]?.porque === 'AGOTADO';
  caso('Un producto agotado no se puede comprar', agotado);
  caso('Producto prohibido en RD no se vende allí', n.precios.cotizar('DO', [{ v: variante(n, 'tecnologia-2'), c: 1 }]).publico.quitar[0]?.porque === 'PROHIBIDO');

  // Dividido en dos paquetes
  comprar(25, 'ES', [{ v: variante(n, 'ropa-4'), c: 1 }, { v: variante(n, 'cocina-1'), c: 2 }]); pagar(n, pedidos[25].numero); await vueltas(n);
  caso('Pedido dividido entre dos proveedores', paq(25).length === 2 && new Set(paq(25).map(q => q.proveedor)).size === 2, paq(25).map(q => q.proveedor).join(' + '));

  // Fraude
  caso('Tarjeta de otro país + monto: revisa antes de enviar', est(23) === 'revision' || n.pedidos.pedido(pedidos[23].numero).riesgo > 0, `riesgo ${n.pedidos.pedido(pedidos[23].numero).riesgo}: ${n.pedidos.pedido(pedidos[23].numero).motivos}`);
  if (est(23) === 'revision') { await n.pedidos.accion(pedidos[23].numero, 'aprobar_fraude'); await vueltas(n); }

  // Cancelación antes de salir
  const c15 = await n.pedidos.cancelar(pedidos[15].numero);
  caso('Cancelación antes de salir: reembolso y el proveedor la anula', c15.cancelado && est(15) === 'cancelado' && paq(15).every(q => !enProveedores(q.id).length));

  // Seguimiento hasta entregar (el 22 se queda en camino para "perderse")
  const avanzar = async (paso, saltar) => { for (const q of b.todos("SELECT * FROM paquetes WHERE estado IN ('confirmado','enviado','aduana')")) if (q.pedido !== saltar) sim(q.proveedor).avanzar(`GE-${q.pedido}-${q.id}`, paso); await n.pedidos.sincronizar(); };
  await avanzar('enviado'); await avanzar('aduana', pedidos[22].numero); await avanzar('entregado', pedidos[22].numero);
  caso('Llega número de seguimiento y aviso al cliente', paq(1)[0].guia && b.uno("SELECT COUNT(*) c FROM avisos WHERE pedido=? AND tipo='enviado'", pedidos[1].numero).c >= 1);

  // Devolución
  const d = pedidos[17].numero; n.pedidos.pedirDevolucion(d, { motivo: 'danado', detalle: 'Llegó roto' }); n.pedidos.decidirDevolucion(d, 'aprobar'); n.pedidos.decidirDevolucion(d, 'recibida');
  let doble = false; try { n.pedidos.decidirDevolucion(d, 'recibida'); } catch { doble = true; }
  caso('Devolución aprobada y reembolsada una sola vez', doble && b.uno('SELECT SUM(monto) s FROM reembolsos WHERE pedido=?', d).s === n.pedidos.pedido(d).total);

  // Atraso, paquete perdido y reenvío
  n.pasar(60); n.pedidos.revisarTiempos();
  const perdido = paq(22)[0];
  caso('Paquete perdido: aviso al cliente y al panel', perdido.estado === 'perdido' && b.uno("SELECT 1 x FROM avisos WHERE pedido=? AND tipo='perdido'", pedidos[22].numero), perdido.estado);
  await n.pedidos.accion(pedidos[22].numero, 'reenviar', perdido.id); await vueltas(n); await avanzar('enviado'); await avanzar('entregado');
  caso('Reenvío del perdido entregado', est(22) === 'entregado', est(22));

  // Comprobaciones generales
  const duplicados = b.todos('SELECT id FROM paquetes').filter(q => enProveedores(q.id).length > 1);
  caso('NINGÚN paquete quedó pedido dos veces', !duplicados.length);
  const pendientes = b.todos("SELECT numero,estado FROM pedidos WHERE estado NOT IN ('entregado','cancelado','vencido') AND numero NOT IN (SELECT pedido FROM paquetes WHERE estado='retenido')");
  caso('Ningún pedido quedó a medias', !pendientes.length, pendientes.map(p => `#${p.numero} ${p.estado}`).join(', '));
  caso('Ningún reembolso supera lo cobrado', !b.todos('SELECT p.numero FROM pedidos p JOIN reembolsos r ON r.pedido=p.numero GROUP BY p.numero HAVING SUM(r.monto)>p.total').length);
  caso('El registro de cambios está sano', n.registro.revisar().bien);
  const porPais = b.todos('SELECT pais, COUNT(*) c FROM pedidos GROUP BY pais');
  caso('30 pedidos en 3 países', porPais.reduce((s, x) => s + x.c, 0) === 30 && porPais.length === 3, porPais.map(x => `${x.pais}: ${x.c}`).join(', '));
  const numeros = n.panel.ganancia(), estados = b.todos('SELECT estado, COUNT(*) c FROM pedidos GROUP BY estado');
  return { n, casos, numeros, estados };
}
