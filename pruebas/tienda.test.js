// Lo nuevo de la tienda: buscador, categorías, filtros, compra sin cuenta, direcciones, reseñas y panel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { crearConfig } from '../src/config.js';
import { crearApp } from '../src/app.js';
import { CATEGORIAS } from '../src/catalogo/categorias.js';
import { preparar, clave, cliente, variante, pagar, vueltas, DIRECCION } from '../herramientas/escenario.js';

const conApp = async t => {
  const base = preparar(), app = crearApp(crearConfig({ BASE_DATOS: join(base.dir, 'web.db'), RESPALDOS: join(base.dir, 'r2'), CLAVE_DATOS: clave(), CLAVE_FIRMA: clave(), CLAVE_PAGOS: clave(), ESPERA_BASE: '0' }));
  await new Promise(ok => app.srv.listen(0, 'localhost', ok));
  t.after(() => { app.srv.close(); app.srv.closeAllConnections(); app.b.cruda.close(); base.limpiar(); });
  const url = `http://localhost:${app.srv.address().port}`;
  const navegador = () => { let galleta = ''; return async (ruta, cuerpo) => { const r = await fetch(url + '/api/' + ruta, cuerpo === undefined ? { headers: { cookie: galleta } } : { method: 'POST', headers: { 'content-type': 'application/json', origin: url, 'x-grow-envios': '1', cookie: galleta }, body: JSON.stringify(cuerpo) }); const g = r.headers.get('set-cookie'); if (g) galleta = g.split(';')[0]; return { estado: r.status, j: await r.json() }; }; };
  return { app, navegador };
};

test('buscador: plurales, sinónimos, errores de escritura y parecidos', () => {
  const n = preparar(), p = n.paises.leer('DO'), primero = q => n.estante.consultar(p, { q }).productos.slice(0, 3).map(x => x.nombre).join(' | ');
  for (const [q, espera] of [['tenis', /tenis/i], ['tennis', /tenis/i], ['zapatillas', /tenis/i], ['zapatilla', /tenis/i], ['sneakers', /tenis/i], ['audifono', /aud[ií]fonos/i], ['auriculares', /aud[ií]fonos/i], ['audifonso', /aud[ií]fonos/i], ['lamparas', /l[aá]mpara/i], ['lanpara', /l[aá]mpara/i], ['sarten', /sart[eé]n/i], ['sartenes', /sart[eé]n/i], ['cinturon', /correa/i], ['mochilas', /mochila/i], ['headphones', /aud[ií]fonos/i], ['sapatos', /botas|flats|mocasines/i], ['bolso negro', /bolso|cartera|tote/i], ['valija', /maleta/i]]) assert.match(primero(q), espera, `«${q}» → ${primero(q)}`);
  const nada = n.estante.consultar(p, { q: 'zzzzqqq' }); assert.equal(nada.total, 0); assert.ok(nada.alternativas.productos.length >= 4);
  const r = n.estante.consultar(p, { q: 'sartén de unicornio' }); assert.ok(r.total > 0 && r.parecidos, 'si falta una palabra, ofrece lo parecido y lo dice');
  assert.ok(n.estante.consultar(p, { q: 'audifonso' }).corregida);
  n.limpiar();
});

test('categorías: tres niveles, cada producto en un solo lugar', () => {
  const n = preparar(), lugares = n.b.todos('SELECT p.id, c.cat, c.sub FROM productos p LEFT JOIN clasificacion c ON c.producto_id=p.id');
  assert.equal(lugares.length, 200); for (const x of lugares) assert.ok(CATEGORIAS[x.cat]?.subs[x.sub], `${x.id} → ${x.cat}/${x.sub}`);
  const vistos = Object.entries(CATEGORIAS).flatMap(([c, { subs }]) => Object.values(subs).flatMap(s => s[1].split(' ').map(x => /^\d/.test(x) ? `${c}-${x}` : x)));
  assert.equal(new Set(vistos).size, vistos.length, 'ningún producto está en dos sitios'); assert.equal(vistos.length, 200);
  for (const [c, { subs }] of Object.entries(CATEGORIAS)) for (const s of Object.keys(subs)) assert.ok(lugares.some(x => x.cat === c && x.sub === s), `${c}/${s} vacía`);
  n.limpiar();
});

