// Catálogo propio. Las existencias y costos son una COPIA de lo que dice cada proveedor;
// se vuelve a preguntar en vivo justo antes de mandarle el pedido.
export const CATEGORIAS = { ropa: ['Ropa', 'Clothing'], calzado: ['Calzado y bolsos', 'Shoes & bags'], hogar: ['Hogar', 'Home'], cocina: ['Cocina', 'Kitchen'], tecnologia: ['Tecnología', 'Tech'], mascotas: ['Mascotas', 'Pets'], deportes: ['Deportes', 'Sports'], juguetes: ['Juguetes', 'Toys'], belleza: ['Belleza', 'Beauty'], herramientas: ['Herramientas', 'Tools'] };
// Un artículo de cada lado sin existencias, para que se vea cómo queda "Agotado"
const AGOTADOS = new Set(['hogar-14', 'juguetes-15']);
const DIA = 864e5, HORA = 36e5;

export function crearCatalogo(b, prov, cfg) {
  const leer = f => cfg.plataforma.leerDatos(f).trim().split(/\r?\n/).map(l => l.split('|'));
  // Todos los productos en una sola forma: los 60 primeros vienen en dos archivos y los nuevos en uno
  function datos() {
    const en = Object.fromEntries(leer('ingles.txt').map(x => [x[0], x])), med = Object.fromEntries(leer('medidas.txt').map(x => [x[0], x]));
    const primeros = leer('productos.txt').map(([id, nombre, , costo, eje, valores, , , texto]) => {
      const [, gramos, etiquetas, nombreEn, textoEn, ejeEn, valoresEn] = en[id];
      return { id, nombre, costo, gramos, etiquetas, eje, valores, texto, medidas: med[id][1], nombreEn, textoEn, ejeEn, valoresEn, medidasEn: med[id][2] };
    });
    const nuevos = leer('productos2.txt').map(([id, nombre, costo, gramos, etiquetas, eje, valores, texto, medidas, nombreEn, textoEn, ejeEn, valoresEn, medidasEn]) => ({ id, nombre, costo, gramos, etiquetas, eje, valores, texto, medidas, nombreEn, textoEn, ejeEn, valoresEn, medidasEn, nuevo: true }));
    return [...primeros, ...nuevos];
  }
  // Se puede repetir sin problema: solo agrega lo que falta
  if (b.uno('SELECT COUNT(*) n FROM detalles').n < b.uno('SELECT COUNT(*) n FROM productos').n || !b.uno("SELECT 1 x FROM marcas WHERE clave='catalogo200'")) b.trato(() => {
    const hay = new Set(b.todos('SELECT id FROM productos').map(x => x.id)), conDetalle = new Set(b.todos('SELECT producto_id p FROM detalles').map(x => x.p));
    datos().forEach((d, i) => {
      // "creado" ordena las novedades: los primeros 60 son los más viejos; los nuevos quedan repartidos entre categorías
      if (!conDetalle.has(d.id)) b.hacer('INSERT INTO detalles SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM productos WHERE id=?)', d.id, d.medidas, d.medidasEn, 0, d.id);
      if (hay.has(d.id)) return;
      b.hacer('INSERT INTO productos(id,orden,cat,nombre,texto,eje,nombre_en,texto_en,eje_en,foto,etiquetas) VALUES(?,?,?,?,?,?,?,?,?,?,?)', d.id, i, d.id.split('-')[0], d.nombre, d.texto, d.eje, d.nombreEn, d.textoEn, d.ejeEn, '/fotos/' + d.id, d.etiquetas);
      b.hacer('INSERT OR REPLACE INTO detalles VALUES(?,?,?,?)', d.id, d.medidas, d.medidasEn, d.nuevo ? cfg.ahora() - DIA - (i * 37 % 140) * HORA : 0);
      d.valores.split(',').forEach((v, j) => {
        const [n, extra] = v.split(':'), vid = Number(b.hacer('INSERT INTO variantes(producto_id,nombre,nombre_en,peso) VALUES(?,?,?,?)', d.id, n, d.valoresEn.split(',')[j], Math.round(+d.gramos * (1 + j * 0.15))).lastInsertRowid);
        const usd = Math.round((+d.costo + (extra || 0) * 0.45) / 60 * 100), sku = `${d.id}-${j}`, no = AGOTADOS.has(d.id);
        const poner = (p, c, hay) => { b.hacer('INSERT OR IGNORE INTO sim_stock VALUES(?,?,?,?)', p, sku, c, hay); b.hacer('INSERT INTO enlaces VALUES(?,?,?,?,?)', vid, p, sku, c, hay); };
        poner('origen', usd, no || (i * 7 + j * 5) % 23 === 0 ? 0 : 40 + (i * 3 + j) % 20);
        if (i % 4 !== 3) poner('cercana', Math.round(usd * 1.18), no ? 0 : 15 + (i + j) % 15);
      });
    });
    b.hacer("INSERT OR IGNORE INTO marcas VALUES('catalogo200',?)", cfg.ahora());
  });
  return {
    async sincronizar() { // trae costos y existencias de cada proveedor activo
      let bien = 0, cambios = 0;
      for (const p of prov.activos()) {
        const filas = b.todos('SELECT sku FROM enlaces WHERE proveedor=?', p.id);
        try { const o = await prov.llamar(p.id, 'ofertas', filas.map(f => f.sku)); b.trato(() => { for (const f of filas) { const c = o[f.sku]?.costo ?? 0, e = o[f.sku]?.existencia ?? 0; cambios += b.hacer('UPDATE enlaces SET costo=?,existencia=? WHERE proveedor=? AND sku=? AND (costo!=? OR existencia!=?)', c, e, p.id, f.sku, c, e).changes; }; }); bien++; } catch { /* queda anotado en la salud del proveedor */ }
      }
      return { bien, cambios };
    },
    variante: id => b.uno('SELECT v.id,v.nombre,v.nombre_en,v.peso,p.id producto_id,p.cat,p.nombre producto,p.nombre_en producto_en,p.eje,p.eje_en,p.foto,p.etiquetas,p.ganancia,p.pausado FROM variantes v JOIN productos p ON p.id=v.producto_id WHERE v.id=?', id),
    ofertas: id => b.todos('SELECT proveedor,sku,costo,existencia FROM enlaces WHERE variante_id=?', id),
    productos: () => b.todos('SELECT p.*, COALESCE(d.creado,0) creado FROM productos p LEFT JOIN detalles d ON d.producto_id=p.id ORDER BY p.orden'),
    producto: id => b.uno('SELECT p.*, d.medidas, d.medidas_en FROM productos p LEFT JOIN detalles d ON d.producto_id=p.id WHERE p.id=?', id),
    todasLasVariantes: () => b.todos('SELECT * FROM variantes ORDER BY id'),
    variantes: pid => b.todos('SELECT * FROM variantes WHERE producto_id=? ORDER BY id', pid),
  };
}
