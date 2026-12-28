import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
// Datos y claves viven FUERA del proyecto (y de OneDrive): así no se suben a la nube junto con sus llaves.
export const PRIVADO = process.env.GE_PRIVADO || join(process.env.LOCALAPPDATA || homedir(), 'GROW-Envios');

export function leerEnv() {
  const f = join(PRIVADO, '.env');
  mkdirSync(PRIVADO, { recursive: true });
  if (!existsSync(f)) writeFileSync(f, `PUERTO=4330\nCLAVE_DATOS=${randomBytes(32).toString('base64')}\nCLAVE_FIRMA=${randomBytes(32).toString('base64')}\nCLAVE_PAGOS=${randomBytes(32).toString('base64')}\n`, { mode: 0o600 });
  return Object.fromEntries(readFileSync(f, 'utf8').split(/\r?\n/).filter(l => /^[A-Z_]+=/.test(l)).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
}

export function crearConfig(e = {}) {
  const c = {
    modo: e.MODO || 'demo',
    puerto: Number(e.PUERTO || 4330),
    base: e.BASE_DATOS || join(PRIVADO, 'grow-envios.db'),
    respaldos: e.RESPALDOS || join(PRIVADO, 'respaldos'),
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
  for (const k of ['claveDatos', 'claveFirma', 'clavePagos']) if (c[k].length !== 32) throw new Error('Falta una clave en ' + join(PRIVADO, '.env'));
  if (c.modo !== 'demo') throw new Error('Solo existe el modo demo. Lee docs/VENDER-DE-VERDAD.md');
  return c;
}
