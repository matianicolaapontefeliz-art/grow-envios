// Ajustes comunes: no leen archivos, así que sirven en la computadora y en la nube.
export function ajustes(e = {}) {
  const c = {
    modo: e.MODO || 'demo',
    puerto: Number(e.PUERTO || 4330),
    origen: e.ORIGEN || '', // solo si algún día se publica con https
    claveDatos: Buffer.from(e.CLAVE_DATOS || '', 'base64'),
    claveFirma: Buffer.from(e.CLAVE_FIRMA || '', 'base64'),
    clavePagos: Buffer.from(e.CLAVE_PAGOS || '', 'base64'),
    // Comisión de la pasarela: EJEMPLO. Se cambia por la del contrato real.
    comisionPct: 0.044, comisionFijaUsd: 30,
    valorDiaUsd: 15,          // cuánto "vale" cada día de espera al elegir proveedor (centavos de US$)
    reintentos: 3,            // intentos con un proveedor caído antes de pasar al de respaldo
    esperaBase: Number(e.ESPERA_BASE ?? 5000),
    riesgoMontoUsd: 40000, riesgoLimite: 50,
    diasPerdido: 20, horasSinPagar: 2,
    ahora: e.ahora || (() => Date.now()),
  };
  for (const k of ['claveDatos', 'claveFirma', 'clavePagos']) if (c[k].length !== 32) throw new Error('Falta la clave ' + k);
  if (c.modo !== 'demo') throw new Error('Solo existe el modo demo. Lee docs/VENDER-DE-VERDAD.md');
  return c;
}
