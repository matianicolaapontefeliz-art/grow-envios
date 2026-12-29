// OFERTAS. Dos reglas que no se rompen:
//  1) el "precio anterior" es un precio que de verdad existió: se guarda cada precio normal y se usa
//     el más bajo de los 30 días antes de que empezara la oferta;
//  2) si la oferta venció, se agotó su límite o dejó de ser una rebaja, se cobra el precio normal.
import { Fallo, entero } from '../fallo.js';

const DIA = 864e5;
export const VENTANA = 30 * DIA; // cuánto hacia atrás se mira para el precio anterior

export function crearOfertas({ cfg, b }) {
  const ahora = () => cfg.ahora(); let version = 1;
  // Unidades ya compradas con la oferta. Un pedido que venció o se canceló las devuelve.
  const usadas = id => b.uno("SELECT COALESCE(SUM(u.unidades),0) n FROM oferta_usos u JOIN pedidos p ON p.numero=u.pedido WHERE u.oferta=? AND p.estado NOT IN ('vencido','cancelado')", id).n;
  const vigente = o => !o.anulada && o.inicio <= ahora() && (o.fin === null || ahora() < o.fin);
  const quedan = o => o.limite === null ? null : Math.max(0, o.limite - usadas(o.id));

  return {
    usadas, version: () => version,
    // Las que se pueden usar ahora mismo, por producto
    activas() {
      const m = new Map();
      for (const o of b.todos('SELECT * FROM ofertas WHERE anulada=0 AND inicio<=? AND (fin IS NULL OR fin>?) ORDER BY pct, id', ahora(), ahora())) {
        const q = quedan(o); if (q === 0) continue;
        m.set(o.producto_id, { ...o, quedan: q }); // si hay varias, gana el descuento más grande
      }
      return m;
    },
    // Guarda el precio normal solo cuando cambia
    anotar(variante, pais, precio, ultimo = this.ultimo(variante, pais)) {
      if (ultimo !== precio) b.hacer('INSERT INTO precios VALUES(?,?,?,?)', variante, pais, precio, ahora());
    },
    ultimos: pais => new Map(b.todos('SELECT variante_id v, precio FROM precios WHERE pais=? ORDER BY desde, rowid', pais).map(x => [x.v, x.precio])),
    ultimo: (variante, pais) => b.uno('SELECT precio FROM precios WHERE variante_id=? AND pais=? ORDER BY desde DESC, rowid DESC LIMIT 1', variante, pais)?.precio ?? null,
    // El precio normal más bajo que estuvo puesto entre (inicio - 30 días) y el inicio
    anterior(variante, pais, inicio) {
      const hasta = Math.min(inicio, ahora()), desde = hasta - VENTANA;
      const enVentana = b.uno('SELECT MIN(precio) p FROM precios WHERE variante_id=? AND pais=? AND desde>? AND desde<=?', variante, pais, desde, hasta).p;
      const yaPuesto = b.uno('SELECT precio FROM precios WHERE variante_id=? AND pais=? AND desde<=? ORDER BY desde DESC, rowid DESC LIMIT 1', variante, pais, desde)?.precio;
      const lista = [enVentana, yaPuesto].filter(x => x != null);
      return lista.length ? Math.min(...lista) : null;
    },
    // Precio con oferta para un artículo, o null si no hay rebaja verdadera
    calcular(o, variante, pais, normal, redondeo) {
      const antes = this.anterior(variante, pais, o.inicio); if (antes == null) return null;
      const precio = Math.floor(antes * (100 - o.pct) / 100 / redondeo) * redondeo;
      if (precio <= 0 || precio >= normal) return null;
      const pct = Math.round((1 - precio / antes) * 100); // se calcula aquí, en el servidor
      return pct >= 1 ? { id: o.id, precio, antes, pct, fin: o.fin, quedan: o.quedan ?? quedan(o), permite: !!o.permite_perdida } : null;
    },
    usar(pedido, id, unidades) { version++; b.hacer('INSERT INTO oferta_usos VALUES(?,?,?) ON CONFLICT(pedido,oferta) DO UPDATE SET unidades=unidades+excluded.unidades', pedido, id, unidades); },
    validar(d) {
      const pct = entero(d.pct, 1, 90, 'descuento'), inicio = entero(d.inicio, 0, 4e12, 'inicio');
      const fin = d.fin === null || d.fin === undefined ? null : entero(d.fin, 0, 4e12, 'final');
      if (fin !== null && (fin <= inicio || fin <= ahora())) throw new Fallo(400, 'CAMPO', { campo: 'final' });
      const limite = d.limite === null || d.limite === undefined ? null : entero(d.limite, 1, 100000, 'limite');
      return { pct, inicio: Math.max(inicio, ahora()), fin, limite }; // no se puede fechar hacia atrás
    },
    crear(producto, { pct, inicio, fin, limite }, permite) {
      version++;
      return b.trato(() => {
        b.hacer('UPDATE ofertas SET anulada=1 WHERE producto_id=? AND anulada=0', producto); // una sola a la vez por producto
        return Number(b.hacer('INSERT INTO ofertas(producto_id,pct,inicio,fin,limite,permite_perdida,creada) VALUES(?,?,?,?,?,?,?)', producto, pct, inicio, fin, limite, permite ? 1 : 0, ahora()).lastInsertRowid);
      });
    },
    anular(id) { version++; if (!b.hacer('UPDATE ofertas SET anulada=1 WHERE id=? AND anulada=0', id).changes) throw new Fallo(404, 'NO_EXISTE'); },
    lista: () => b.todos('SELECT o.*, p.nombre, p.foto FROM ofertas o JOIN productos p ON p.id=o.producto_id ORDER BY o.anulada, o.creada DESC, o.id DESC LIMIT 200')
      .map(o => ({ ...o, usadas: usadas(o.id), estado: o.anulada ? 'quitada' : o.inicio > ahora() ? 'programada' : o.fin !== null && o.fin <= ahora() ? 'vencida' : o.limite !== null && usadas(o.id) >= o.limite ? 'agotada' : vigente(o) ? 'activa' : 'quitada' })),
  };
}
