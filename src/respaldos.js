import { mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomBytes } from 'node:crypto';
const GUARDAR = 30, NOMBRE = /^copia-\d{4}-\d{2}-\d{2}\.ge$/;

export function crearRespaldos(b, cripto, cfg) {
  mkdirSync(cfg.respaldos, { recursive: true });
  const listar = () => readdirSync(cfg.respaldos).filter(f => NOMBRE.test(f)).sort();
  return {
    listar,
    hacer(fecha = new Date(cfg.ahora())) { // copia cifrada; una por día, se guardan 30
      const f = join(cfg.respaldos, `copia-${fecha.toISOString().slice(0, 10)}.ge`), tmp = join(cfg.respaldos, 'tmp-' + randomBytes(6).toString('hex'));
      try { b.cruda.exec(`VACUUM INTO '${tmp.replaceAll("'", "''")}'`); writeFileSync(f, cripto.cifrarBuf(readFileSync(tmp))); } finally { rmSync(tmp, { force: true }); }
      for (const v of listar().slice(0, -GUARDAR)) rmSync(join(cfg.respaldos, v));
      return f;
    },
    diaria() { const hoy = `copia-${new Date(cfg.ahora()).toISOString().slice(0, 10)}.ge`; if (!listar().includes(hoy)) return this.hacer(); },
    recuperar(archivo, destino) { if (existsSync(destino)) throw new Error('El destino ya existe; no se pisa.'); writeFileSync(destino, cripto.abrirBuf(readFileSync(archivo))); },
  };
}

// node src/respaldos.js                       hace una copia ahora
// node src/respaldos.js recuperar <copia> <archivo nuevo>
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { crearConfig, leerEnv } = await import('./config.js'), { crearCripto } = await import('./cripto.js'), { abrirBase } = await import('./base.js');
  const cfg = crearConfig(leerEnv()), b = abrirBase(cfg.base), r = crearRespaldos(b, crearCripto(cfg), cfg);
  if (process.argv[2] === 'recuperar') { r.recuperar(process.argv[3], process.argv[4]); console.log('Copia recuperada en ' + process.argv[4]); } else console.log('Copia guardada en ' + r.hacer());
  b.cruda.close();
}
