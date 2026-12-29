// Las 5 tareas de un cliente nuevo, contando toques, campos escritos, pantallas, segundos y tropiezos.
// Sirve para comparar la versión de antes con la de ahora con la misma vara.
// Uso: node pruebas/tareas.js <carpeta de playwright-core> <carpeta de la versión> <antes|ahora> [carpeta para fotos] [lento]
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';

const [pwDir, carpeta, version, salida, lento] = process.argv.slice(2), raiz = resolve(carpeta), ahora = version === 'ahora';
const mod = f => import(pathToFileURL(join(raiz, f)).href);
const { crearConfig } = await mod('src/config.js'), { crearApp } = await mod('src/app.js'), { vueltas, DIRECCION } = await mod('herramientas/escenario.js');
const pw = (await import(pathToFileURL(join(pwDir, 'index.js')).href)).default;
const dir = mkdtempSync(join(tmpdir(), 'ge-tar-')), k = () => randomBytes(32).toString('base64');
const app = crearApp(crearConfig({ BASE_DATOS: join(dir, 'b.db'), RESPALDOS: join(dir, 'r'), CLAVE_DATOS: k(), CLAVE_FIRMA: k(), CLAVE_PAGOS: k(), ESPERA_BASE: '0' }));
await new Promise(ok => app.srv.listen(0, 'localhost', ok));
const url = `http://localhost:${app.srv.address().port}`; if (salida && salida !== '-') mkdirSync(salida, { recursive: true });
const nav = await pw.chromium.launch({ channel: 'chrome' });
const ctx = await nav.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), p = await ctx.newPage(); p.setDefaultTimeout(lento ? 30000 : 12000);
if (lento) { const red = await ctx.newCDPSession(p); await red.send('Network.enable'); await red.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 400e3 / 8, uploadThroughput: 200e3 / 8 }); }

const filas = []; let t;
const listo = async () => { await p.waitForLoadState('networkidle'); await p.waitForFunction(() => document.querySelector('main:not([aria-busy])')); };
const toque = async donde => { await donde.click(); t.toques++; await listo(); };
const escribir = async (donde, texto) => { t.campos++; await donde.fill(texto); };
const elegir = async (donde, v) => { t.campos++; await donde.selectOption(v); };
const tropiezo = que => t.tropiezos.push(que);
const foto = async nombre => { if (salida && salida !== '-') await p.screenshot({ path: join(salida, `${version}-${nombre}.png`), fullPage: false }); };
async function tarea(nombre, f) {
  t = { nombre, toques: 0, campos: 0, tropiezos: [], pantallas: new Set() }; const anota = fr => { if (fr === p.mainFrame()) t.pantallas.add(new URL(p.url()).pathname); }; p.on('framenavigated', anota);
  const inicio = Date.now(); try { await f(); t.logro = true; } catch (e) { t.logro = false; tropiezo('No se pudo: ' + e.message.split('\n')[0]); await foto('ERROR-' + nombre.slice(0, 8)); }
  t.seg = (Date.now() - inicio) / 1000; p.off('framenavigated', anota); filas.push(t);
}
const inicio = async () => { await p.goto(url + '/'); await listo(); };
const buscar = async q => { t.toques++; await p.locator('.busca input').click(); await escribir(p.locator('.busca input'), q); await p.locator('.busca input').press('Enter'); t.toques++; await listo(); await p.waitForTimeout(200); return p.locator('.rejilla .ficha').count(); };
const boton = n => p.getByRole('button', { name: n }), enlace = n => p.getByRole('link', { name: n });

