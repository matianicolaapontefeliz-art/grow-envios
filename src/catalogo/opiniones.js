// RESEÑAS Y PREGUNTAS. Solo puede reseñar quien compró y recibió el producto. Las reseñas de compras
// simuladas se guardan marcadas y NO se muestran en la tienda: allí solo salen las de compras reales.
import { Fallo, texto, entero } from '../fallo.js';

export function crearOpiniones({ cfg, b, pagos }) {
  let notas = null; // producto → { media, n }
  const VISIBLE = 'de_prueba=0 AND oculta=0';
  const recibio = (n, producto) => b.uno("SELECT 1 x FROM paquetes q, json_each(q.lineas) l JOIN variantes v ON v.id=json_extract(l.value,'$.v') WHERE q.pedido=? AND q.estado='entregado' AND v.producto_id=?", n, producto);
  return {
    resumen(id) { notas ||= new Map(b.todos(`SELECT producto_id p, AVG(nota) m, COUNT(*) n FROM resenas WHERE ${VISIBLE} GROUP BY producto_id`).map(x => [x.p, { media: Math.round(x.m * 10) / 10, n: x.n }])); return notas.get(id) || null; },
    de: id => ({
      resenas: b.todos(`SELECT nombre,nota,texto,creado FROM resenas WHERE producto_id=? AND ${VISIBLE} ORDER BY creado DESC LIMIT 20`, id).map(x => ({ ...x })),
      preguntas: b.todos('SELECT texto,respuesta,creado,respondido FROM preguntas WHERE producto_id=? AND respuesta IS NOT NULL ORDER BY respondido DESC LIMIT 20', id).map(x => ({ ...x })), // solo salen las que respondiste
    }),
    // Productos de un pedido que ya llegaron y no tienen reseña
    porResenar: (n, productos) => productos.filter(p => recibio(n, p) && !b.uno('SELECT 1 x FROM resenas WHERE pedido=? AND producto_id=?', n, p)),
    resenar(n, cli, nombre, d) {
      const p = texto(d.producto, 40, 1, 'producto'), nota = entero(d.nota, 1, 5, 'nota'), t = d.texto ? texto(d.texto, 600, 0, 'texto') : '';
      if (!recibio(n, p)) throw new Fallo(409, 'SOLO_COMPRAS');
      if (!b.hacer('INSERT OR IGNORE INTO resenas(producto_id,pedido,cliente_id,nombre,nota,texto,de_prueba,creado) VALUES(?,?,?,?,?,?,?,?)', p, n, cli, nombre.split(' ')[0].slice(0, 30), nota, t, pagos.simulado ? 1 : 0, cfg.ahora()).changes) throw new Fallo(409, 'YA_RESENASTE');
      notas = null; return { visible: !pagos.simulado };
    },
    preguntar(id, cli, d) {
      if (!b.uno('SELECT 1 x FROM productos WHERE id=?', id)) throw new Fallo(404, 'NO_EXISTE');
      b.hacer('INSERT INTO preguntas(producto_id,cliente_id,texto,creado) VALUES(?,?,?,?)', id, cli, texto(d.texto, 300, 5, 'pregunta'), cfg.ahora()); return {};
    },
    responder(id, respuesta) { if (!b.hacer('UPDATE preguntas SET respuesta=?, respondido=? WHERE id=?', texto(respuesta, 600, 2, 'respuesta'), cfg.ahora(), id).changes) throw new Fallo(404, 'NO_EXISTE'); },
    descartar(id) { b.hacer('DELETE FROM preguntas WHERE id=? AND respuesta IS NULL', id); },
    ocultar(id, si) { b.hacer('UPDATE resenas SET oculta=? WHERE id=?', si ? 1 : 0, id); notas = null; },
    pendientes: () => b.todos('SELECT q.id,q.producto_id,q.texto,q.creado,p.nombre,p.foto FROM preguntas q JOIN productos p ON p.id=q.producto_id WHERE q.respuesta IS NULL ORDER BY q.creado LIMIT 50').map(x => ({ ...x })),
    todas: () => b.todos('SELECT r.id,r.nombre,r.nota,r.texto,r.de_prueba,r.oculta,r.creado,r.pedido,p.nombre producto FROM resenas r JOIN productos p ON p.id=r.producto_id ORDER BY r.creado DESC LIMIT 100').map(x => ({ ...x })),
  };
}
