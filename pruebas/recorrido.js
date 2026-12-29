// Recorrido completo en el navegador, en 4 tamaños de pantalla. Usa datos temporales.
// Uso: node pruebas/recorrido.js <carpeta de playwright-core> [carpeta para las fotos] [anchos 360,390,768,1440]
import { pathToFileURL } from 'node:url';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const [pwDir, salida, anchos = '360,390,768,1440'] = process.argv.slice(2);
if (!pwDir) throw new Error('Falta la carpeta de playwright-core');
const mod = f => import(pathToFileURL(resolve(RAIZ, f)).href);
const { crearConfig } = await mod('src/config.js'), { crearApp } = await mod('src/app.js');
const { vueltas, variante, DIRECCION } = await mod('herramientas/escenario.js');
const pw = (await import(pathToFileURL(join(pwDir, 'index.js')).href)).default;

const dir = mkdtempSync(join(tmpdir(), 'ge-rec-')), clave = () => randomBytes(32).toString('base64');
const app = crearApp(crearConfig({ BASE_DATOS: join(dir, 'b.db'), RESPALDOS: join(dir, 'r'), CLAVE_DATOS: clave(), CLAVE_FIRMA: clave(), CLAVE_PAGOS: clave(), ESPERA_BASE: '0' }));
await new Promise(ok => app.srv.listen(0, 'localhost', ok));
const url = `http://localhost:${app.srv.address().port}`;
if (salida) mkdirSync(salida, { recursive: true });

// Dos productos que salen de almacenes distintos: así el pedido llega en 2 paquetes
const enDO = app.vitrina.lista('DO').filter(e => !e.agotado);
const de = e => e.variantes.find(v => !v.agotado).id;
// Los almacenes juntan todo en un paquete cuando pueden: se busca un par que no se pueda juntar
const solo = id => enDO.filter(e => { const l = app.b.todos('SELECT proveedor FROM enlaces WHERE variante_id=? AND existencia>0', de(e)); return l.length === 1 && l[0].proveedor === id; });
const paquetes = (a, c) => { try { return app.precios.cotizar('DO', [{ v: de(a), c: 1 }, { v: de(c), c: 1 }]).publico.paquetes.length; } catch { return 0; } }; // una suma cara supera el tope de aduana
let primera, otra;
for (const a of solo('cercana')) { const c = solo('origen').find(e => paquetes(a, e) === 2); if (c) { [primera, otra] = [a, c]; break; } }
if (!otra) throw new Error(`No hay dos productos que salgan separados (${solo('cercana').length} y ${solo('origen').length})`);

let fallos = 0, hechas = 0;
const revisar = (ancho, nombre, bien, detalle = '') => { hechas++; if (!bien) fallos++; console.log(`${bien ? 'bien' : 'FALLO'}  ${ancho}px  ${nombre}${!bien && detalle ? ' → ' + detalle : ''}`); };
const nav = await pw.chromium.launch({ channel: 'chrome' });