await inicio();
await tarea('1. Buscar unos tenis', async () => {
  for (const palabra of ['zapatillas', 'tennis', 'tenis']) {
    await p.goto(url + '/'); await listo();
    const n = await buscar(palabra), exactos = ahora ? !await p.locator('[data-parecidos]').count() : true;
    if (n && exactos) { if (palabra === 'zapatillas') await foto('1-buscar'); await toque(p.locator('.rejilla .ficha-ir').first()); return; }
    tropiezo(`«${palabra}» no da resultados`); if (palabra === 'zapatillas') await foto('1-buscar');
  }
});
await tarea('2. Comparar 3 parecidos', async () => {
  await inicio();
  await buscar('sartén'); await toque(p.locator('.rejilla .ficha-ir').first());
  if (ahora) {
    for (let i = 0; i < 2; i++) await toque(p.locator('.parecidos button[aria-pressed=false]').first());
    await toque(enlace(/^Comparar/).first()); await p.locator('.comparacion').waitFor(); await foto('2-comparar');
  } else { // no hay forma de verlos juntos: abrir uno, volver, abrir otro y recordar
    for (let i = 0; i < 2; i++) { await toque(boton('Volver').first()); await p.goto(url + '/buscar?cat=cocina'); await listo(); t.toques += 2; await toque(p.locator('.rejilla .ficha-ir').nth(i + 2)); }
    tropiezo('No se pueden ver juntos: hay que recordar los datos'); await foto('2-comparar');
  }
});
const direccion = async () => { for (const [c, v] of Object.entries(DIRECCION.DO(7))) { const x = p.locator(`#envio [name=${c}]`); if (await x.evaluate(e => e.tagName) === 'SELECT') await elegir(x, v); else await escribir(x, v); } };
let numero;
await tarea('3. Comprar por primera vez', async () => {
  await inicio();
  await buscar('sartén'); await toque(p.locator('.rejilla .ficha-ir').first());
  await toque(p.locator('.accion .btn.principal')); await toque(p.locator('#nota a'));
  await foto('3-carrito');
  await toque(boton('Continuar al pago'));
  if (ahora) {
    await escribir(p.locator('#envio [name=correo]'), 'nuevo@ejemplo.test'); await direccion(); await foto('3-direccion');
    await toque(boton('Elegir entrega')); await foto('3-entrega'); await toque(boton('Revisar pedido')); await foto('3-confirmar'); await toque(boton('Confirmar pedido'));
  } else {
    tropiezo('Obliga a crear una cuenta para comprar');
    await toque(p.getByRole('tab', { name: 'Crear cuenta' })); await escribir(p.locator('input[name=nombre]'), 'Cliente Nuevo'); await escribir(p.locator('input[name=correo]'), 'nuevo@ejemplo.test'); await escribir(p.locator('input[name=clave]'), 'contraseña-larga');
    await toque(p.locator('form[data-modo=crear] button[type=submit]'));
    if (!p.url().endsWith('/pagar')) { tropiezo('Al crear la cuenta te manda a «Cuenta» y no al pago'); await toque(p.locator('.pie a[href="/carrito"]')); await toque(boton('Continuar al pago')); }
    await direccion(); await foto('3-direccion'); await toque(boton('Ir a pagar')); await toque(boton('Simular pago aprobado'));
  }
  await p.waitForURL(/\/pedidos\/\d+/); numero = p.url().match(/pedidos\/(\d+)/)[1]; await vueltas(app, 6); await listo(); await foto('3-listo');
});
await tarea('4. Seguir el pedido', async () => {
  await inicio();
  await toque(p.locator('.pie a[href="/pedidos"]'));
  await toque(p.locator('a.pedido').first()); await p.locator('.fecha-grande').waitFor(); await foto('4-seguir');
});
// La entrega la mueve la simulación (no cuenta como toque del cliente)
for (let i = 0; i < 8; i++) { for (const q of app.b.todos('SELECT * FROM paquetes WHERE pedido=?', +numero)) await app.pedidos.demoAvanzar(+numero, q.id).catch(() => {}); await vueltas(app, 2); }
await tarea('5. Devolver', async () => {
  await inicio();
  if (ahora) { await toque(p.locator('.pie a[href="/cuenta"]')); await toque(p.locator('main a[href="/devoluciones"]').first()); await foto('5-devolver'); await toque(p.locator('main summary').first()); }
  else { await toque(p.locator('.pie a[href="/pedidos"]')); await toque(p.locator('a.pedido').first()); await foto('5-devolver'); await toque(p.locator('summary', { hasText: 'Pedir devolución' })); }
  await elegir(p.locator('details[open] select').last(), 'danado'); await toque(boton('Pedir devolución').last());
  await p.waitForFunction(() => /Pedida/.test(document.querySelector('main').innerText)); await foto('5-devuelta');
});
await nav.close(); app.srv.close(); app.srv.closeAllConnections(); app.b.cruda.close(); rmSync(dir, { recursive: true, force: true });
console.log(`\nVersión: ${version}${lento ? ' (internet lento)' : ''}`);
for (const f of filas) console.log(`${f.logro ? 'bien ' : 'FALLO'} ${f.nombre.padEnd(28)} toques ${String(f.toques).padStart(2)} · campos ${String(f.campos).padStart(2)} · pantallas ${f.pantallas.size} · ${f.seg.toFixed(1).padStart(5)} s · tropiezos ${f.tropiezos.length}${f.tropiezos.length ? ': ' + f.tropiezos.join(' | ') : ''}`);
console.log(`TOTAL: ${filas.reduce((s, f) => s + f.toques, 0)} toques, ${filas.reduce((s, f) => s + f.campos, 0)} campos, ${filas.reduce((s, f) => s + f.seg, 0).toFixed(1)} s, ${filas.reduce((s, f) => s + f.tropiezos.length, 0)} tropiezos`);
process.exit(filas.every(f => f.logro) ? 0 : 1);
