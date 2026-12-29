// Recorrido en un Chrome con tamaño de celular. Uso: node pruebas/navegador.js <carpeta de playwright-core> [chrome|iphone]
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { mkdirSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';
import { crearConfig, RAIZ } from '../src/config.js';
import { crearApp } from '../src/app.js';
import { totp } from '../src/cripto.js';
import { cliente, DIRECCION, pagar, variante, vueltas } from '../herramientas/escenario.js';

const pw = (await import(pathToFileURL(join(process.argv[2], 'index.js')).href)).default, iphone = process.argv[3] === 'iphone';
const dir = mkdtempSync(join(tmpdir(), 'ge-web-')), k = () => randomBytes(32).toString('base64');
const app = crearApp(crearConfig({ BASE_DATOS: join(dir, 'b.db'), RESPALDOS: join(dir, 'r'), CLAVE_DATOS: k(), CLAVE_FIRMA: k(), CLAVE_PAGOS: k(), ESPERA_BASE: '0' }));
const secreto = app.ponerClave('clave-de-prueba-123');
await new Promise(ok => app.srv.listen(0, 'localhost', ok));
const url = `http://localhost:${app.srv.address().port}`, fotos = join(RAIZ, 'capturas', 'navegador'); mkdirSync(fotos, { recursive: true });
const nav = iphone ? await pw.webkit.launch() : await pw.chromium.launch({ channel: 'chrome' });
const ctx = await nav.newContext(iphone ? pw.devices['iPhone 13'] : pw.devices['Pixel 7']);
const p = await ctx.newPage(), errores = [], casos = [];
p.on('pageerror', e => errores.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/401|402|409|ERR_INTERNET_DISCONNECTED|Failed to fetch/.test(m.text()) && !(iphone && /^Refused to apply a stylesheet/.test(m.text()))) errores.push(m.text()); });
// En Safari, la propia captura de pantalla intenta poner un estilo y la tienda lo bloquea: no es un error de la tienda (Chrome sí lo vigila)
const caso = (n, bien, d = '') => { casos.push(bien); console.log(`${bien ? 'BIEN ' : 'FALLA'}  ${n}${d ? '  [' + d + ']' : ''}`); };
const foto = async (n, completa) => { await p.evaluate(() => document.fonts.ready); await p.waitForFunction(() => [...document.images].filter(i => { const r = i.getBoundingClientRect(); return r.width && r.top < innerHeight && r.left < innerWidth; }).every(i => i.complete)); const antes = p.viewportSize(); if (completa) { const alto = await p.evaluate(() => document.documentElement.scrollHeight); await p.setViewportSize({ width: antes.width, height: Math.max(antes.height, alto) }); } await p.waitForFunction(() => getComputedStyle(document.getElementById('nota')).visibility === 'hidden'); await p.screenshot({ path: join(fotos, `${iphone ? 'iphone-' : ''}${n}.png`) }); if (completa) await p.setViewportSize(antes); };
const fotosBien = async n => caso(`${n}: las fotos no salen estiradas`, await p.evaluate(() => [...document.querySelectorAll('main img')].filter(i => i.naturalWidth && i.getBoundingClientRect().width).every(i => { const r = i.getBoundingClientRect(); return ['contain', 'cover'].includes(getComputedStyle(i).objectFit) || Math.abs(r.width / r.height - i.naturalWidth / i.naturalHeight) < 0.03; })));
const sinDesborde = async n => caso(`${n}: nada se sale de la pantalla`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

try {
  await p.goto(url); await p.getByRole('heading', { name: 'Compra fácil. Te llega a casa.' }).waitFor(); await p.locator('.ficha img').first().waitFor();
  await p.waitForTimeout(600); await foto('1-inicio'); await sinDesborde('Inicio'); await fotosBien('Inicio');
  await p.goto(url + '/buscar?q=sartén'); await p.locator('.ficha', { hasText: 'Sartén' }).first().click(); await p.getByRole('button', { name: 'Agregar al carrito' }).waitFor(); await foto('2-producto'); await sinDesborde('Producto'); await fotosBien('Producto');
  caso('Producto: el botón de agregar se ve entero, sin taparlo el menú', await p.evaluate(() => { const b = document.querySelector('.accion .btn').getBoundingClientRect(), m = document.querySelector('.pie').getBoundingClientRect(); return b.bottom <= m.top && b.top >= 0; }));
  await p.getByText('ya incluido en el precio').waitFor(); caso('Producto: muestra fecha de entrega y costo de envío', (await p.locator('.datos').first().innerText()).includes('Llega entre'));
  await p.getByRole('button', { name: 'Agregar al carrito' }).click();
  await p.goto(url + '/p/hogar-3'); await p.getByRole('button', { name: 'Agregar al carrito' }).click();
  await p.locator('nav.pie a', { hasText: 'Carrito' }).click(); await p.getByText('Total a pagar').waitFor(); await p.waitForTimeout(500); await foto('3-carrito', true); await sinDesborde('Carrito');
  await p.getByRole('button', { name: 'Continuar al pago' }).click();
  await p.locator('[name=provincia]').waitFor(); caso('Se compra sin crear cuenta', !await p.locator('input[type=password]').count());
  for (const [c, v] of [['correo', 'prueba@ejemplo.test'], ['nombre', 'Persona de Prueba'], ['telefono', '809-555-0142'], ['documento', '402-0000000-4'], ['calle', 'Calle El Sol 10'], ['ciudad', 'Santiago']]) await p.locator(`#envio [name=${c}]`).fill(v);
  await p.locator('[name=provincia]').selectOption('Santiago');
  await p.reload(); await p.locator('[name=provincia]').waitFor(); caso('Si se recarga la página no se pierde lo escrito', await p.locator('#envio [name=calle]').inputValue() === 'Calle El Sol 10' && await p.locator('#envio [name=correo]').inputValue() === 'prueba@ejemplo.test');
  await p.getByRole('button', { name: 'Elegir entrega' }).click(); await p.getByRole('button', { name: 'Revisar pedido' }).click(); await p.getByLabel('Pago rechazado').check(); await p.getByRole('button', { name: 'Confirmar pedido' }).click(); await p.getByText('El pago no pasó').waitFor();
  caso('Pago rechazado se le explica al cliente', true);
  await p.getByRole('button', { name: 'Pagar ahora' }).click(); await p.getByRole('button', { name: 'Simular pago aprobado' }).click(); await p.locator('.tiempo').waitFor();
  caso('Compra completa desde el celular', /pedidos\/\d+/.test(p.url()));
  await p.waitForTimeout(4200); await foto('5-mi-pedido', true); await sinDesborde('Pedido');

  // Otros países
  await p.locator('nav.pie a', { hasText: 'Inicio' }).click(); await p.locator('header select').selectOption('US'); await p.getByRole('heading', { name: 'Shop easy. It arrives at your door.' }).waitFor();
  caso('Estados Unidos: inglés y dólares', (await p.locator('.ficha .precio-ficha').first().evaluate(e => e.lastChild.textContent)).startsWith('$'));
  await p.locator('header select').selectOption('ES'); await p.getByRole('heading', { name: 'Compra fácil. Te llega a casa.' }).waitFor();
  caso('España: español y euros', (await p.locator('.ficha .precio-ficha').first().textContent()).includes('€'));
  await p.locator('header select').selectOption('DO');

  // Instalación
  await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.locator('.ficha').first().waitFor();
  if (!iphone) {
    const cdp = await ctx.newCDPSession(p), m = await cdp.send('Page.getAppManifest'), e = await cdp.send('Page.getInstallabilityErrors');
    const nombre = JSON.parse(m.data).name;
    caso('Chrome la reconoce como instalable', !m.errors.length && !e.installabilityErrors.filter(x => x.errorId !== 'in-incognito').length, JSON.stringify(e.installabilityErrors.map(x => x.errorId)));
    caso('Nombre al instalar: GROW Envíos', nombre === 'GROW Envíos', nombre);
    await ctx.setOffline(true); await p.reload(); await p.waitForTimeout(800);
    caso('Sin señal todavía abre y avisa', (await p.locator('body').innerText()).includes('No hay conexión'));
    await ctx.setOffline(false);
  }

  // Datos para que el panel tenga algo que mostrar
  let i = 1;
  for (const [pais, prod] of [['US', 'calzado-1'], ['ES', 'cocina-1'], ['DO', 'hogar-3'], ['US', 'deportes-5']]) {
    const lineas = [{ v: variante(app, prod), c: 1 }], cli = cliente(app, ++i), q = app.precios.cotizar(pais, lineas).publico;
    const r = app.pedidos.comprar(cli, { clave: 'captura-pedido-000' + i, pais, lineas, totalVisto: q.total, direccion: DIRECCION[pais](i) });
    pagar(app, r.numero);
    if (prod === 'deportes-5') app.b.hacer("UPDATE sim_stock SET existencia=0 WHERE sku LIKE 'deportes-5-%'");
    await vueltas(app, 6);
  }

  await p.goto(url + '/panel'); await p.locator('[name=clave]').fill('clave-de-prueba-123'); await p.locator('[name=codigo]').fill('000000'); await p.getByRole('button', { name: 'Entrar' }).click();
  await p.locator('#nota.mal').waitFor(); caso('Sin el código del teléfono no entra', await p.locator('[name=clave]').isVisible());
  await p.locator('[name=codigo]').fill(totp(secreto, Math.floor(Date.now() / 30000))); await p.getByRole('button', { name: 'Entrar' }).click();
  await p.getByRole('heading', { name: /Necesita tu atención/ }).waitFor(); await p.waitForTimeout(4200); await foto('4-mi-panel', true); await sinDesborde('Panel');
  await p.getByRole('button', { name: 'Reembolsar paquete' }).click(); await p.waitForFunction(() => !document.querySelector('#atencion [data-pedido]')); caso('Resolver un problema desde el panel', true);
  for (const v of ['Ventas', 'Pedidos', 'Productos', 'Ofertas', 'Clientes', 'Proveedores', 'Ajustes']) { await p.getByRole('button', { name: v, exact: true }).click(); await p.locator('.contenido h1', { hasText: v }).waitFor(); await p.waitForLoadState('networkidle'); await foto('panel-' + v.toLowerCase()); await sinDesborde('Panel ' + v); }
  caso('Sin errores de JavaScript', !errores.length, errores.join(' | '));
} catch (e) { caso('El recorrido terminó', false, e.message.split('\n')[0] + ' ' + errores.join(' | ')); await foto('fallo').catch(() => {}); }
await nav.close(); app.srv.close(); app.b.cruda.close(); rmSync(dir, { recursive: true, force: true });
process.exit(casos.every(Boolean) ? 0 : 1);
