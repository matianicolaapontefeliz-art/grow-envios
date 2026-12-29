// Fotografía todas las pantallas y mide lo que se puede medir (desborde, botones chicos, texto cortado).
// Uso: node herramientas/capturas.js <carpeta de playwright-core> [proyecto] [salida] [anchos 390,1440]
// Usa datos temporales: nunca toca tu base de datos.
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';

const [pwDir, raiz = '.', salida = 'capturas/ahora', anchos = '390,1440'] = process.argv.slice(2);
const mod = f => import(pathToFileURL(resolve(raiz, f)).href);
const { crearConfig } = await mod('src/config.js'), { crearApp } = await mod('src/app.js'), { totp } = await mod('src/cripto.js');
const { cliente, DIRECCION, pagar, variante, vueltas } = await mod('herramientas/escenario.js');
const pw = (await import(pathToFileURL(join(pwDir, 'index.js')).href)).default;

const dir = mkdtempSync(join(tmpdir(), 'ge-cap-')), k = () => randomBytes(32).toString('base64');
const app = crearApp(crearConfig({ BASE_DATOS: join(dir, 'b.db'), RESPALDOS: join(dir, 'r'), CLAVE_DATOS: k(), CLAVE_FIRMA: k(), CLAVE_PAGOS: k(), ESPERA_BASE: '0' }));
const secreto = app.ponerClave('clave-de-prueba-123');
await new Promise(ok => app.srv.listen(0, 'localhost', ok));
const url = `http://localhost:${app.srv.address().port}`;
mkdirSync(salida, { recursive: true });

// Pedidos de otros clientes para llenar el panel (uno queda con problema)
let n = 100;
for (const [pais, prod] of [['US', 'calzado-1'], ['ES', 'cocina-1'], ['DO', 'hogar-3'], ['US', 'deportes-5']]) {
  const lineas = [{ v: variante(app, prod), c: 1 }], q = app.precios.cotizar(pais, lineas).publico;
  const r = app.pedidos.comprar(cliente(app, ++n), { clave: 'captura-pedido-' + n, pais, lineas, totalVisto: q.total, direccion: DIRECCION[pais](n) });
  pagar(app, r.numero);
  if (prod === 'deportes-5') app.b.hacer("UPDATE sim_stock SET existencia=0 WHERE sku LIKE 'deportes-5-%'");
  await vueltas(app, 6);
}

