// Catálogo propio. Las existencias y costos son una COPIA de lo que dice cada proveedor;
// se vuelve a preguntar en vivo justo antes de mandarle el pedido.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ } from './config.js';

export const CATEGORIAS = { ropa: ['Ropa', 'Clothing'], calzado: ['Calzado y bolsos', 'Shoes & bags'], hogar: ['Hogar', 'Home'], cocina: ['Cocina', 'Kitchen'], tecnologia: ['Tecnología', 'Tech'], mascotas: ['Mascotas', 'Pets'], deportes: ['Deportes', 'Sports'], juguetes: ['Juguetes', 'Toys'], belleza: ['Belleza', 'Beauty'], herramientas: ['Herramientas', 'Tools'] };
const leer = f => readFileSync(join(RAIZ, 'datos', f), 'utf8').trim().split(/\r?\n/).map(l => l.split('|'));

export function crearCatalogo(b, prov) {
  if (!b.uno('SELECT 1 x FROM productos')) b.trato(() => {
    const en = Object.fromEntries(leer('ingles.txt').map(x => [x[0], x]));
    leer('productos.txt').forEach(([id, nombre, , costo, eje, valores, , , texto], i) => {
      const [, gramos, etiquetas, nombreEn, textoEn, ejeEn, valoresEn] = en[id];
      b.hacer('INSERT INTO productos(id,orden,cat,nombre,texto,eje,nombre_en,texto_en,eje_en,foto,etiquetas) VALUES(?,?,?,?,?,?,?,?,?,?,?)', id, i, id.split('-')[0], nombre, texto, eje, nombreEn, textoEn, ejeEn, '/fotos/' + id, etiquetas);
      valores.split(',').forEach((v, j) => {
        const [n, extra] = v.split(':'), vid = Number(b.hacer('INSERT INTO variantes(producto_id,nombre,nombre_en,peso) VALUES(?,?,?,?)', id, n, valoresEn.split(',')[j], Math.round(+gramos * (1 + j * 0.15))).lastInsertRowid);
        const usd = Math.round((+costo + (extra || 0) * 0.45) / 60 * 100), sku = `${id}-${j}`;
        const poner = (p, c, hay) => { b.hacer('INSERT INTO sim_stock VALUES(?,?,?,?)', p, sku, c, hay); b.hacer('INSERT INTO enlaces VALUES(?,?,?,?,?)', vid, p, sku, c, hay); };
        poner('origen', usd, (i * 7 + j * 5) % 23 === 0 ? 0 : 40 + (i * 3 + j) % 20);
        if (i % 4 !== 3) poner('cercana', Math.round(usd * 1.18), 15 + (i + j) % 15);
      });
    });
  });
  return {
    async sincronizar() { // trae costos y existencias de cada proveedor activo
      let bien = 0;
      for (const p of prov.activos()) {
        const filas = b.todos('SELECT sku FROM enlaces WHERE proveedor=?', p.id);
        try { const o = await prov.llamar(p.id, 'ofertas', filas.map(f => f.sku)); b.trato(() => { for (const f of filas) b.hacer('UPDATE enlaces SET costo=?,existencia=? WHERE proveedor=? AND sku=?', o[f.sku]?.costo ?? 0, o[f.sku]?.existencia ?? 0, p.id, f.sku); }); bien++; } catch { /* queda anotado en la salud del proveedor */ }
      }
      return bien;
    },
    variante: id => b.uno('SELECT v.id,v.nombre,v.nombre_en,v.peso,p.id producto_id,p.cat,p.nombre producto,p.nombre_en producto_en,p.eje,p.eje_en,p.foto,p.etiquetas,p.ganancia,p.pausado FROM variantes v JOIN productos p ON p.id=v.producto_id WHERE v.id=?', id),
    ofertas: id => b.todos('SELECT proveedor,sku,costo,existencia FROM enlaces WHERE variante_id=?', id),
    productos: () => b.todos('SELECT * FROM productos ORDER BY orden'),
    variantes: pid => b.todos('SELECT * FROM variantes WHERE producto_id=? ORDER BY id', pid),
  };
}
