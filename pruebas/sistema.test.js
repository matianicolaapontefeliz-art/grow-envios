import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { escenario, preparar, cliente, pagar, variante, vueltas, DIRECCION, clave } from '../herramientas/escenario.js';
import { crearConfig } from '../src/config.js';
import { crearApp } from '../src/app.js';
import { totp } from '../src/cripto.js';
import { limpiarDireccion, documentoRD } from '../src/paises.js';

const comprar = (n, i, pais, producto) => {
  const cli = cliente(n, i), lineas = [{ v: variante(n, producto), c: 1 }], q = n.precios.cotizar(pais, lineas).publico;
  return { cli, ...n.pedidos.comprar(cli, { clave: 'prueba-unitaria-pedido-' + i, pais, lineas, totalVisto: q.total, direccion: DIRECCION[pais](i) }) };
};

test('30 pedidos simulados a 3 países, con fallos', async () => {
  const { n, casos } = await escenario();
  assert.deepEqual(casos.filter(c => !c.bien), []);
  n.limpiar();
});

test('el desglose suma el total y siempre queda ganancia', () => {
  const n = preparar(); let vistos = 0;
  for (const pais of ['DO', 'US', 'ES']) for (const p of n.catalogo.productos()) {
    let r; try { r = n.precios.cotizar(pais, [{ v: variante(n, p.id), c: 1 }]); } catch (e) { assert.equal(e.codigo, 'SUPERA_TOPE'); continue; }
    if (!r.interno) continue; const q = r.publico; vistos++;
    assert.equal(q.productos + q.envio + q.aduana + q.impuesto + q.comision, q.total);
    assert.ok(r.interno.ganancia > 0, `${pais} ${p.id}`);
  }
  assert.ok(vistos > 120, String(vistos)); n.limpiar();
});

test('no vende perdiendo, ni en países apagados o sin verificar, ni si cambia el precio', () => {
  const n = preparar(), v = variante(n, 'cocina-1'), lineas = [{ v, c: 1 }];
  n.b.hacer("UPDATE productos SET ganancia=-60 WHERE id='cocina-1'");
  assert.throws(() => n.precios.cotizar('US', lineas), { codigo: 'SIN_GANANCIA' });
  n.b.hacer("UPDATE productos SET ganancia=NULL WHERE id='cocina-1'");
  const visto = n.precios.cotizar('US', lineas).publico.total; n.b.hacer('UPDATE enlaces SET costo=costo*2 WHERE variante_id=?', v);
  assert.throws(() => n.pedidos.comprar(cliente(n, 1), { clave: 'precio-cambiado-000001', pais: 'US', lineas, totalVisto: visto, direccion: DIRECCION.US(1) }), { codigo: 'CAMBIO' });
  assert.throws(() => n.precios.cotizar('MX', lineas), { codigo: 'PAIS_APAGADO' });
  assert.throws(() => n.paises.cambiar('MX', { activo: true }, 'prueba'), { codigo: 'PAIS_SIN_VERIFICAR' });
  n.paises.cambiar('US', { activo: false }, 'prueba'); assert.throws(() => n.precios.cotizar('US', lineas), { codigo: 'PAIS_APAGADO' });
  n.limpiar();
});

test('direcciones y teléfonos con el formato de cada país', () => {
  assert.equal(limpiarDireccion('DO', DIRECCION.DO(1)).telefono, '+18095551001');
  assert.equal(limpiarDireccion('US', DIRECCION.US(1)).telefono, '+13055551001');
  assert.equal(limpiarDireccion('ES', DIRECCION.ES(1)).telefono.slice(0, 3), '+34');
  assert.equal(limpiarDireccion('ES', DIRECCION.ES(1)).provincia, 'Madrid');
  assert.throws(() => limpiarDireccion('DO', { ...DIRECCION.DO(1), telefono: '305-555-1234' }), e => e.datos.campo === 'telefono');
  assert.throws(() => limpiarDireccion('US', { ...DIRECCION.US(1), postal: '123' }), e => e.datos.campo === 'postal');
  assert.throws(() => limpiarDireccion('ES', { ...DIRECCION.ES(1), postal: '35001' }), { codigo: 'ZONA_NO_CUBIERTA' });
  assert.equal(documentoRD('402-0000000-4'), '40200000004'); assert.equal(documentoRD('402-0000000-5'), null);
});

test('cancelar mientras el pedido va hacia el proveedor no lo deja salir', async () => {
  const n = preparar(), r = comprar(n, 1, 'DO', 'cocina-1'), q = () => n.b.uno('SELECT * FROM paquetes WHERE pedido=?', r.numero);
  const c = n.prov.dar(q().proveedor), original = c.crear; let soltar, llego;
  const enCamino = new Promise(ok => { llego = ok; }), espera = new Promise(ok => { soltar = ok; });
  c.crear = async a => { llego(); await espera; return original(a); };
  pagar(n, r.numero); const envio = n.pedidos.procesar(); await enCamino;
  const cancelado = await n.pedidos.cancelar(r.numero); assert.equal(cancelado.pendiente, true);
  soltar(); await envio; assert.equal(q().estado, 'cancelando');
  await vueltas(n, 3);
  assert.equal(q().estado, 'cancelado'); assert.equal(n.pedidos.pedido(r.numero).estado, 'cancelado');
  assert.equal(n.b.uno('SELECT estado FROM sim_pedidos').estado, 'cancelado');
  assert.equal(n.b.uno('SELECT SUM(monto) s FROM reembolsos').s, n.pedidos.pedido(r.numero).total);
  n.limpiar();
});