const nav = await pw.chromium.launch({ channel: 'chrome' }), informe = {};
for (const ancho of anchos.split(',').map(Number)) {
  const movil = ancho < 700;
  const ctx = await nav.newContext({ viewport: { width: ancho, height: movil ? 844 : 900 }, deviceScaleFactor: movil ? 2 : 1, isMobile: movil, hasTouch: movil, serviceWorkers: 'block' });
  const p = await ctx.newPage(), errores = [];
  p.on('pageerror', e => errores.push(e.message));
  const api = (ruta, cuerpo) => p.evaluate(async ([ruta, cuerpo]) => (await fetch('/api/' + ruta, cuerpo === null ? {} : { method: 'POST', headers: { 'content-type': 'application/json', 'x-grow-envios': '1' }, body: JSON.stringify(cuerpo) })).json(), [ruta, cuerpo ?? null]);
  const guardar = (k, v) => p.evaluate(([k, v]) => localStorage.setItem('ge-' + k, JSON.stringify(v)), [k, v]);
  const asentar = async () => {
    await p.waitForLoadState('networkidle'); await p.waitForTimeout(350);
    // pedir todas a la vez con decode() tumba Chrome cuando hay cientos de fotos: se espera a que carguen
    await p.evaluate(async () => { for (const i of document.images) i.loading = 'eager'; await document.fonts.ready; });
    await p.waitForFunction(() => [...document.images].every(i => i.complete || !i.getBoundingClientRect().width), null, { timeout: 15000 }).catch(() => {});
  };
  const foto = async (nombre, entera = true) => {
    await asentar();
    informe[`${ancho}/${nombre}`] = await p.evaluate(() => {
      const ver = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.opacity !== '0'; };
      const nom = e => `${e.tagName.toLowerCase()}.${e.className} «${(e.textContent || e.getAttribute('aria-label') || e.alt || '').trim().slice(0, 28)}»`;
      const chicos = [...document.querySelectorAll('a,button,select,input:not([type=checkbox]):not([type=radio]),textarea,summary')].filter(ver).filter(e => { const r = e.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map(e => `${nom(e)} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`);
      const cortados = [...document.querySelectorAll('body *')].filter(ver).filter(e => !e.closest('.carril,.tira,.categorias,.en-fila,svg')).filter(e => { const s = getComputedStyle(e); return (s.overflow === 'hidden' || s.textOverflow === 'ellipsis' || s.webkitLineClamp !== 'none') && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) && e.textContent.trim(); }).map(nom);
      return { desborde: document.documentElement.scrollWidth - innerWidth, chicos, cortados };
    });
    await p.screenshot({ path: join(salida, `${ancho}-${nombre}.png`), fullPage: entera });
  };
  const ir = async ruta => { await p.goto(url + ruta); await asentar(); };

  await ir('/'); await foto('01-inicio'); await foto('01b-inicio-primera-vista', false);
  await ir('/buscar'); await foto('02-buscar');
  await p.locator('input[type=search]').first().fill('zzzz'); await p.keyboard.press('Enter'); await foto('03-buscar-sin-nada', false);
  await ir('/p/cocina-1'); await foto('04-producto'); await foto('04b-producto-primera-vista', false);
  await ir('/carrito'); await foto('05-carrito-vacio', false);
  const lineas = [{ v: variante(app, 'cocina-1'), c: 1 }, { v: variante(app, 'juguetes-5'), c: 2 }];
  await guardar('carrito', lineas); await ir('/carrito'); await foto('06-carrito');
  await ir('/entrar'); await foto('07-entrar');
  await ir('/cuenta'); await foto('08-cuenta-sin-sesion');
  await ir('/pedidos');
  await api('registro', { nombre: 'María Fernanda de los Ángeles Rodríguez Peña', correo: `persona${ancho}@ejemplo.test`, clave: 'contraseña-larga' });
  await ir('/pedidos'); await foto('09-pedidos-vacio', false);
  await ir('/cuenta'); await foto('10-cuenta-sin-guardados');
  await api('favoritos', { p: 'cocina-1', si: true }); await api('favoritos', { p: 'hogar-6', si: true });
  await ir('/cuenta'); await foto('11-cuenta');
  await ir('/pagar'); await foto('12-pagar');
  const comprar = async (sufijo, items) => {
    const q = await api('cotizar', { pais: 'DO', lineas: items });
    return api('pedidos', { clave: `captura-${ancho}-${sufijo}-000000`, pais: 'DO', lineas: items, totalVisto: q.total, direccion: DIRECCION.DO(ancho) });
  };
  const uno = await comprar('uno', lineas);
  await ir('/pasarela/' + uno.sesion); await foto('13-pasarela');
  await api('demo/pagar', { sesion: uno.sesion, resultado: 'aprobado' }); await vueltas(app, 8);
  for (const q of app.b.todos("SELECT * FROM paquetes WHERE pedido=? AND estado='confirmado'", uno.numero)) app.prov.dar(q.proveedor).simular?.avanzar(`GE-${q.pedido}-${q.id}`);
  await app.pedidos.sincronizar();
  await comprar('dos', [{ v: variante(app, 'hogar-2'), c: 4 }]); // precio grande, sin pagar
  await ir('/pedidos'); await foto('14-pedidos');
  await ir('/pedidos/' + uno.numero); await foto('15-pedido');
  await ir('/legal/devoluciones'); await foto('16-legal');
  await guardar('carrito', []);
  await ir('/panel'); await foto('20-panel-entrar', false);
  // cada código del teléfono sirve una sola vez: para el segundo ancho se usa el siguiente
  await p.locator('[name=clave]').fill('clave-de-prueba-123');
  await p.locator('[name=codigo]').fill(totp(secreto, Math.floor(Date.now() / 30000) + (n > 200 ? 1 : 0))); n += 101;
  await p.locator('form button').click(); await p.locator('#atencion').waitFor(); await p.waitForTimeout(4200);
  await foto('21-panel-resumen'); await foto('21b-panel-primera-vista', false);
  for (const [i, v] of ['Ventas', 'Pedidos', 'Productos', 'Ofertas', 'Clientes', 'Proveedores', 'Ajustes'].entries()) { await p.getByRole('button', { name: v, exact: true }).first().click(); await foto(`2${i + 2}-panel-${v.toLowerCase()}`); }
  if (errores.length) informe[`${ancho}/errores`] = errores;
  await ctx.close();
}
await nav.close(); app.srv.close(); app.b.cruda.close(); rmSync(dir, { recursive: true, force: true });
writeFileSync(join(salida, 'medidas.json'), JSON.stringify(informe, null, 1));
const r = Object.entries(informe).filter(([k]) => !k.endsWith('errores'));
console.log(`${r.length} capturas · con desborde: ${r.filter(([, v]) => v.desborde > 0).length} · botones chicos: ${r.reduce((s, [, v]) => s + v.chicos.length, 0)} · textos cortados: ${r.reduce((s, [, v]) => s + v.cortados.length, 0)}`);
for (const [k, v] of Object.entries(informe)) if (k.endsWith('errores')) console.log(k, v);
