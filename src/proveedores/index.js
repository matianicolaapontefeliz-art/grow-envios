// CONEXIONES CON PROVEEDORES. Para agregar uno: crear su archivo con estas funciones y sumarlo a CONEXIONES.
//   id, nombre, simulado, atiende(pais) -> { origen, transportista, dias:[min,max], envio(gramos) en centavos US$ } | null
//   ofertas([sku])                 -> { sku: { costo, existencia } }
//   crear({ref,lineas,direccion})  -> { id }      MISMA ref = MISMO pedido, nunca otro
//   consultar(ref)                 -> { estado, guia, transportista, url?, eventos?, motivo?, nuevaFecha? } | null
//        estado: recibido | enviado | en_pais | aduana | reparto | entregado | cancelado
//        eventos: [{ paso, cuando (ms), lugar }]   url: página https del transportista para esa guía
//        motivo y nuevaFecha (ms): solo si el paquete va atrasado
//   cancelar(ref)                  -> true | false (false: ya salió)
// Cuando algo sale mal lanzan FalloProveedor con uno de estos tipos:
//   sin_conexion   el pedido NO salió de aquí: es seguro probar con otro
//   sin_respuesta  NO se sabe si llegó: solo se puede repetir con el mismo proveedor y la misma ref
//   agotado / rechazado   respuesta clara: no lo tomó
import { origenDirecto, bodegaCercana } from './simulados.js';

export class FalloProveedor extends Error { constructor(tipo, detalle = '') { super(detalle || tipo); this.tipo = tipo; } }
const CONEXIONES = [origenDirecto, bodegaCercana];

export function crearProveedores(b, cfg) {
  const m = new Map(CONEXIONES.map(f => { const p = f(b, cfg, FalloProveedor); return [p.id, p]; }));
  for (const id of m.keys()) b.hacer('INSERT OR IGNORE INTO proveedores(id) VALUES(?)', id);
  const estado = id => b.uno('SELECT * FROM proveedores WHERE id=?', id);
  return {
    estados: () => new Map(b.todos('SELECT * FROM proveedores').map(x => [x.id, x])), // la salud de todos, en una consulta
    dar: id => m.get(id), todos: () => [...m.values()], activos: () => [...m.values()].filter(p => estado(p.id).activo), estado,
    async llamar(id, funcion, ...a) { // toda llamada pasa por aquí: tiempo máximo y salud del proveedor
      let reloj;
      try {
        const r = await Promise.race([m.get(id)[funcion](...a), new Promise((_, no) => { reloj = setTimeout(() => no(new FalloProveedor('sin_respuesta', 'Tardó más de 10 segundos')), 10000); })]);
        b.hacer('UPDATE proveedores SET fallas=0,error=NULL,visto=? WHERE id=?', cfg.ahora(), id); return r;
      } catch (e) {
        const f = e instanceof FalloProveedor ? e : new FalloProveedor('sin_respuesta', e.message); // lo desconocido se trata como dudoso
        if (f.tipo.startsWith('sin_')) b.hacer('UPDATE proveedores SET fallas=fallas+1,error=? WHERE id=?', f.message, id);
        throw f;
      } finally { clearTimeout(reloj); }
    },
  };
}
