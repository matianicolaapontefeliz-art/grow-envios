// Ofertas de ejemplo para que la demostración no salga vacía. Se ponen una sola vez; después manda el panel.
const DIA = 864e5;
const NUNCA = new Set(['cocina-1', 'hogar-3']); // se usan en las pruebas automáticas a precio normal

export function sembrarOfertas({ cfg, b, vitrina, ofertas, precios, paises }) {
  if (b.uno("SELECT 1 x FROM marcas WHERE clave='ofertas_demo'")) return;
  const p = paises.leer('DO'); if (!p?.activo) return;
  vitrina.refrescar(); // primero queda anotado el precio normal: es el "precio anterior"
  const porCategoria = new Map();
  for (const e of vitrina.lista('DO')) if (!e.agotado && !NUNCA.has(e.x.id)) (porCategoria.get(e.x.cat) || porCategoria.set(e.x.cat, []).get(e.x.cat)).push(e);
  let n = 0;
  for (const lista of porCategoria.values()) {
    let puestas = 0;
    // de tres en tres para no elegir solo productos vecinos
    for (const e of [...lista].sort((a, c) => (a.x.orden * 7) % 31 - (c.x.orden * 7) % 31 || a.x.orden - c.x.orden)) {
      if (puestas === 3) break;
      const gusta = [30, 25, 20, 15][n % 4];
      const pct = [gusta, 20, 15, 10].find(d => d <= gusta && e.variantes.every(v => precios.rebaja(p, { id: 0, pct: d, inicio: cfg.ahora(), fin: null, quedan: null, permite_perdida: 0 }, v.id, v.total, v.costos)));
      if (!pct) continue;
      // unas terminan en pocos días, otras no tienen final, y una tiene límite de unidades
      const fin = n % 3 === 0 ? cfg.ahora() + (2 + (n % 8)) * DIA : null, limite = n === 4 ? 5 : null;
      ofertas.crear(e.x.id, { pct, inicio: cfg.ahora(), fin, limite }, false);
      puestas++; n++;
    }
  }
  b.hacer("INSERT OR IGNORE INTO marcas VALUES('ofertas_demo',?)", cfg.ahora());
}
