// Dos proveedores INVENTADOS para probar. No compran ni envían nada.
import { azar } from '../cripto.js';
export const PASOS_SIM = ['recibido', 'enviado', 'aduana', 'entregado'];

function simulado(b, Fallo, { id, nombre, prefijo, atiende }) {
  b.hacer('INSERT OR IGNORE INTO sim_estado(proveedor) VALUES(?)', id);
  const modo = () => b.uno('SELECT modo FROM sim_estado WHERE proveedor=?', id).modo;
  const conectar = async () => { if (modo() === 'caido') throw new Fallo('sin_conexion', 'El proveedor no contesta'); };
  const buscar = ref => b.uno('SELECT * FROM sim_pedidos WHERE proveedor=? AND ref=?', id, ref);
  return {
    id, nombre, simulado: true, prefijo, atiende: p => atiende[p] || null,
    async ofertas(skus) { await conectar(); const r = {}; for (const k of skus) { const x = b.uno('SELECT costo,existencia FROM sim_stock WHERE proveedor=? AND sku=?', id, k); if (x) r[k] = { ...x }; } return r; },
    async crear({ ref, lineas }) {
      await conectar();
      if (buscar(ref)) b.hacer('UPDATE sim_pedidos SET llamadas=llamadas+1 WHERE proveedor=? AND ref=?', id, ref); // la misma ref devuelve el pedido que ya existe
      else b.trato(() => {
        for (const l of lineas) if (!b.hacer('UPDATE sim_stock SET existencia=existencia-? WHERE proveedor=? AND sku=? AND existencia>=?', l.c, id, l.sku, l.c).changes) throw new Fallo('agotado', `Sin existencias: ${l.sku}`);
        b.hacer('INSERT INTO sim_pedidos(proveedor,ref,id,estado,lineas) VALUES(?,?,?,?,?)', id, ref, prefijo + azar(6), 'recibido', JSON.stringify(lineas));
      });
      if (modo() === 'corte') { b.hacer("UPDATE sim_estado SET modo='bien' WHERE proveedor=?", id); throw new Fallo('sin_respuesta', 'Se cortó la conexión después de enviar'); }
      return { id: buscar(ref).id };
    },
    async consultar(ref) { await conectar(); const x = buscar(ref); return x && { estado: x.estado, guia: x.guia, transportista: x.guia && 'Transporte de prueba' }; },
    async cancelar(ref) {
      await conectar(); const x = buscar(ref); if (!x || x.estado === 'cancelado') return true; if (x.estado !== 'recibido') return false;
      b.trato(() => { for (const l of JSON.parse(x.lineas)) b.hacer('UPDATE sim_stock SET existencia=existencia+? WHERE proveedor=? AND sku=?', l.c, id, l.sku); b.hacer("UPDATE sim_pedidos SET estado='cancelado' WHERE proveedor=? AND ref=?", id, ref); });
      return true;
    },
    simular: { // botones del modo demo
      modo(m) { b.hacer('UPDATE sim_estado SET modo=? WHERE proveedor=?', m, id); }, leerModo: modo,
      avanzar(ref, a) { const x = buscar(ref); if (!x) return; const n = a || PASOS_SIM[Math.min(3, PASOS_SIM.indexOf(x.estado) + 1)]; b.hacer('UPDATE sim_pedidos SET estado=?, guia=COALESCE(guia,?) WHERE proveedor=? AND ref=?', n, n === 'recibido' ? null : 'DEMO' + azar(7).toUpperCase().replace(/[^A-Z0-9]/g, '0'), id, ref); },
    },
  };
}
const envio = (base, kilo) => gramos => Math.ceil(base + kilo * gramos / 1000);
export const origenDirecto = (b, cfg, F) => simulado(b, F, { id: 'origen', nombre: 'Origen Directo (simulado)', prefijo: 'OD-', atiende: {
  DO: { origen: 'CN', dias: [12, 22], envio: envio(320, 650) }, US: { origen: 'CN', dias: [9, 16], envio: envio(320, 600) }, ES: { origen: 'CN', dias: [10, 18], envio: envio(320, 620) } } });
export const bodegaCercana = (b, cfg, F) => simulado(b, F, { id: 'cercana', nombre: 'Bodega Cercana (simulada)', prefijo: 'BC-', atiende: {
  DO: { origen: 'US', dias: [6, 12], envio: envio(600, 400) }, US: { origen: 'US', dias: [3, 7], envio: envio(400, 120) }, ES: { origen: 'ES', dias: [3, 6], envio: envio(400, 150) } } });
