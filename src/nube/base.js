// La misma base de datos, pero dentro de un Durable Object (SQLite en Cloudflare).
import { ESQUEMA } from '../esquema.js';

export const baseNube = almacen => () => {
  const sql = almacen.sql, filas = (q, a) => sql.exec(q, ...a).toArray();
  sql.exec(ESQUEMA);
  return {
    uno: (q, ...a) => filas(q, a)[0],
    todos: (q, ...a) => filas(q, a),
    hacer(q, ...a) { filas(q, a); const r = sql.exec('SELECT changes() c, last_insert_rowid() i').one(); return { changes: r.c, lastInsertRowid: r.i }; },
    trato: f => almacen.transactionSync(f),
  };
};