test('filtros: los números coinciden con los resultados', () => {
  const n = preparar(), p = n.paises.leer('DO'), r = n.estante.consultar(p, { cat: 'calzado', facetas: 1 });
  assert.ok(r.facetas.talla.length > 1 && !r.facetas.material);
  for (const k of ['talla', 'color', 'sub', 'precio']) for (const o of r.facetas[k]) assert.equal(n.estante.consultar(p, { cat: 'calzado', [k]: o.v }).total, o.n, `${k}=${o.v}`);
  const dos = n.estante.consultar(p, { cat: 'calzado', color: r.facetas.color.slice(0, 2).map(x => x.v).join(',') }); assert.ok(dos.total >= r.facetas.color[0].n);
  const todos = new Set(); for (let d = 0; d < 200; d += 20) for (const x of n.estante.consultar(p, { desde: d }).productos) { assert.ok(!todos.has(x.id), 'repetido entre páginas'); todos.add(x.id); }
  assert.equal(todos.size, n.estante.consultar(p, {}).total);
  n.limpiar();
});

test('entrega rápida: llega antes, y el total cobrado es el que se eligió', () => {
  const n = preparar(); let hubo = 0;
  for (const x of n.catalogo.productos().slice(0, 60)) {
    const lineas = [{ v: variante(n, x.id), c: 1 }]; let e; try { e = n.precios.entregas('DO', lineas); } catch { continue; } if (!e[0].llega || e.length < 2) continue;
    hubo++; assert.ok(e[1].llega[1] < e[0].llega[1]);
    if (hubo === 1) { const r = n.pedidos.comprar(cliente(n, 1), { clave: 'rapida-pedido-0000001', pais: 'DO', lineas, totalVisto: e[1].total, entrega: 'rapida', direccion: DIRECCION.DO(1) }); assert.equal(n.pedidos.pedido(r.numero).total, e[1].total); }
  }
  assert.ok(hubo > 0); n.limpiar();
});

test('comprar sin cuenta: sin pedidos repetidos, con código, y luego pasa a la cuenta', async t => {
  const { app, navegador } = await conApp(t), yo = navegador(), otro = navegador();
  const lineas = [{ v: variante(app, 'cocina-1'), c: 1 }], total = (await yo('cotizar', { pais: 'DO', lineas })).j.total, compra = { clave: 'invitado-pedido-00001', pais: 'DO', lineas, totalVisto: total, correo: 'sin@ejemplo.test', direccion: DIRECCION.DO(1) };
  assert.equal((await yo('pedidos', { ...compra, totalVisto: 1 })).estado, 409); assert.equal(app.b.uno('SELECT COUNT(*) n FROM clientes').n, 0, 'si falla no queda nada a medias');
  assert.equal((await yo('pedidos', { ...compra, correo: 'mal' })).j.datos.campo, 'correo');
  const a = await yo('pedidos', compra), b = await yo('pedidos', compra), c = await otro('pedidos', compra); // otro: se cortó la señal antes de recibir la sesión
  assert.equal(a.estado, 200); assert.equal(b.j.numero, a.j.numero); assert.equal(c.j.numero, a.j.numero); assert.equal(app.b.uno('SELECT COUNT(*) n FROM pedidos').n, 1);
  assert.match(a.j.codigo, /^[A-Z0-9]{8}$/); assert.equal((await yo('yo')).j.invitado, true);
  const tercero = navegador(); assert.equal((await tercero('pedidos/' + a.j.numero)).estado, 401);
  assert.equal((await tercero('pedidos/encontrar', { numero: a.j.numero, codigo: 'AAAAAAAA' })).estado, 404);
  assert.equal((await tercero('pedidos/encontrar', { numero: a.j.numero, codigo: a.j.codigo.toLowerCase() })).estado, 200); assert.equal((await tercero('pedidos/' + a.j.numero)).estado, 200);
  const cuenta = await yo('registro', { nombre: 'Ana', correo: 'sin@ejemplo.test', clave: 'larga-1234' }); assert.equal(cuenta.j.invitado, false); assert.equal((await yo('pedidos')).j.length, 1);
  assert.equal((await tercero('pedidos/' + a.j.numero)).estado, 401, 'al crear la cuenta se cierran las sesiones de invitado'); assert.equal((await tercero('pedidos/encontrar', { numero: a.j.numero, codigo: a.j.codigo })).estado, 404, 'el código viejo ya no abre');
  const luego = navegador(); await luego('pedidos', { ...compra, clave: 'invitado-pedido-00002' }); assert.equal((await luego('entrar', { correo: 'sin@ejemplo.test', clave: 'larga-1234' })).estado, 200); assert.equal((await luego('pedidos')).j.length, 2, 'al entrar se juntan');
});

