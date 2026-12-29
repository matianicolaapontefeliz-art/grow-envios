import { readFile } from 'node:fs/promises';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { ajustes } from './ajustes.js';
import { abrirBase } from './base.js';
import { crearRespaldos } from './respaldos.js';

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
// Datos y claves viven FUERA del proyecto (y de OneDrive): así no se suben a la nube junto con sus llaves.
export const PRIVADO = process.env.GE_PRIVADO || join(process.env.LOCALAPPDATA || homedir(), 'GROW-Envios');

export function leerEnv() {
  const f = join(PRIVADO, '.env');
  mkdirSync(PRIVADO, { recursive: true });
  if (!existsSync(f)) writeFileSync(f, `PUERTO=4330\nCLAVE_DATOS=${randomBytes(32).toString('base64')}\nCLAVE_FIRMA=${randomBytes(32).toString('base64')}\nCLAVE_PAGOS=${randomBytes(32).toString('base64')}\n`, { mode: 0o600 });
  return Object.fromEntries(readFileSync(f, 'utf8').split(/\r?\n/).filter(l => /^[A-Z_]+=/.test(l)).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
}

// Lo que depende de la computadora: base en un archivo, copias en disco y archivos del proyecto
export const PLATAFORMA = {
  abrirBase, crearRespaldos,
  leerDatos: f => readFileSync(join(RAIZ, 'datos', f), 'utf8'),
  // Lista cerrada: nada fuera de /public se puede pedir. Las fotos son miles: se anotan aquí y se leen solo al pedirlas.
  leerPublicos(d = join(RAIZ, 'public')) {
    return readdirSync(d, { withFileTypes: true }).flatMap(f => {
      const r = join(d, f.name), ruta = '/' + relative(join(RAIZ, 'public'), r).replaceAll('\\', '/');
      return f.isDirectory() ? this.leerPublicos(r) : [[ruta, ruta.startsWith('/fotos/') ? { leer: () => readFile(r), sello: () => { const e = statSync(r); return `${e.size}-${Math.round(e.mtimeMs)}`; } } : readFileSync(r)]];
    });
  },
};

export function crearConfig(e = {}) {
  return { ...ajustes(e), base: e.BASE_DATOS || join(PRIVADO, 'grow-envios.db'), respaldos: e.RESPALDOS || join(PRIVADO, 'respaldos'), plataforma: PLATAFORMA };
}
