// Dos proveedores INVENTADOS para probar. No compran ni envían nada.
import { azar } from '../cripto.js';
export const PASOS_SIM = ['recibido', 'enviado', 'en_pais', 'aduana', 'reparto', 'entregado'];
// Si no sale de su país, no hay llegada ni aduana
const pasosPara = zona => zona?.local ? PASOS_SIM.filter(p => p !== 'en_pais' && p !== 'aduana') : PASOS_SIM;
function lugarDe(paso, ruta) {
  const salida = ruta[0] || '', llegada = ruta[ruta.length - 1] || '';
  return { enviado: 'salida|' + salida, en_pais: 'aeropuerto|' + llegada, aduana: 'aduanas|' + llegada, reparto: 'reparto|@destino', entregado: 'destino|@destino' }[paso];
}

function simulado(b, cfg, Fallo, { id, nombre, prefijo, atiende }) {
  b.hacer('INSERT OR IGNORE INTO sim_estado(proveedor) VALUES(?)', id);
  const modo = () => b.uno('SELECT modo FROM sim_estado WHERE proveedor=?', id).modo;
  const conectar = async () => { if (modo() === 'caido') throw new Fallo('sin_conexion', 'El proveedor no contesta'); };
  const buscar = ref => b.uno('SELECT * FROM sim_pedidos WHERE proveedor=? AND ref=?', id, ref);
  return {
    id, nombre, simulado: true, prefijo, atiende: p => atiende[p] || null,
    async ofertas(skus) { await conectar(); const r = {}; for (const k of skus) { const x = b.uno('SELECT costo,existencia FROM sim_stock WHERE proveedor=? AND sku=?', id, k); if (x) r[k] = { ...x }; } return r; },
    async crear({ ref, lineas, pais }) {
      await conectar();
      if (pais) b.hacer('INSERT OR IGNORE INTO sim_rutas VALUES(?,?,?)', id, ref, pais);
      if (buscar(ref)) b.hacer('UPDATE sim_pedidos SET llamadas=llamadas+1 WHERE proveedor=? AND ref=?', id, ref); // la misma ref devuelve el pedido que ya existe
      else b.trato(() => {
        for (const l of lineas) if (!b.hacer('UPDATE sim_stock SET existencia=existencia-? WHERE proveedor=? AND sku=? AND existencia>=?', l.c, id, l.sku, l.c).changes) throw new Fallo('agotado', `Sin existencias: ${l.sku}`);
        b.hacer('INSERT INTO sim_pedidos(proveedor,ref,id,estado,lineas) VALUES(?,?,?,?,?)', id, ref, prefijo + azar(6), 'recibido', JSON.stringify(lineas));
      });
      if (modo() === 'corte') { b.hacer("UPDATE sim_estado SET modo='bien' WHERE proveedor=?", id); throw new Fallo('sin_respuesta', 'Se cortó la conexión después de enviar'); }
      return { id: buscar(ref).id };
    },
    async consultar(ref) { await conectar(); const x = buscar(ref); return x && { estado: x.estado, guia: x.guia, transportista: x.guia && 'Transporte de prueba', eventos: b.todos('SELECT paso,cuando,lugar FROM sim_eventos WHERE proveedor=? AND ref=? ORDER BY cuando,rowid', id, ref).map(e => ({ ...e })) }; },
    async cancelar(ref) {
      await conectar(); const x = buscar(ref); if (!x || x.estado === 'cancelado') return true; if (x.estado !== 'recibido') return false;
      b.trato(() => { for (const l of JSON.parse(x.lineas)) b.hacer('UPDATE sim_stock SET existencia=existencia+? WHERE proveedor=? AND sku=?', l.c, id, l.sku); b.hacer("UPDATE sim_pedidos SET estado='cancelado' WHERE proveedor=? AND ref=?", id, ref); });
      return true;
    },
    simular: { // botones del modo demo
      modo(m) { b.hacer('UPDATE sim_estado SET modo=? WHERE proveedor=?', m, id); }, leerModo: modo,
      avanzar(ref, a) {
        const x = buscar(ref); if (!x || x.estado === 'cancelado') return;
        const zona = atiende[b.uno('SELECT pais FROM sim_rutas WHERE proveedor=? AND ref=?', id, ref)?.pais || 'DO'], pasos = pasosPara(zona);
        const n = a || pasos[Math.min(pasos.length - 1, pasos.indexOf(x.estado) + 1)];
        for (const paso of pasos.slice(pasos.indexOf(x.estado) + 1, pasos.indexOf(n) + 1)) b.hacer('INSERT OR IGNORE INTO sim_eventos VALUES(?,?,?,?,?)', id, ref, paso, cfg.ahora(), lugarDe(paso, zona?.ruta || []));
        b.hacer('UPDATE sim_pedidos SET estado=?, guia=COALESCE(guia,?) WHERE proveedor=? AND ref=?', n, n === 'recibido' ? null : 'DEMO' + azar(7).toUpperCase().replace(/[^A-Z0-9]/g, '0'), id, ref);
      },
    },
  };
}
const envio = (base, kilo) => gramos => Math.ceil(base + kilo * gramos / 1000);
export const origenDirecto = (b, cfg, F) => simulado(b, cfg, F, { id: 'origen', nombre: 'Origen Directo (simulado)', prefijo: 'OD-', atiende: {
  DO: { origen: 'CN', dias: [12, 22], envio: envio(320, 650), ruta: ['Shenzhen', 'Hong Kong', 'Miami', 'Santo Domingo'] },
  US: { origen: 'CN', dias: [9, 16], envio: envio(320, 600), ruta: ['Shenzhen', 'Hong Kong', 'Los Ángeles'] },
  ES: { origen: 'CN', dias: [10, 18], envio: envio(320, 620), ruta: ['Shenzhen', 'Hong Kong', 'Madrid'] } } });
export const bodegaCercana = (b, cfg, F) => simulado(b, cfg, F, { id: 'cercana', nombre: 'Bodega Cercana (simulada)', prefijo: 'BC-', atiende: {
  DO: { origen: 'US', dias: [6, 12], envio: envio(600, 400), ruta: ['Miami', 'Santo Domingo'] },
  US: { origen: 'US', dias: [3, 7], envio: envio(400, 120), local: true, ruta: ['Dallas'] },
  ES: { origen: 'ES', dias: [3, 6], envio: envio(400, 150), local: true, ruta: ['Madrid'] } } });
