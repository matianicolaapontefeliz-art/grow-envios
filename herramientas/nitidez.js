// Fotografía la tienda en varias pantallas y densidades y mide si cada foto tiene puntos de sobra para verse nítida,
// cuánto pesa cada página y cuál fue la foto más grande que se bajó.
// Uso: node herramientas/nitidez.js <carpeta de playwright-core> [proyecto] [salida] [pantallas 390x3,1440x1] [rutas /,/buscar,/p/cocina-1]
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';

const [pwDir, raiz = '.', salida = 'capturas/nitidez', pantallas = '390x1,390x2,390x3,1440x1,1440x2,2560x1,2560x2,3840x1', rutas = '/,/buscar,/p/cocina-1,/categorias'] = process.argv.slice(2);
const mod = f => import(pathToFileURL(resolve(raiz, f)).href);
const { crearConfig } = await mod('src/config.js'), { crearApp } = await mod('src/app.js');
const pw = (await import(pathToFileURL(join(pwDir, 'index.js')).href)).default;
const dir = mkdtempSync(join(tmpdir(), 'ge-nit-')), k = () => randomBytes(32).toString('base64');
const app = crearApp(crearConfig({ BASE_DATOS: join(dir, 'b.db'), RESPALDOS: join(dir, 'r'), CLAVE_DATOS: k(), CLAVE_FIRMA: k(), CLAVE_PAGOS: k(), ESPERA_BASE: '0' }));
await new Promise(ok => app.srv.listen(0, 'localhost', ok));
const url = `http://localhost:${app.srv.address().port}`, ALTOS = { 390: 844, 768: 1024, 1440: 900, 1920: 1080, 2560: 1440, 3840: 2160 };
mkdirSync(salida, { recursive: true });
const nav = await pw.chromium.launch({ channel: 'chrome' }), informe = [];
for (const [ancho, densidad] of pantallas.split(',').map(x => x.split('x').map(Number))) {
  const movil = ancho < 700, ctx = await nav.newContext({ viewport: { width: ancho, height: ALTOS[ancho] || 900 }, deviceScaleFactor: densidad, isMobile: movil, hasTouch: movil, serviceWorkers: 'block', reducedMotion: 'reduce' });
  for (const ruta of rutas.split(',')) {
    const p = await ctx.newPage(), red = await ctx.newCDPSession(p), pedidos = new Map(), errores = [];
    p.on('pageerror', e => errores.push(e.message)); p.on('console', m => m.type() === 'error' && !/401/.test(m.text()) && errores.push(m.text()));
    await red.send('Network.enable'); await red.send('Network.setCacheDisabled', { cacheDisabled: true });
    red.on('Network.responseReceived', e => pedidos.set(e.requestId, { u: e.response.url, b: 0 })); red.on('Network.loadingFinished', e => { const x = pedidos.get(e.requestId); if (x) x.b = e.encodedDataLength; });
    await p.goto(url + ruta); await p.waitForFunction(() => document.querySelector('main:not([aria-busy])')); await p.evaluate(() => document.fonts.ready);
    await p.waitForLoadState('networkidle'); await p.waitForTimeout(300);
    const peso = () => Math.round([...pedidos.values()].reduce((s, x) => s + x.b, 0) / 1024), primera = peso();
    // Baja hasta el final para que lleguen todas las fotos
    await p.evaluate(async () => { for (let n = 0; n < 12 && scrollY + innerHeight < document.documentElement.scrollHeight - 2; n++) { scrollBy(0, innerHeight * .9); await new Promise(ok => setTimeout(ok, 90)); } });
    await p.waitForLoadState('networkidle'); await p.waitForTimeout(200);
    const fotos = await p.evaluate(() => [...document.images].filter(i => i.naturalWidth && i.getBoundingClientRect().width > 1 && !/\.svg/.test(i.currentSrc)).map(i => {
      const r = i.getBoundingClientRect(), s = getComputedStyle(i), propio = +(i.currentSrc.match(/-(\d{3,4})\.\w+$/)?.[1]) || i.naturalWidth, razon = i.naturalWidth / i.naturalHeight, zoom = /matrix\(([\d.]+)/.exec(s.transform)?.[1] || 1;
      const w = i.offsetWidth, hh = i.offsetHeight, veces = s.objectFit === 'cover' ? Math.max(w, hh * razon) : Math.min(w, hh * razon);
      return { f: i.currentSrc.split('/').pop(), puntos: propio, hace: Math.round(veces * zoom * devicePixelRatio) };
    }));
    const flojas = fotos.filter(x => x.puntos < x.hace * .97), mayor = Math.max(0, ...[...pedidos.values()].map(x => +(x.u.match(/-(\d+)\.(avif|webp)$/)?.[1] || (/\/fotos\/.*-c\.webp$/.test(x.u) ? 400 : /\/fotos\//.test(x.u) ? 900 : 0))));
    const m = await p.evaluate(() => ({ desborde: document.documentElement.scrollWidth - innerWidth, columnas: document.querySelector('.rejilla') ? getComputedStyle(document.querySelector('main .rejilla')).gridTemplateColumns.split(' ').length : 0, letra: parseFloat(getComputedStyle(document.body).fontSize),
      linea: Math.max(0, ...[...document.querySelectorAll('main p,main li span')].filter(e => e.offsetHeight > parseFloat(getComputedStyle(e).lineHeight) * 1.5 && !e.children.length).map(e => { const r = document.createRange(), n = e.firstChild; let max = 0, ini = 0, y = null; for (let i = 0; i < (n?.length || 0); i++) { r.setStart(n, i); r.setEnd(n, i + 1); const t = r.getBoundingClientRect().top; if (y !== null && Math.abs(t - y) > 4) { max = Math.max(max, i - ini); ini = i; } y = t; } return Math.max(max, (n?.length || 0) - ini); })) }));
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(150);
    const n = `${ancho}x${densidad}-${ruta.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'inicio'}`;
    await p.screenshot({ path: join(salida, n + '.png') });
    informe.push({ pantalla: `${ancho}x${densidad}`, ruta, primeraKB: primera, todaKB: peso(), mayor, fotos: fotos.length, flojas: flojas.length, peor: flojas.length ? Math.min(...flojas.map(x => Math.round(x.puntos / x.hace * 100))) + '%' : '', ...m, errores: errores.length });
    if (errores.length) console.log(n, [...new Set(errores)].slice(0, 3)); if (flojas.length) console.log(n, 'flojas:', flojas.slice(0, 5).map(x => `${x.f} ${x.puntos}<${x.hace}`).join(' · '));
    await p.close();
  }
  await ctx.close();
}
await nav.close(); app.srv.close(); app.b.cruda.close(); rmSync(dir, { recursive: true, force: true });
console.table(informe); writeFileSync(join(salida, `medidas-${pantallas.replace(/\W/g, '_')}.json`), JSON.stringify(informe, null, 1));