test('direcciones cifradas y privadas', async t => {
  const { app, navegador } = await conApp(t), ana = navegador(), leo = navegador();
  await ana('registro', { nombre: 'Ana', correo: 'a@ejemplo.test', clave: 'larga-1234' }); await leo('registro', { nombre: 'Leo', correo: 'l@ejemplo.test', clave: 'larga-1234' });
  const g = await ana('direcciones', { pais: 'DO', direccion: DIRECCION.DO(5) }); assert.equal(g.j.length, 1); await ana('direcciones', { pais: 'DO', direccion: DIRECCION.DO(5) }); assert.equal((await ana('direcciones')).j.length, 1, 'no se repite');
  assert.doesNotMatch(app.b.uno('SELECT datos FROM direcciones').datos, /Santiago|40200000004/); assert.equal((await leo('direcciones')).j.length, 0);
  assert.equal((await leo('direcciones', { pais: 'DO', direccion: DIRECCION.DO(6), id: g.j[0].id })).estado, 404); await leo(`direcciones/${g.j[0].id}/quitar`, {}); assert.equal((await ana('direcciones')).j.length, 1);
  assert.equal((await ana('direcciones/revisar', { pais: 'DO', direccion: { ...DIRECCION.DO(1), documento: '1' } })).j.datos.campo, 'documento');
});

test('reseñas solo de compras recibidas; las de prueba no se publican; preguntas al responder', async () => {
  const n = preparar(), cli = cliente(n, 1), lineas = [{ v: variante(n, 'cocina-1'), c: 1 }], r = n.pedidos.comprar(cli, { clave: 'resena-pedido-0000001', pais: 'DO', lineas, totalVisto: n.precios.cotizar('DO', lineas).publico.total, direccion: DIRECCION.DO(1) });
  assert.throws(() => n.opiniones.resenar(r.numero, cli, 'Ana', { producto: 'cocina-1', nota: 5 }), { codigo: 'SOLO_COMPRAS' });
  pagar(n, r.numero); await vueltas(n, 6); for (let i = 0; i < 8; i++) { for (const q of n.b.todos('SELECT id FROM paquetes')) try { await n.pedidos.demoAvanzar(r.numero, q.id); } catch { /* ya llegó */ } await vueltas(n, 2); }
  assert.throws(() => n.opiniones.resenar(r.numero, cli, 'Ana', { producto: 'hogar-1', nota: 5 }), { codigo: 'SOLO_COMPRAS' });
  assert.equal(n.opiniones.resenar(r.numero, cli, 'Ana Pérez', { producto: 'cocina-1', nota: 5, texto: 'Buena' }).visible, false); assert.equal(n.opiniones.resumen('cocina-1'), null); assert.equal(n.opiniones.de('cocina-1').resenas.length, 0);
  assert.throws(() => n.opiniones.resenar(r.numero, cli, 'Ana', { producto: 'cocina-1', nota: 1 }), { codigo: 'YA_RESENASTE' });
  n.opiniones.preguntar('cocina-1', cli, { texto: '¿Sirve para inducción?' }); assert.equal(n.opiniones.de('cocina-1').preguntas.length, 0); n.opiniones.responder(n.opiniones.pendientes()[0].id, 'Sí, sirve.'); assert.equal(n.opiniones.de('cocina-1').preguntas.length, 1);
  n.pedidos.olvidar(cli); n.limpiar();
});

