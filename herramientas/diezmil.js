// Llena una base TEMPORAL con miles de productos simulados y mide cuánto tarda la tienda.
// Uso: node herramientas/diezmil.js [cuántos] [carpeta de otra versión para comparar]
// Nunca toca los datos de verdad: trabaja en una carpeta temporal que se borra al final.
import { mkdtempSync, rmSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';

const COSAS = {
  ropa: ['Camisa', 'Vestido', 'Gorra', 'Bufanda', 'Correa', 'Sombrero'], calzado: ['Tenis', 'Sandalias', 'Botas', 'Bolso', 'Mochila', 'Maleta'],
  hogar: ['Lámpara', 'Cojín', 'Espejo', 'Reloj', 'Mesa', 'Toalla'], cocina: ['Sartén', 'Olla', 'Taza', 'Vajilla', 'Licuadora', 'Cuchillo'],
  tecnologia: ['Audífonos', 'Cargador', 'Soporte', 'Funda', 'Teclado', 'Micrófono'], mascotas: ['Cama', 'Rascador', 'Plato', 'Transportadora', 'Arenero', 'Juguete'],
  deportes: ['Colchoneta', 'Mancuerna', 'Carpa', 'Cuerda', 'Candado', 'Pesa'], juguetes: ['Peluche', 'Rompecabezas', 'Pizarra', 'Camión', 'Muñeca', 'Instrumento'],
  belleza: ['Joyero', 'Brocha', 'Peine', 'Organizador', 'Plancha', 'Estuche'], herramientas: ['Martillo', 'Pinza', 'Broca', 'Escalera', 'Llave', 'Manguera'],
};
const COLORES = ['negro', 'azul', 'rojo', 'verde', 'blanco', 'gris', 'amarillo', 'rosado', 'morado', 'beige'], COMO = ['clásico', 'ligero', 'plegable', 'resistente', 'compacto', 'grande', 'moderno', 'suave', 'de viaje', 'reforzado'];

// Productos inventados con la misma forma que los de verdad: 2 opciones, 1 o 2 proveedores
export function sembrar(b, cuantos) {
  const cats = Object.keys(COSAS), hay = b.uno('SELECT COUNT(*) n FROM productos').n;
  b.trato(() => {
    for (let i = hay; i < cuantos; i++) {
      const cat = cats[i % 10], cosa = COSAS[cat][Math.floor(i / 10) % 6], id = `sim-${i}`, nombre = `${cosa} ${COMO[Math.floor(i / 60) % 10]} ${COLORES[Math.floor(i / 600) % 10]} ${i}`;
      b.hacer('INSERT INTO productos(id,orden,cat,nombre,texto,eje,nombre_en,texto_en,eje_en,foto,etiquetas) VALUES(?,?,?,?,?,?,?,?,?,?,?)', id, i, cat, nombre, 'Producto simulado para probar la velocidad.', 'Tamaño', 'Item ' + i, 'Simulated item.', 'Size', `/fotos/${cat}-${1 + i % 20}`, '');
      b.hacer('INSERT INTO detalles(producto_id,medidas,medidas_en,creado) VALUES(?,?,?,?)', id, '10 × 10 cm', '10 × 10 cm', i);
      for (let j = 0; j < 2; j++) {
        const v = Number(b.hacer('INSERT INTO variantes(producto_id,nombre,nombre_en,peso) VALUES(?,?,?,?)', id, j ? 'Grande' : 'Pequeño', j ? 'Large' : 'Small', 200 + (i * 13) % 900).lastInsertRowid);
        const costo = 200 + (i * 37 + j * 90) % 2600;
        for (const p of i % 4 === 3 ? ['origen'] : ['origen', 'cercana']) { b.hacer('INSERT INTO sim_stock VALUES(?,?,?,?)', p, `${id}-${j}`, costo, 30); b.hacer('INSERT INTO enlaces(variante_id,proveedor,sku,costo,existencia) VALUES(?,?,?,?,?)', v, p, `${id}-${j}`, costo, 30); }
      }
    }
  });
}

async function medir() {
  const cuantos = Number(process.argv[2]) || 10000, raiz = resolve(process.argv[3] || join(dirname(fileURLToPath(import.meta.url)), '..'));
  const mod = f => import(pathToFileURL(join(raiz, f)).href), { crearConfig } = await mod('src/config.js'), { crearApp } = await mod('src/app.js'), { crearNucleo } = await mod('src/nucleo.js');
  const dir = mkdtempSync(join(tmpdir(), 'ge-mil-')), k = () => randomBytes(32).toString('base64'), claves = { CLAVE_DATOS: k(), CLAVE_FIRMA: k(), CLAVE_PAGOS: k() };
  const conf = () => crearConfig({ BASE_DATOS: join(dir, 'b.db'), RESPALDOS: join(dir, 'r'), ...claves });
  const tiempo = async (nombre, f) => { const t = performance.now(), r = await f(), ms = performance.now() - t; console.log(`${nombre.padEnd(46)} ${ms.toFixed(0).padStart(7)} ms${r ? '   ' + r : ''}`); return ms; };
  const n = crearNucleo(conf()); sembrar(n.b, cuantos); n.b.cruda.close();
  let app; console.log(`${cuantos} productos · ${raiz}`);
  await tiempo('Encender la tienda', async () => { app = crearApp(conf()); });
  await tiempo('Encenderla otra vez', async () => { app.b.cruda.close(); app = crearApp(conf()); });
  await new Promise(ok => app.srv.listen(0, 'localhost', ok));
  const url = `http://localhost:${app.srv.address().port}`, pedir = async ruta => { const r = await fetch(url + ruta, { headers: { 'accept-encoding': 'br' } }), t = await r.text(); return `${r.status} · ${Math.round(t.length / 1024)} KB sin comprimir`; };
  await tiempo('Portada, primera vez', () => pedir('/api/tienda'));
  await tiempo('Portada, segunda vez', () => pedir('/api/tienda'));
  if (app.buscador) {
    for (const q of ['zapatillas', 'tennis', 'lampara azul', 'zzzzqqq']) await tiempo(`Buscar «${q}»`, () => pedir('/api/catalogo?q=' + encodeURIComponent(q)));
    await tiempo('Categoría con filtros', () => pedir('/api/catalogo?cat=ropa&color=negro&orden=menor'));
    await tiempo('Sugerencias «aud»', () => pedir('/api/sugerir?q=aud'));
  }
  await tiempo('Página de un producto', () => pedir('/api/producto/cocina-1'));
  // Con el reloj del servidor ocupado nadie más puede comprar: por eso importa cuánto bloquea
  const tope = Number(process.env.TOPE_SYNC || 45000);
  await tiempo('Sincronizar existencias', async () => { const t = Date.now(); const r = await Promise.race([app.catalogo.sincronizar().then(() => ''), new Promise(ok => setTimeout(() => ok('CORTADO'), tope))]); return r || (Date.now() - t > tope ? 'demasiado lento' : ''); });
  await tiempo('Cambiar la ganancia de 1 producto', () => { app.b.hacer("UPDATE productos SET ganancia=70 WHERE id='cocina-1'"); if (app.vitrina.actualizar) app.vitrina.actualizar(['cocina-1']); else app.vitrina.refrescar(); });
  await tiempo('Lista de productos del panel', () => `${app.panel.productos(app.panel.masProductos ? {} : '', 0).total} en total`);
  app.srv.close(); app.srv.closeAllConnections(); app.b.cruda.close(); rmSync(dir, { recursive: true, force: true });
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) { await medir(); process.exit(0); }
