// PAGOS SIMULADOS. Imita a una pasarela autorizada: la tarjeta se escribiría en la página de ELLOS,
// y aquí solo llega un aviso firmado que dice "aprobado" o "rechazado". Nunca vemos ni guardamos una tarjeta.
import { createHmac } from 'node:crypto';
import { azar, igual } from '../cripto.js';
export function pagosSimulados(b, cfg) {
  const firmar = crudo => createHmac('sha256', cfg.clavePagos).update(crudo).digest('hex');
  return {
    simulado: true,
    crearSesion: () => 'demo_' + azar(18),
    verificar: (crudo, firma) => igual(firmar(crudo), firma || ''),
    reembolsar({ clave, ref, monto }) { b.hacer('INSERT OR IGNORE INTO sim_reembolsos VALUES(?,?,?)', clave, ref, monto); return 'demo-reembolso-' + clave; }, // misma clave = un solo reembolso
    simularAviso({ sesion, monto, moneda, resultado, paisTarjeta }) { const crudo = JSON.stringify({ id: 'ev_' + azar(9), sesion, monto, moneda, resultado, paisTarjeta, ref: 'demo-pago-' + azar(6) }); return { crudo, firma: firmar(crudo) }; },
  };
}