test('panel: cambios en grupo, búsqueda y precios al día', () => {
  const n = preparar(); n.vitrina.refrescar(); const antes = n.vitrina.uno('DO', 'cocina-2').desde, otro = n.vitrina.uno('DO', 'hogar-1').desde;
  let r = n.panel.varios({ accion: 'ganancia', valor: 200, ids: ['cocina-1', 'cocina-2', 'no-hay'] }); assert.equal(r.hechos, 2); assert.equal(r.noHechos, 1);
  assert.ok(n.vitrina.uno('DO', 'cocina-2').desde > antes, 'el precio cambia enseguida'); assert.equal(n.vitrina.uno('DO', 'hogar-1').desde, otro);
  r = n.panel.varios({ accion: 'oferta', valor: 15, dias: 7, ids: ['hogar-1', 'hogar-2', 'hogar-3'] }); assert.equal(r.hechos + r.noHechos, 3);
  r = n.panel.varios({ accion: 'pausar', todos: true, filtro: { cat: 'cocina' } }); assert.equal(r.hechos, 20); assert.equal(n.estante.consultar(n.paises.leer('DO'), { cat: 'cocina' }).total, 0); n.panel.varios({ accion: 'vender', todos: true, filtro: { cat: 'cocina' } }); assert.equal(n.estante.consultar(n.paises.leer('DO'), { cat: 'cocina' }).total, 20);
  n.panel.varios({ accion: 'mover', valor: 'hogar/deco', ids: ['cocina-3'] }); assert.equal(n.vitrina.uno('DO', 'cocina-3').x.cat, 'hogar'); assert.throws(() => n.panel.varios({ accion: 'mover', valor: 'x/y', ids: ['cocina-3'] }));
  const igual = [...n.vitrina.lista('DO')].map(e => [e.x.id, e.desde]); n.vitrina.refrescar(); assert.deepEqual(n.vitrina.lista('DO').map(e => [e.x.id, e.desde]), igual, 'recalcular uno a uno da lo mismo que recalcular todo');
  const cli = cliente(n, 7), lineas = [{ v: variante(n, 'hogar-1'), c: 1 }], p = n.pedidos.comprar(cli, { clave: 'panel-pedido-00000001', pais: 'DO', lineas, totalVisto: n.precios.cotizar('DO', lineas).publico.total, direccion: DIRECCION.DO(1) });
  assert.equal(n.panel.buscar('#' + p.numero).pedidos[0].numero, p.numero); assert.equal(n.panel.buscar('cliente7@').clientes[0].id, cli); assert.ok(n.panel.buscar('sarten').productos.length > 0);
  n.panel.ponerContacto({ correo: 'tienda@ejemplo.test' }); assert.equal(n.panel.contacto().correo, 'tienda@ejemplo.test'); assert.throws(() => n.panel.ponerContacto({ whatsapp: 'javascript:1' }));
  n.limpiar();
});

test('el carrito que pasa el límite de aduana muestra sus productos', () => {
  const n = preparar(), lineas = n.catalogo.productos().slice(0, 18).map(p => ({ v: variante(n, p.id), c: 3 }));
  try { n.precios.cotizar('DO', lineas); assert.fail('debía pasar el límite'); } catch (e) { assert.equal(e.codigo, 'SUPERA_TOPE'); assert.ok(e.datos.lineas.length > 1 && e.datos.productos > e.datos.limite && !JSON.stringify(e.datos).includes('costo')); }
  n.limpiar();
});
