// Registro de cambios encadenado: cada línea lleva un sello que depende de la anterior.
// Si alguien toca una línea vieja en la base, revisar() lo descubre.
export function crearRegistro(b, cripto, cfg) {
  const sello = (antes, r) => cripto.firma(`registro|${antes}|${r.cuando}|${r.quien}|${r.accion}|${r.detalle}`);
  return {
    anotar(quien, accion, detalle = '') {
      const r = { cuando: cfg.ahora(), quien, accion, detalle: String(detalle).slice(0, 500) }, u = b.uno('SELECT sello FROM registro ORDER BY id DESC LIMIT 1');
      b.hacer('INSERT INTO registro(cuando,quien,accion,detalle,sello) VALUES(?,?,?,?,?)', r.cuando, r.quien, r.accion, r.detalle, sello(u?.sello || '', r));
    },
    ultimos: n => b.todos('SELECT id,cuando,quien,accion,detalle FROM registro ORDER BY id DESC LIMIT ?', n),
    revisar() { let a = ''; for (const r of b.todos('SELECT * FROM registro ORDER BY id')) { if (sello(a, r) !== r.sello) return { bien: false, id: r.id }; a = r.sello; } return { bien: true }; },
  };
}
