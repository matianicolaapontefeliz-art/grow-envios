import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { ESQUEMA } from './esquema.js';

export function abrirBase(ruta) {
  mkdirSync(dirname(ruta), { recursive: true });
  const d = new DatabaseSync(ruta);
  d.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=4000;');
  d.exec('BEGIN IMMEDIATE;' + ESQUEMA + ';COMMIT'); // de una sola vez: tabla por tabla tarda segundos
  const p = new Map(), s = q => p.get(q) || (p.set(q, d.prepare(q)), p.get(q));
  let dentro = false;
  return {
    cruda: d,
    uno: (q, ...a) => s(q).get(...a), todos: (q, ...a) => s(q).all(...a), hacer: (q, ...a) => s(q).run(...a),
    // Todo o nada. Si ya hay un trato abierto, se suma a ese.
    trato(f) {
      if (dentro) return f();
      d.exec('BEGIN IMMEDIATE'); dentro = true;
      try { const r = f(); d.exec('COMMIT'); return r; } catch (e) { d.exec('ROLLBACK'); throw e; } finally { dentro = false; }
    },
  };
}
