// Mide cuánto tarda la primera pantalla con internet de celular (1.6 Mbps, 150 ms de espera) y un teléfono modesto.
// Uso: node herramientas/velocidad.js <carpeta de playwright-core> [dirección de una tienda ya publicada]
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';
import { crearConfig } from '../src/config.js';
import { crearApp } from '../src/app.js';

const pw = (await import(pathToFileURL(join(process.argv[2], 'index.js')).href)).default;
const dir = mkdtempSync(join(tmpdir(), 'ge-vel-')), k = () => randomBytes(32).toString('base64');
const afuera = process.argv[3], app = crearApp(crearConfig({ BASE_DATOS: join(dir, 'b.db'), RESPALDOS: join(dir, 'r'), CLAVE_DATOS: k(), CLAVE_FIRMA: k(), CLAVE_PAGOS: k() }));
await new Promise(ok => app.srv.listen(0, '127.0.0.1', ok));
const base = afuera ? new URL(afuera).origin : `http://127.0.0.1:${app.srv.address().port}`;
const nav = await pw.chromium.launch({ channel: 'chrome' }), tiempos = [];
let mal = false;
for (const ruta of ['/', '/p/cocina-1']) {
  const ctx = await nav.newContext({ ...pw.devices['Pixel 7'], serviceWorkers: 'block' }), p = await ctx.newPage(), red = await ctx.newCDPSession(p);
  // La ventana se abre antes (tarda por sí misma y no es la app); la memoria se vacía para que sea una primera visita
  await p.goto(base + '/app.webmanifest'); await red.send('Network.enable'); await red.send('Network.clearBrowserCache');
  await red.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  await red.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  let bytes = 0; red.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; });
  await p.addInitScript(() => { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    window.__salto = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__salto += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
  // No se espera al «load» de la página: incluye fotos de más abajo, que todavía no se ven
  await p.goto(base + ruta, { waitUntil: 'commit' });
  await p.waitForFunction(() => { const m = document.querySelector('main:not([aria-busy])'); return m && [...document.images].filter(i => { const r = i.getBoundingClientRect(); return r.width && r.top < innerHeight && r.left < innerWidth; }).every(i => i.complete && i.naturalWidth); });
  const lista = await p.evaluate(() => performance.now()); await p.waitForTimeout(500);
  const m = await p.evaluate(() => ({ lcp: window.__lcp, salto: window.__salto }));
  console.log(`${ruta.padEnd(14)} pantalla completa ${(lista / 1000).toFixed(2)} s · contenido principal ${(m.lcp / 1000).toFixed(2)} s · saltos ${m.salto.toFixed(3)} · ${Math.round(bytes / 1024)} KB`);
  if (lista > 2500) mal = true;
  await ctx.close();
}
await nav.close(); app.srv.close(); app.b.cruda.close(); rmSync(dir, { recursive: true, force: true });
process.exit(mal ? 1 : 0);