test('borrar la cuenta quita los datos y cierra lo que no se pagó', () => {
  const n = preparar(), r = comprar(n, 1, 'US', 'cocina-1');
  n.pedidos.olvidar(r.cli);
  const p = n.pedidos.pedido(r.numero);
  assert.equal(p.estado, 'vencido'); assert.equal(p.contacto, null); assert.equal(n.b.uno('SELECT COUNT(*) c FROM clientes').c, 0);
  assert.equal(pagar(n, r.numero).r.reembolsado, true); // si el banco avisa tarde, se devuelve
  assert.equal(n.b.uno('SELECT COUNT(*) c FROM sim_pedidos').c, 0); n.limpiar();
});

test('copia diaria cifrada que se puede recuperar, y registro que delata cambios', () => {
  const n = preparar(), f = n.respaldos.diaria(), otro = join(n.dir, 'recuperada.db');
  assert.ok(existsSync(f)); assert.equal(readFileSync(f).includes('SQLite format'), false); assert.equal(n.respaldos.diaria(), undefined);
  n.respaldos.recuperar(f, otro); const d = new DatabaseSync(otro); assert.equal(d.prepare('SELECT COUNT(*) c FROM productos').get().c, 200); d.close();
  n.registrar('prueba', 'uno', 'a'); n.registrar('prueba', 'dos', 'b'); assert.equal(n.registro.revisar().bien, true);
  assert.throws(() => n.b.hacer("UPDATE registro SET detalle='x'"));
  n.b.cruda.exec("DROP TRIGGER registro_fijo; UPDATE registro SET detalle='x' WHERE accion='uno'"); assert.equal(n.registro.revisar().bien, false);
  n.limpiar();
});

test('la web protege cuentas, panel y archivos', async t => {
  const base = preparar();
  const app = crearApp(crearConfig({ BASE_DATOS: join(base.dir, 'web.db'), RESPALDOS: join(base.dir, 'r2'), CLAVE_DATOS: clave(), CLAVE_FIRMA: clave(), CLAVE_PAGOS: clave() }));
  const secreto = app.ponerClave('clave-de-prueba-123');
  await new Promise(ok => app.srv.listen(0, 'localhost', ok));
  t.after(() => { app.srv.close(); app.srv.closeAllConnections(); app.b.cruda.close(); base.limpiar(); });
  const url = `http://localhost:${app.srv.address().port}`;
  const pedir = async (ruta, cuerpo, galleta = '', mas = {}) => {
    const r = await fetch(url + ruta, cuerpo === undefined ? { headers: { cookie: galleta } } : { method: 'POST', headers: { 'content-type': 'application/json', origin: url, 'x-grow-envios': '1', cookie: galleta, ...mas }, body: JSON.stringify(cuerpo) });
    return { estado: r.status, galleta: r.headers.get('set-cookie')?.split(';')[0], texto: await r.text(), cabeza: r.headers };
  };
  assert.equal((await pedir('/api/panel/datos')).estado, 401);
  assert.equal((await pedir('/api/pedidos')).estado, 401);
  assert.equal((await pedir('/api/registro', { nombre: 'Ana', correo: 'a@ejemplo.test', clave: 'larga-123' }, '', { origin: 'https://otro.sitio' })).estado, 403);
  const ana = await pedir('/api/registro', { nombre: 'Ana', correo: 'a@ejemplo.test', clave: 'larga-123' }), leo = await pedir('/api/registro', { nombre: 'Leo', correo: 'l@ejemplo.test', clave: 'larga-123' });
  const lineas = [{ v: variante(app, 'cocina-1'), c: 1 }], total = JSON.parse((await pedir('/api/cotizar', { pais: 'DO', lineas })).texto).total;
  const compra = JSON.parse((await pedir('/api/pedidos', { clave: 'web-pedido-000000001', pais: 'DO', lineas, totalVisto: total, direccion: DIRECCION.DO(1) }, ana.galleta)).texto);
  assert.equal((await pedir('/api/pedidos/' + compra.numero, undefined, ana.galleta)).estado, 200);
  assert.equal((await pedir('/api/pedidos/' + compra.numero, undefined, leo.galleta)).estado, 404);
  assert.equal((await pedir('/api/demo/pagar', { sesion: compra.sesion, resultado: 'aprobado' }, leo.galleta)).estado, 404);
  assert.equal((await pedir('/api/pagos/aviso', { sesion: compra.sesion, resultado: 'aprobado' })).estado, 401); // sin firma
  assert.equal((await pedir('/api/panel/datos', undefined, ana.galleta)).estado, 401);
  assert.equal((await pedir('/api/panel/entrar', { clave: 'clave-de-prueba-123' })).estado, 401); // falta el segundo paso
  const codigo = totp(secreto, Math.floor(Date.now() / 30000)), dueno = await pedir('/api/panel/entrar', { clave: 'clave-de-prueba-123', codigo });
  assert.equal(dueno.estado, 200); assert.equal((await pedir('/api/panel/datos', undefined, dueno.galleta)).estado, 200);
  assert.equal((await pedir('/api/panel/entrar', { clave: 'clave-de-prueba-123', codigo })).estado, 401); // el código no se reutiliza
  for (const r of ['/../src/config.js', '/%2e%2e/src/config.js', '/src/app.js', '/.env']) assert.doesNotMatch((await pedir(r)).texto, /CLAVE_DATOS|createServer/, r);
  assert.match((await pedir('/')).cabeza.get('content-security-policy'), /default-src 'none'/);
});
