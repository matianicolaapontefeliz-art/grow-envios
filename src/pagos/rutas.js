import { PAISES } from '../paises.js';
import { Fallo } from '../fallo.js';

export const rutasPagos = ({ b, pagos, pedidos }) => [
  { ruta: 'POST /api/pagos/aviso', firmada: true, f: ({ crudo, cabeceras }) => pedidos.confirmarPago(crudo, cabeceras['x-firma']) },
  // Pasarela simulada: hace de "página del banco". No pide ni recibe tarjeta.
  { ruta: 'POST /api/demo/pagar', quien: 'c', f: ({ cli, d }) => {
    const g = b.uno('SELECT g.*, p.pais FROM pagos g JOIN pedidos p ON p.numero=g.pedido WHERE g.sesion=? AND p.cliente_id=?', String(d.sesion), cli); if (!g) throw new Fallo(404, 'NO_EXISTE');
    const a = pagos.simularAviso({ sesion: g.sesion, monto: g.monto, moneda: g.moneda, resultado: d.resultado === 'aprobado' ? 'aprobado' : 'rechazado', paisTarjeta: PAISES[d.paisTarjeta] ? d.paisTarjeta : g.pais });
    return pedidos.confirmarPago(a.crudo, a.firma);
  } },
];
