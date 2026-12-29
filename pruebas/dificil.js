// Lo difícil: teclado, internet lento, señal que se corta, dos toques seguidos y cambios en grupo en el panel.
// Uso: node pruebas/dificil.js <carpeta de playwright-core>
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';
import { crearConfig } from '../src/config.js';
import { crearApp } from '../src/app.js';
import { totp } from '../src/cripto.js';
import { DIRECCION, variante } from '../herramientas/escenario.js';

const pw = (await import(pathToFileURL(join(process.argv[2], 'index.js')).href)).default;
const dir = mkdtempSync(join(tmpdir(), 'ge-dif-')), k = () => randomBytes(32).toString('base64');
const app = crearApp(crearConfig({ BASE_DATOS: join(dir, 'b.db'), RESPALDOS: join(dir, 'r'), CLAVE_DATOS: k(), CLAVE_FIRMA: k(), CLAVE_PAGOS: k(), ESPERA_BASE: '0' })), secreto = app.ponerClave('clave-de-prueba-123');
await new Promise(ok => app.srv.listen(0, 'localhost', ok));
const url = `http://localhost:${app.srv.address().port}`, nav = await pw.chromium.launch({ channel: 'chrome' }); let mal = 0, hechas = 0;
const caso = (n, bien, d = '') => { hechas++; if (!bien) mal++; console.log(`${bien ? 'bien ' : 'FALLO'} ${n}${d ? '  [' + d + ']' : ''}`); };
const parte = async (nombre, f) => { const ctx = await nav.newContext({ viewport: { width: 390, height: 780 }, serviceWorkers: 'block' }), p = await ctx.newPage(); p.setDefaultTimeout(25000); const errores = []; p.on('pageerror', e => errores.push(e.message)); try { await f(p, ctx); } catch (e) { caso(nombre + ' terminó', false, e.message.split('\n')[0]); } caso(nombre + ': sin errores de JavaScript', !errores.length, errores.join(' | ')); await ctx.close(); };
const listo = async p => { await p.waitForLoadState('networkidle'); await p.waitForFunction(() => document.querySelector('main:not([aria-busy])')); };
const conCarrito = async (p, prod = 'cocina-1') => { await p.goto(url + '/ayuda'); await p.evaluate(v => localStorage.setItem('ge-carrito', JSON.stringify([{ v, c: 1 }])), variante(app, prod)); await p.goto(url + '/pagar'); await p.locator('#envio').waitFor(); };
const llenar = async (p, i) => { await p.locator('#envio [name=correo]').fill(`dificil${i}@ejemplo.test`); for (const [c, v] of Object.entries(DIRECCION.DO(i))) { const x = p.locator(`#envio [name=${c}]`); if (await x.evaluate(e => e.tagName) === 'SELECT') await x.selectOption(v); else await x.fill(v); } };
const pedidos = () => app.b.uno('SELECT COUNT(*) n FROM pedidos').n;

/* Solo con el teclado, de la portada hasta el pedido hecho */
const teclado = parte('teclado', async p => {
  await p.goto(url); await listo(p);
  const ir = async (sel, tope = 90) => { for (let i = 0; i < tope; i++) { await p.keyboard.press('Tab'); if (await p.evaluate(s => document.activeElement?.matches(s), sel)) return i + 1; } throw new Error('Con Tab no se llega a ' + sel); };
  await ir('.busca input', 12); await p.keyboard.type('sarten'); await p.locator('.sugerencia', { hasText: 'Sartén' }).first().waitFor(); await p.keyboard.press('ArrowDown');
  caso('teclado: la flecha baja a las sugerencias', await p.evaluate(() => document.activeElement.matches('.sugerencia'))); await p.keyboard.press('Escape'); await p.keyboard.press('Enter'); await listo(p);
  await ir('.rejilla .ficha'); await p.keyboard.press('Enter'); await listo(p); await ir('.accion .btn');
  caso('teclado: se ve dónde está el foco', await p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none')); await p.keyboard.press('Enter');
  await ir('a[href="/carrito"]'); await p.keyboard.press('Enter'); await listo(p); await ir('.lado .btn.principal'); await p.keyboard.press('Enter'); await p.locator('#envio').waitFor();
  await llenar(p, 1); await p.locator('#envio [name=provincia]').focus(); await ir('button[form=envio]'); await p.keyboard.press('Enter'); await p.waitForURL('**paso=entrega'); await listo(p);
  await p.locator('input[name=entrega]').first().focus(); await ir('.accion .btn'); await p.keyboard.press('Enter'); await p.waitForURL('**paso=confirmar'); await listo(p); await ir('.accion .btn'); await p.keyboard.press('Enter');
  await p.waitForURL('**/pedidos/*'); caso('teclado: compra completa sin ratón', true);
});

/* Dos toques seguidos, y la señal que se corta justo al confirmar */
const cortes = (async () => { await teclado; await parte('cortes', async (p, ctx) => {
  await conCarrito(p); await llenar(p, 2); await ctx.setOffline(true); await p.getByRole('button', { name: 'Elegir entrega' }).click(); await p.locator('#nota.mal').waitFor();
  caso('sin señal: avisa y conserva lo escrito', (await p.locator('#nota').innerText()).includes('No hay conexión') && await p.locator('#envio [name=calle]').inputValue() === 'Calle de prueba 2'); await ctx.setOffline(false);
  await p.getByRole('button', { name: 'Elegir entrega' }).click(); await p.getByRole('button', { name: 'Revisar pedido' }).click(); await p.getByRole('button', { name: 'Confirmar pedido' }).waitFor();
  const antes = pedidos(); let cortar = true;
  await p.route('**/api/pedidos', async r => { if (cortar && r.request().method() === 'POST') { cortar = false; await r.fetch(); return r.abort(); } return r.continue(); }); // el pedido llega al servidor, pero la respuesta se pierde
  await p.getByRole('button', { name: 'Confirmar pedido' }).click(); await p.locator('#nota.mal').waitFor(); caso('respuesta perdida: el pedido ya existe', pedidos() === antes + 1);
  await p.getByRole('button', { name: 'Confirmar pedido' }).dblclick(); await p.waitForURL('**/pedidos/*'); await listo(p); caso('reintento y doble toque: sigue siendo 1 solo pedido', pedidos() === antes + 1 && (await p.locator('main').innerText()).includes('Recibimos tu pedido'));
  caso('no queda la cédula en el navegador', !await p.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }).includes('40200000004')));
  await p.locator('.codigo code').waitFor(); const codigo = await p.locator('.codigo code').innerText(), n = new URL(p.url()).pathname.split('/').pop();
  await ctx.clearCookies(); await p.goto(url + '/encontrar'); await p.locator('[name=numero]').fill(n); await p.locator('[name=codigo]').fill(codigo); await p.getByRole('button', { name: 'Ver mi pedido' }).click(); await p.waitForURL('**/pedidos/' + n); caso('otro aparato: encuentra el pedido con su código', true);
}); })();

