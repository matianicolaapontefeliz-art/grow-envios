// Mide el panel y «Mis pedidos» con miles de pedidos simulados (base temporal).
// Uso: node herramientas/milpedidos.js [cuántos] [carpeta de otra versión para comparar]
import { join, resolve, dirname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const cuantos = Number(process.argv[2]) || 3000, raiz = resolve(process.argv[3] || join(dirname(fileURLToPath(import.meta.url)), '..'));
const { preparar, cliente, pagar, variante, vueltas, DIRECCION } = await import(pathToFileURL(join(raiz, 'herramientas/escenario.js')).href);
const n = preparar(), { b } = n, cli = cliente(n, 1), lineas = [{ v: variante(n, 'cocina-1'), c: 1 }], q = n.precios.cotizar('DO', lineas).publico;
const r = n.pedidos.comprar(cli, { clave: 'mil-pedidos-000000001', pais: 'DO', lineas, totalVisto: q.total, direccion: DIRECCION.DO(1) }); pagar(n, r.numero); await vueltas(n, 3);
const copiar = (tabla, columna, i, extra = {}) => { for (const x of b.todos(`SELECT * FROM ${tabla} WHERE ${columna}=?`, r.numero)) { const y = { ...x, ...extra, [columna]: r.numero + i }; if (tabla === 'paquetes') y.id = x.id + i; b.hacer(`INSERT INTO ${tabla}(${Object.keys(y)}) VALUES(${Object.keys(y).map(() => '?')})`, ...Object.values(y)); } };
b.trato(() => { for (let i = 1; i < cuantos; i++) { copiar('pedidos', 'numero', i, { clave: 'copia-' + i, cliente_id: i % 60 ? null : cli }); copiar('paquetes', 'pedido', i); copiar('pagos', 'pedido', i, { sesion: 'copia-' + i }); copiar('pasos', 'pedido', i); n.registrar('prueba', 'copia', String(i)); } });
const medir = (nombre, f) => { const t = performance.now(), x = f(); console.log(`${nombre.padEnd(34)} ${(performance.now() - t).toFixed(0).padStart(6)} ms   ${Math.round(JSON.stringify(x).length / 1024)} KB`); };
console.log(`${cuantos} pedidos · ${raiz}`);
if (n.panel.hoy) { medir('Panel: primera pantalla (hoy)', () => n.panel.hoy()); medir('Panel: ventas', () => n.panel.ventas()); medir('Panel: una página de pedidos', () => n.panel.pedidos({})); } else medir('Panel: abrirlo', () => n.panel.datos());
if (n.panel.hoy) medir('Panel: abrirlo otra vez', () => n.panel.hoy()); else medir('Panel: abrirlo otra vez', () => n.panel.datos());
medir('Mis pedidos (cliente con 50)', () => n.pedidos.mios(cli));
n.limpiar();
