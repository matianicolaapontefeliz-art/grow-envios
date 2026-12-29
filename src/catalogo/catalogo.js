// Catálogo propio. Las existencias y costos son una COPIA de lo que dice cada proveedor;
// se vuelve a preguntar en vivo justo antes de mandarle el pedido.
import { clasificar } from './categorias.js';

// Un artículo de cada lado sin existencias, para que se vea cómo queda "Agotado"
const AGOTADOS = new Set(['hogar-14', 'juguetes-15']);
const DIA = 864e5, HORA = 36e5, TANDA = 500;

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
  // Los productos sin lugar en la tienda se colocan en su subcategoría
  function ordenar() {
    b.trato(() => { for (const p of b.todos('SELECT id,cat,nombre FROM productos WHERE id NOT IN (SELECT producto_id FROM clasificacion)')) b.hacer('INSERT INTO clasificacion VALUES(?,?,?)', p.id, ...clasificar(p.id, p.cat, p.nombre)); });
  }
  ordenar();
  // Fichas cuya foto se cambió por otra más nítida de un modelo parecido: el texto dice lo que se ve
  if (!b.uno("SELECT 1 x FROM marcas WHERE clave='fotos-nitidas'")) b.trato(() => {
    const cambian = new Set(['tecnologia-19', 'mascotas-1', 'mascotas-4', 'mascotas-8', 'mascotas-9', 'juguetes-20']);
    for (const d of datos()) if (cambian.has(d.id)) {
      b.hacer('UPDATE productos SET nombre=?,texto=?,nombre_en=?,texto_en=? WHERE id=?', d.nombre, d.texto, d.nombreEn, d.textoEn, d.id);
      b.hacer('UPDATE detalles SET medidas=?,medidas_en=? WHERE producto_id=?', d.medidas, d.medidasEn, d.id);
      const hay = b.todos('SELECT id FROM variantes WHERE producto_id=? ORDER BY id', d.id), en = d.valoresEn.split(',');
      d.valores.split(',').forEach((v, j) => { if (hay[j]) b.hacer('UPDATE variantes SET nombre=?,nombre_en=? WHERE id=?', v.split(':')[0], en[j], hay[j].id); });
    }
    b.hacer("INSERT OR IGNORE INTO marcas VALUES('fotos-nitidas',?)", cfg.ahora());
  });
  // De cada foto: su medida más grande y una vista previa diminuta para mostrar mientras llega (la prepara herramientas/fotos.py)
  const vistas = new Map(leer('fotos-listas.txt').map(([id, mayor, previa]) => ['/fotos/' + id, [+mayor, previa]]));
  // Productos con recorte transparente (los prepara herramientas/recortes.py). Los demás se muestran enteros sobre blanco
  const recortes = new Set(leer('recortes.txt').map(([id]) => '/fotos/' + id));

  let version = 1, memoria = null;
  const FICHA = 'SELECT p.*, p.cat tipo, c.cat, c.sub, COALESCE(d.creado,0) creado FROM productos p JOIN clasificacion c ON c.producto_id=p.id LEFT JOIN detalles d ON d.producto_id=p.id';
  // Productos con sus opciones y lo que ofrece cada proveedor, en pocas consultas: Map(id → { x, variantes:[{…, ofertas}] })
  function leerProductos(ids) {
    const m = new Map(), de = new Map();
    const juntar = (ps, vs, es) => {
      for (const x of ps) m.set(x.id, { x, variantes: [] });
      for (const v of vs) { const y = { ...v, ofertas: [] }; de.set(v.id, y); m.get(v.producto_id)?.variantes.push(y); }
      for (const e of es) de.get(e.variante_id)?.ofertas.push(e);
    };
    if (!ids) juntar(b.todos(FICHA + ' ORDER BY p.orden'), b.todos('SELECT * FROM variantes ORDER BY id'), b.todos('SELECT variante_id,proveedor,sku,costo,existencia FROM enlaces ORDER BY variante_id,proveedor'));
    else for (const id of ids) juntar(b.todos(FICHA + ' WHERE p.id=?', id), b.todos('SELECT * FROM variantes WHERE producto_id=? ORDER BY id', id), b.todos('SELECT e.variante_id,e.proveedor,e.sku,e.costo,e.existencia FROM enlaces e JOIN variantes v ON v.id=e.variante_id WHERE v.producto_id=? ORDER BY e.variante_id,e.proveedor', id));
    return m;
  }

  return {
    // Trae costos y existencias de cada proveedor activo. Solo escribe lo que cambió y dice qué productos fueron.
    async sincronizar() {
      let bien = 0; const cambiados = new Set();
      for (const p of prov.activos()) {
        const filas = b.todos('SELECT e.sku,e.costo,e.existencia,v.producto_id FROM enlaces e JOIN variantes v ON v.id=e.variante_id WHERE e.proveedor=?', p.id);
        try {
          for (let i = 0; i < filas.length; i += TANDA) {
            const tanda = filas.slice(i, i + TANDA), o = await prov.llamar(p.id, 'ofertas', tanda.map(f => f.sku));
            const nuevos = tanda.map(f => ({ ...f, c: o[f.sku]?.costo ?? 0, e: o[f.sku]?.existencia ?? 0 })).filter(f => f.c !== f.costo || f.e !== f.existencia);
            if (nuevos.length) b.trato(() => { for (const f of nuevos) { b.hacer('UPDATE enlaces SET costo=?,existencia=? WHERE proveedor=? AND sku=?', f.c, f.e, p.id, f.sku); cambiados.add(f.producto_id); } });
            if (filas.length > TANDA) await new Promise(ok => setTimeout(ok)); // entre tanda y tanda se atiende a los clientes
          }
          bien++;
        } catch { /* queda anotado en la salud del proveedor */ }
      }
      return { bien, cambios: cambiados.size, cambiados: [...cambiados] };
    },
    leerProductos, ordenar, vista: foto => vistas.get(foto), recorte: foto => recortes.has(foto),
    // Nombres, textos y opciones de todos: para el buscador y los filtros
    todo: () => memoria ||= leerProductos(),
    version: () => version,
    cambio() { version++; memoria = null; }, // llamar si se agregan productos o cambian sus textos
    variante: id => b.uno('SELECT v.id,v.nombre,v.nombre_en,v.peso,p.id producto_id,p.cat,p.nombre producto,p.nombre_en producto_en,p.eje,p.eje_en,p.foto,p.etiquetas,p.ganancia,p.pausado FROM variantes v JOIN productos p ON p.id=v.producto_id WHERE v.id=?', id),
    ofertas: id => b.todos('SELECT proveedor,sku,costo,existencia FROM enlaces WHERE variante_id=?', id),
    productos: () => b.todos(FICHA + ' ORDER BY p.orden'),
    producto: id => b.uno('SELECT p.*, c.cat, c.sub, d.medidas, d.medidas_en FROM productos p JOIN clasificacion c ON c.producto_id=p.id LEFT JOIN detalles d ON d.producto_id=p.id WHERE p.id=?', id),
    variantes: pid => b.todos('SELECT * FROM variantes WHERE producto_id=? ORDER BY id', pid),
  };
}