/* Internet lento (3G: 400 kb/s y 400 ms) */
const lento = parte('lento', async (p, ctx) => {
  const red = await ctx.newCDPSession(p); await red.send('Network.enable'); await red.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 400e3 / 8, uploadThroughput: 200e3 / 8 });
  const t = Date.now(); await p.goto(url, { waitUntil: 'commit' }); await p.locator('.ficha .precio-ficha').first().waitFor(); const seg = (Date.now() - t) / 1000; caso('lento: se ven productos y precios en menos de 8 s', seg < 8, seg.toFixed(1) + ' s');
  await p.goto(url + '/c/cocina', { waitUntil: 'commit' }); await p.locator('.esq,.ficha').first().waitFor(); await p.locator('.ficha').first().waitFor(); await p.getByRole('button', { name: /^Filtros/ }).click();
  await p.locator('[data-grupo=material] button').first().click(); await p.locator('[data-grupo=material] button').nth(1).click(); await p.locator('.chip').nth(1).waitFor(); await p.waitForTimeout(1500);
  const n = parseInt(await p.locator('.titulo-lista .gris').innerText(), 10), q = Object.fromEntries(new URL(p.url()).searchParams); caso('lento: dos filtros seguidos muestran lo correcto', n === app.estante.consultar(app.paises.leer('DO'), { cat: 'cocina', ...q }).total, `${n}`);
});

/* Panel: atención, búsqueda rápida y cambios en grupo */
const panel = parte('panel', async p => {
  await p.goto(url + '/panel'); await p.locator('[name=clave]').fill('clave-de-prueba-123'); await p.locator('[name=codigo]').fill(totp(secreto, Math.floor(Date.now() / 30000))); await p.getByRole('button', { name: 'Entrar' }).click();
  await p.locator('#atencion').waitFor(); caso('panel: lo primero es lo que necesita atención', await p.evaluate(() => document.querySelector('.contenido h2').textContent.startsWith('Necesita tu atención')));
  const quieto = async () => { await p.waitForLoadState('networkidle'); await p.waitForTimeout(400); };
  await p.locator('.busca-panel input').fill('sarten'); await p.locator('.busca-panel .sugerencia').first().click(); await p.locator('.contenido h1', { hasText: 'Productos' }).waitFor(); await p.locator('.fila-producto').first().waitFor(); caso('panel: la búsqueda rápida abre el producto', await p.locator('.fila-producto').count() === 1);
  await p.getByRole('button', { name: 'Productos', exact: true }).click(); await quieto(); await p.getByLabel('Categoría').first().selectOption('mascotas'); await quieto(); await p.getByLabel('Elegir los de esta página').check(); await p.getByText('20 elegidos').waitFor();
  await p.getByLabel('Qué quieres hacer').selectOption('pausar'); await p.getByRole('button', { name: 'Aplicar a 20 productos' }).click(); await p.waitForFunction(() => /20 productos cambiados/.test(document.getElementById('nota').innerText));
  caso('panel: pausar 20 productos de una vez', app.b.uno("SELECT COUNT(*) n FROM productos WHERE pausado=1").n === 20 && app.estante.consultar(app.paises.leer('DO'), { cat: 'mascotas' }).total === 0); await quieto();
  await p.getByLabel('Categoría').first().selectOption(''); await quieto(); await p.getByLabel('Elegir los de esta página').check(); await p.getByRole('button', { name: 'Elegir los 200 de este filtro' }).click(); await p.getByLabel('Qué quieres hacer').selectOption('vender'); await p.getByRole('button', { name: 'Aplicar a 200 productos' }).click(); caso('panel: con muchos pide confirmar', await p.getByRole('button', { name: /Toca otra vez/ }).count() === 1 && app.b.uno('SELECT COUNT(*) n FROM productos WHERE pausado=1').n === 20);
  await p.getByRole('button', { name: /Toca otra vez/ }).click(); await p.waitForFunction(() => /200 productos cambiados/.test(document.getElementById('nota').innerText)); caso('panel: 200 productos de una vez', app.b.uno('SELECT COUNT(*) n FROM productos WHERE pausado=1').n === 0);
  await p.setViewportSize({ width: 360, height: 740 }); caso('panel a 360 px: nada se sale', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});
await Promise.all([teclado, cortes, lento.then(() => panel)]);
await nav.close(); app.srv.close(); app.srv.closeAllConnections(); app.b.cruda.close(); rmSync(dir, { recursive: true, force: true });
console.log(`\n${hechas - mal} de ${hechas} bien`); process.exit(mal ? 1 : 0);