for (const ancho of anchos.split(',').map(Number)) {
  const movil = ancho < 700;
  const ctx = await nav.newContext({ viewport: { width: ancho, height: movil ? 780 : 900 }, isMobile: movil, hasTouch: movil, serviceWorkers: 'block' });
  const p = await ctx.newPage(), errores = [];
  p.setDefaultTimeout(20000);
  p.on('pageerror', e => errores.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/status of (401|409)/.test(m.text())) errores.push(m.text()); });
  const ok = (nombre, bien, detalle) => revisar(ancho, nombre, bien, detalle);
  const listo = async () => { await p.waitForLoadState('networkidle'); await p.waitForTimeout(250); };
  const ir = async ruta => { await p.goto(url + ruta); await listo(); };
  const texto = () => p.locator('main').innerText();
  // Mide la pantalla: nada se sale de lado, botones de 44 px o más y ningún texto cortado
  const medir = async (nombre, foto) => {
    await listo();
    const m = await p.evaluate(() => {
      const ver = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.opacity !== '0'; };
      const nom = e => `${e.tagName.toLowerCase()}.${e.getAttribute('class') || ''} «${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24)}»`;
      const chicos = [...document.querySelectorAll('a,button,select,input:not([type=checkbox]),textarea,summary')].filter(ver).filter(e => { const r = e.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; })
        .map(e => `${nom(e)} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`);
      const cortados = [...document.querySelectorAll('body *')].filter(ver).filter(e => !e.closest('.oculto,.carril,.tira,.categorias,svg') && e.textContent.trim()).filter(e => {
        const s = getComputedStyle(e); return (s.textOverflow === 'ellipsis' || s.overflow === 'hidden' || (s.webkitLineClamp && s.webkitLineClamp !== 'none')) && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1);
      }).map(nom);
      return { desborde: document.documentElement.scrollWidth - document.documentElement.clientWidth, chicos, cortados };
    });
    ok(`${nombre}: cabe en la pantalla, botones de 44 px y textos completos`, m.desborde <= 0 && !m.chicos.length && !m.cortados.length, JSON.stringify(m).slice(0, 400));
    if (salida && foto) { await p.waitForFunction(() => [...document.images].every(i => { const r = i.getBoundingClientRect(); return i.complete || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || !r.width; }), null, { timeout: 8000 }).catch(() => {}); await p.screenshot({ path: join(salida, `${ancho}-${foto}.png`) }); }
  };
  const api = (ruta, cuerpo) => p.evaluate(async ([r, c]) => { const x = await fetch('/api/' + r, c === null ? {} : { method: 'POST', headers: { 'content-type': 'application/json', 'x-grow-envios': '1' }, body: JSON.stringify(c) }); return { estado: x.status, d: await x.json() }; }, [ruta, cuerpo ?? null]);

  try {
    /* Inicio */
    await ir('/');
    ok('inicio: 4 anuncios, 10 categorías y las 4 secciones', await p.locator('.anuncio').count() === 4 && await p.locator('.categoria').count() === 10 && await texto().then(t => ['Ofertas de hoy', 'Menos de US$10', 'Novedades', 'Para ti'].every(x => t.includes(x))));
    const columnas = await p.locator('.rejilla').first().evaluate(r => getComputedStyle(r).gridTemplateColumns.split(' ').length);
    ok(`inicio: ${columnas} columnas`, columnas === (ancho < 600 ? 2 : ancho < 1024 ? 3 : 5));
    const antes = await p.locator('.rejilla .ficha').count();
    for (let k = 0; k < 6; k++) { await p.mouse.wheel(0, 6000); await p.waitForTimeout(150); await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(150); }
    ok('inicio: al bajar cargan más productos', await p.locator('.rejilla .ficha').count() > antes, `${antes}`);
    await p.evaluate(() => scrollTo(0, 500)); await p.waitForTimeout(200);
    ok('inicio: el buscador se queda fijo al bajar', await p.locator('.busca').evaluate(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom < 90; }));
    await p.evaluate(() => scrollTo(0, 0)); await medir('inicio', '01-inicio');
    await p.locator('.anuncio').first().click(); await listo();
    ok('el anuncio de ofertas abre las ofertas', p.url().includes('oferta=1') && await p.locator('main h1').innerText() === 'Ofertas');

    /* Buscar */
    await ir('/');
    const campo = p.locator('.busca input');
    await campo.click(); await campo.fill('sart');
    await p.locator('.sugerencia').first().waitFor();
    ok('buscar: salen sugerencias', (await p.locator('.sugerencias').innerText()).includes('Sartén'));
    await medir('sugerencias', '02-sugerencias');
    await campo.press('Enter'); await listo();
    ok('buscar: resultados', (await texto()).includes('Sartén') && p.url().includes('q=sart'));
    await campo.click(); await campo.fill('');
    ok('buscar: recuerda lo buscado', (await p.locator('.sugerencias').innerText()).includes('sart'));
    await campo.press('Escape');
    await campo.fill('zzzz'); await campo.press('Enter'); await listo();
    ok('buscar: sin resultados da un mensaje claro', (await texto()).includes('No encontramos nada'));
    await medir('sin resultados', '03-sin-resultados');

    /* Filtrar */
    await ir('/buscar');
    await p.getByRole('button', { name: /^Filtros/ }).click();
    const filtro = (grupo, opcion) => p.getByRole('group', { name: grupo }).getByRole('button', { name: opcion }).click();
    const cuantos = async () => parseInt(await p.locator('main .titulo-lista .gris').innerText(), 10);
    const todos = await cuantos();
    await filtro('Categoría', 'Cocina'); ok('filtro por categoría', await cuantos() === 20, String(await cuantos()));
    await filtro('Precio', /^Menos de/); const baratos = await cuantos(); ok('filtro por precio', baratos < 20);
    await filtro('Precio', 'Cualquiera'); await filtro('Categoría', 'Todas');
    await filtro('Descuento', 'En oferta'); const enOferta = await cuantos(); ok('filtro por descuento', enOferta > 0 && enOferta < todos && await p.locator('.rejilla .ficha').count() === await p.locator('.rejilla .rebaja').count());
    await filtro('Descuento', 'Cualquiera'); await filtro('Envío', 'Llega en 12 días o menos'); ok('filtro por envío', await cuantos() > 0 && await cuantos() < todos);
    await medir('filtros abiertos', '04-filtros');
    await filtro('Envío', 'Cualquiera');
    const precios = async () => (await p.locator('.rejilla .precio-ficha').allInnerTexts()).slice(0, 12).map(x => +x.replace(/[^\d.]/g, ''));
    await p.getByLabel('Ordenar').selectOption('menor'); let l = await precios(); ok('orden de menor a mayor', l.every((v, k) => !k || v >= l[k - 1]), l.join());
    await p.getByLabel('Ordenar').selectOption('mayor'); l = await precios(); ok('orden de mayor a menor', l.every((v, k) => !k || v <= l[k - 1]), l.join());

    /* Producto agotado */
    await ir('/p/hogar-14');
    ok('agotado: no se puede agregar', await p.locator('.accion .btn').isDisabled() && (await p.locator('.accion .btn').innerText()).includes('Agotado'));
    await medir('producto agotado', '05-agotado');
    const sinStock = await api('cotizar', { pais: 'DO', lineas: [{ v: variante(app, 'hogar-14'), c: 1 }] });
    ok('agotado: el servidor tampoco lo vende', sinStock.d.lineas?.length === 0 && sinStock.d.quitar?.[0]?.porque === 'AGOTADO', JSON.stringify(sinStock.d).slice(0, 200));

    /* Cuenta y compra de una oferta */
    await ir('/entrar');
    await p.getByRole('tab', { name: 'Crear cuenta' }).click();
    await p.locator('input[name=nombre]').fill('Cliente De Prueba'); await p.locator('input[name=correo]').fill(`recorrido${ancho}@ejemplo.test`); await p.locator('input[name=clave]').fill('contraseña-larga');
    await p.locator('form[data-modo=crear] button[type=submit]').click(); await p.waitForURL('**/cuenta'); await listo();

    const oferta = app.vitrina.lista('DO').find(e => e.pct && !e.agotado && e.x.id !== otra.x.id);
    await ir('/p/' + oferta.x.id);
    ok('oferta: precio, precio anterior y porcentaje', await p.locator('.precio-grande s').count() === 1 && (await p.locator('.precio-grande .rebaja').innerText()).includes('%'));
    ok('producto: 3 fotos, medidas y descripción', await p.locator('.galeria .carril img').count() === 3 && (await texto()).includes('Medidas') && (await texto()).includes('Descripción'));
    await medir('producto en oferta', '06-producto-oferta');
    await p.locator('.accion .btn').click(); await ir('/carrito');
    ok('carrito: se ve el descuento', (await texto()).includes('Descuento'));
    await medir('carrito', '07-carrito');
    const comprar = async () => {
      await ir('/pagar');
      const d = DIRECCION.DO(ancho);
      for (const [k, v] of Object.entries(d)) { const x = p.locator(`#envio [name=${k}]`); if (await x.evaluate(e => e.tagName) === 'SELECT') await x.selectOption(v); else await x.fill(v); }
      await medir('pagar', null);
      await p.getByRole('button', { name: 'Ir a pagar' }).click(); await p.waitForURL('**/pasarela/**'); await listo();
      await p.getByRole('button', { name: 'Simular pago aprobado' }).click(); await p.waitForURL('**/pedidos/*'); await vueltas(app, 8);
      const n = +p.url().split('/').pop(); await ir('/pedidos/' + n); return n;
    };
    const usosAntes = app.b.uno('SELECT COUNT(*) c FROM oferta_usos').c;
    const conOferta = await comprar();
    ok('compra con oferta: el pedido guarda el descuento', app.b.uno('SELECT COUNT(*) c FROM oferta_usos').c === usosAntes + 1 && JSON.parse(app.pedidos.pedido(conOferta).desglose).descuento > 0);

    /* Pedido normal: paso a paso hasta entregado */
    ok('seguimiento: fecha estimada grande y número para copiar', await p.locator('.fecha-grande strong').count() === 1);
    const siguiente = () => p.getByRole('button', { name: 'Simular siguiente paso' }).first();
    const avanzar = async () => { const n = await p.locator('.tiempo li[data-estado=hecha]').count() + await p.locator('.tiempo li[data-estado=ahora]').count(); await siguiente().click(); await p.waitForFunction(x => document.querySelectorAll('.tiempo li[data-estado=hecha], .tiempo li[data-estado=ahora]').length > x, n); };
    for (let k = 0; k < 2; k++) await avanzar();
    ok('seguimiento: enviado, con lugar, mapa y transportista', (await texto()).includes('Salió de') && await p.locator('svg.mapa').count() >= 1 && (await texto()).includes('Transporte de prueba') && (await texto()).includes('No es una ubicación en vivo'));
    await p.getByRole('button', { name: 'Copiar' }).first().click();
    await medir('seguimiento en camino', '08-seguimiento');
    const guia = await p.locator('.guia code').first().innerText();
    await p.getByRole('link', { name: /página del transportista/ }).first().click(); await listo();
    ok('transportista: abre su página de prueba', (await texto()).includes(guia) && (await texto()).includes('de prueba'));
    await medir('transportista', null);
    await ir('/pedidos/' + conOferta);
    while (await p.getByRole('button', { name: 'Simular siguiente paso' }).count()) await avanzar();
    ok('entregado: 7 pasos o los que correspondan, todos hechos', await p.locator('.tiempo li[data-estado=falta]').count() === 0 && (await p.locator('main h1').innerText()) === 'Entregado');
    await medir('entregado', '09-entregado');

    /* Devolución */
    await p.locator('summary', { hasText: 'Pedir devolución' }).click();
    await p.locator('details[open] select').last().selectOption('danado'); await p.locator('details[open] textarea').last().fill('La prueba dice que llegó golpeado.');
    await p.getByRole('button', { name: 'Pedir devolución' }).click(); await listo(); await p.getByText('Devolución: Pedida').waitFor();
    ok('devolución pedida', app.b.uno('SELECT estado FROM devoluciones WHERE pedido=?', conOferta).estado === 'pedida');
    await medir('devolución', '10-devolucion');
    await ir('/pedidos?tab=devoluciones'); ok('devolución: sale en su pestaña', (await texto()).includes('#' + conOferta));
    await medir('lista de pedidos', '11-pedidos');

    /* Pedido con 2 paquetes, uno atrasado */
    await p.evaluate(x => localStorage.setItem('ge-carrito', JSON.stringify(x)), [{ v: de(primera), c: 1 }, { v: de(otra), c: 1 }]);
    const doble = await comprar();
    ok('2 paquetes: cada uno con su seguimiento', await p.locator('section.tarjeta').count() === 2 && await p.locator('section.tarjeta .tiempo').count() === 2);
    for (let k = 0; k < 2; k++) await avanzar();
    const atrasar = p.getByRole('button', { name: 'Simular un atraso' }).first();
    await atrasar.click(); await p.locator('.atraso').waitFor();
    ok('atraso: motivo, nueva fecha y qué hacer', (await p.locator('.atraso').innerText()).includes('Nueva fecha estimada') && (await p.locator('.atraso').innerText()).includes('Qué puedes hacer') && await p.locator('.fecha-grande.tarde').count() === 1);
    await medir('2 paquetes y atraso', '12-dos-paquetes-atraso');
    await p.locator('.atraso').getByRole('button', { name: 'Tengo un problema' }).click();
    await p.locator('#problema textarea').fill('Lo necesito para el viernes.');
    await p.getByRole('button', { name: 'Enviar reporte' }).click(); await p.getByText('Tus reportes').waitFor();
    ok('problema reportado', app.b.uno('SELECT COUNT(*) c FROM reclamos WHERE pedido=?', doble).c === 1);
    await p.getByRole('button', { name: 'Lo recibí' }).first().click();
    await p.waitForFunction(() => document.querySelectorAll('section.tarjeta')[0]?.querySelector('.etiqueta')?.textContent === 'Entregado');
    ok('Lo recibí: marca ese paquete y el otro sigue', app.b.todos('SELECT estado FROM paquetes WHERE pedido=? ORDER BY grupo', doble).filter(x => x.estado === 'entregado').length === 1);
    await ir('/avisos'); ok('avisos de cada cambio', await p.locator('.aviso').count() >= 4 && (await texto()).includes('atrasado'));
    await medir('avisos', '13-avisos');
    await ir('/ayuda'); await medir('ayuda', null);

    /* Oferta que vence: vuelve el precio normal */
    const corta = app.vitrina.lista('DO').find(e => !e.pct && !e.agotado && e.variantes.length === 1 && app.precios.rebaja(app.paises.leer('DO'), { id: 0, pct: 12, inicio: Date.now(), fin: null, quedan: null }, e.variantes[0].id, e.variantes[0].total, e.variantes[0].costos));
    const normal = corta.variantes[0].total;
    app.ofertas.crear(corta.x.id, { pct: 12, inicio: Date.now(), fin: Date.now() + 9000, limite: null }, false);
    await ir('/p/' + corta.x.id);
    const enOfertaAhora = await p.locator('.precio-grande .precio').innerText(), conContador = await p.locator('.oferta-info .cuenta').count();
    await p.locator('.accion .btn').click();
    const totalViejo = (await api('cotizar', { pais: 'DO', lineas: [{ v: corta.variantes[0].id, c: 1 }] })).d.total;
    await p.waitForFunction(() => !document.querySelector('.precio-grande s'), null, { timeout: 25000 });
    const despues = await p.locator('.precio-grande .precio').innerText();
    ok('oferta vencida: tenía contador y vuelve el precio normal', conContador === 1 && despues !== enOfertaAhora && +despues.replace(/[^\d.]/g, '') === normal / 100, `${enOfertaAhora} → ${despues}`);
    const viejo = await api('pedidos', { clave: `vencida-${ancho}-00000000000`, pais: 'DO', lineas: [{ v: corta.variantes[0].id, c: 1 }], totalVisto: totalViejo, direccion: DIRECCION.DO(ancho) });
    ok('oferta vencida: no se puede comprar al precio de oferta', viejo.estado === 409, String(viejo.estado));
    await medir('precio normal otra vez', '14-oferta-vencida');
    await p.evaluate(() => localStorage.removeItem('ge-carrito'));
  } catch (e) { ok('el recorrido terminó', false, e.message.split('\n')[0]); if (salida) await p.screenshot({ path: join(salida, `${ancho}-ERROR.png`), fullPage: true }).catch(() => {}); }
  ok('sin errores de JavaScript', !errores.length, errores.slice(0, 3).join(' | '));
  await ctx.close();
}
await nav.close(); app.srv.close(); app.b.cruda.close(); rmSync(dir, { recursive: true, force: true });
console.log(`\n${hechas - fallos} de ${hechas} bien`);
process.exit(fallos ? 1 : 0);
