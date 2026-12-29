// EL RECORRIDO: cliente compra > pago confirmado > se elige proveedor > se crea el pedido
// > llega el seguimiento > se avisa > entrega o devolución.
//
// Cómo se evita mandar dos veces lo mismo:
//  1) la compra lleva una clave única: repetirla devuelve el mismo pedido;
//  2) cada aviso de pago se procesa una sola vez;
//  3) cada paquete tiene una referencia fija para el proveedor;
//  4) si no se sabe si el proveedor lo recibió, NUNCA se pasa a otro: se insiste con el mismo.
import { Fallo, texto } from './fallo.js';
import { PAISES, limpiarDireccion } from './paises.js';

const DIA = 864e5, HORA = 36e5;
const MOTIVOS = ['danado', 'distinto', 'talla', 'arrepentido', 'no_llego'];
const AVANCE = ['pendiente', 'confirmado', 'enviado', 'en_pais', 'aduana', 'reparto', 'entregado'];
const DE_PROVEEDOR = { recibido: 'confirmado', enviado: 'enviado', en_pais: 'en_pais', aduana: 'aduana', reparto: 'reparto', entregado: 'entregado' };
export const EN_CAMINO = ['enviado', 'en_pais', 'aduana', 'reparto'];
const PROBLEMAS = ['no_llega', 'danado', 'incompleto', 'cobro', 'otro'];
const DEMORAS = ['Aduanas pidió revisar los documentos del envío', 'El vuelo de carga cambió de fecha', 'Hay mucha carga por la temporada'];

export function crearPedidos({ cfg, b, cripto, prov, pagos, paises, precios, avisar, registrar, ofertas }) {
  const ahora = () => cfg.ahora(), enCurso = new Set();
  const pedido = n => b.uno('SELECT * FROM pedidos WHERE numero=?', n) || (() => { throw new Fallo(404, 'NO_EXISTE'); })();
  const paquetes = n => b.todos('SELECT * FROM paquetes WHERE pedido=? ORDER BY grupo', n);
  const ref = q => `GE-${q.pedido}-${q.id}`;
  const paso = (n, estado) => b.hacer('INSERT OR IGNORE INTO pasos VALUES(?,?,?)', n, estado, ahora());
  // Línea de tiempo de cada paquete: qué pasó, cuándo y dónde ("tipo|ciudad"; @destino = ciudad del cliente)
  const huella = (q, etapa, lugar, cuando = ahora()) => b.hacer('INSERT OR IGNORE INTO rastro VALUES(?,?,?,?)', q, etapa, cuando, lugar);
  const rutaDe = (q, pais) => prov.dar(q.proveedor)?.atiende(pais)?.ruta || [];
  const poner = (n, estado) => { b.hacer('UPDATE pedidos SET estado=? WHERE numero=?', estado, n); paso(n, estado); };
  const problema = (n, q, tipo, detalle) => b.hacer('INSERT INTO problemas VALUES(?,?,?,?,?,?,NULL) ON CONFLICT(clave) DO UPDATE SET detalle=excluded.detalle, resuelto=NULL', `${n}:${q || 0}:${tipo}`, n, q, tipo, detalle, ahora());
  const resolver = (n, q, ...tipos) => { for (const t of tipos) b.hacer('UPDATE problemas SET resuelto=? WHERE clave=? AND resuelto IS NULL', ahora(), `${n}:${q || 0}:${t}`); };
  const programar = (tipo, id, espera = 0) => b.hacer('INSERT INTO tareas VALUES(?,?,?,?) ON CONFLICT(clave) DO UPDATE SET proximo=excluded.proximo', `${tipo}:${id}`, tipo, id, ahora() + espera);
  const terminar = (tipo, id) => b.hacer('DELETE FROM tareas WHERE clave=?', `${tipo}:${id}`);
  const esperar = veces => cfg.esperaBase * 2 ** Math.min(veces, 8); // cada vez espera más, con tope

  // El estado del pedido lo marcan sus paquetes: el más atrasado manda
  function recalcular(n) {
    const p = pedido(n); if (['por_pagar', 'revision', 'vencido'].includes(p.estado)) return;
    const vivos = paquetes(n).filter(q => !['cancelado', 'reemplazado', 'reembolsado'].includes(q.estado));
    if (!vivos.length) { const devuelto = b.uno('SELECT COALESCE(SUM(monto),0) s FROM reembolsos WHERE pedido=?', n).s; if (devuelto >= p.total) poner(n, 'cancelado'); return; }
    if (vivos.every(q => q.estado === 'entregado')) { if (p.estado !== 'entregado') { b.hacer('UPDATE pedidos SET entregado=? WHERE numero=?', ahora(), n); poner(n, 'entregado'); } return; }
    const i = Math.min(...vivos.map(q => Math.max(0, AVANCE.indexOf(q.estado === 'perdido' ? 'enviado' : q.estado))));
    poner(n, ['pagado', 'preparando', 'enviado', 'en_pais', 'aduana', 'reparto', 'entregado'][i]);
  }

  // ───── Compra ─────
  function comprar(cli, d) {
    const clave = texto(d.clave, 64, 16, 'clave'), ya = b.uno('SELECT * FROM pedidos WHERE clave=?', clave);
    if (ya) { if (ya.cliente_id !== cli) throw new Fallo(409, 'CLAVE_USADA'); return { numero: ya.numero, sesion: b.uno('SELECT sesion FROM pagos WHERE pedido=?', ya.numero).sesion, repetido: true }; }
    const p = paises.activo(d.pais), direccion = limpiarDireccion(p.codigo, d.direccion);
    const { publico: q, interno: x } = precios.cotizar(p.codigo, d.lineas);
    if (q.quitar.length || q.total !== d.totalVisto) throw new Fallo(409, 'CAMBIO', q); // el cliente paga exactamente lo que vio
    const correo = cripto.abrir(b.uno('SELECT datos FROM clientes WHERE id=?', cli).datos).correo;
    return b.trato(() => {
      const n = b.uno('SELECT COALESCE(MAX(numero),1000)+1 n FROM pedidos').n, sesion = pagos.crearSesion();
      b.hacer('INSERT INTO pedidos(numero,cliente_id,clave,pais,moneda,idioma,cambio,estado,lineas,contacto,dir_idx,desglose,plan,total,tasa,comision,creado) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', n, cli, clave, p.codigo, p.moneda, p.idioma, p.cambio, 'por_pagar', JSON.stringify(q.lineas), cripto.cifrar({ ...direccion, correo }), cripto.indice(`${p.codigo}|${direccion.calle}|${direccion.postal || direccion.ciudad}`), JSON.stringify({ productos: q.productos, ...(q.descuento ? { descuento: q.descuento } : {}), envio: q.envio, aduana: q.aduana, impuesto: q.impuesto, comision: q.comision, total: q.total }), JSON.stringify({ gananciaPrevista: x.gananciaUsd }), q.total, x.tasa, x.comision, ahora());
      x.plan.forEach((k, i) => b.hacer('INSERT INTO paquetes(pedido,grupo,proveedor,lineas,estado,llega_min,llega_max,costo,aduana,parte) VALUES(?,?,?,?,?,?,?,?,?,?)', n, i + 1, k.proveedor, JSON.stringify(k.lineas.map(l => ({ v: l.v, sku: l.sku, c: l.c, cat: l.cat, peso: l.peso, costo: l.costo }))), 'pendiente', ahora() + k.dias[0] * DIA, ahora() + k.dias[1] * DIA, k.mercancia + k.envio, k.aduana, k.parte));
      b.hacer('INSERT INTO pagos(sesion,pedido,monto,moneda,estado) VALUES(?,?,?,?,?)', sesion, n, q.total, p.moneda, 'esperando');
      for (const l of q.lineas) if (l.oferta) ofertas.usar(n, l.oferta.id, l.oferta.unidades); // cuenta para el límite
      paso(n, 'por_pagar');
      return { numero: n, sesion };
    });
  }

  function riesgo(p, pago) {
    const motivos = []; let n = 0; const mas = (v, t) => { n += v; motivos.push(t); };
    if (p.total / p.cambio > cfg.riesgoMontoUsd) mas(40, 'monto alto');
    if (pago.paisTarjeta && pago.paisTarjeta !== p.pais) mas(35, `tarjeta de otro país (${pago.paisTarjeta})`);
    if (b.uno('SELECT COUNT(DISTINCT cliente_id) c FROM pedidos WHERE dir_idx=?', p.dir_idx).c >= 3) mas(30, 'misma dirección en varias cuentas');
    if (b.uno("SELECT COUNT(*) c FROM pedidos WHERE cliente_id=? AND creado>? AND estado!='vencido'", p.cliente_id, ahora() - HORA).c > 3) mas(30, 'muchos pedidos en una hora');
    if (pago.rechazos >= 2) mas(30, 'varios pagos rechazados antes');
    return { n, motivos: motivos.join(', ') };
  }

  // ───── Aviso de la pasarela (firmado). Puede llegar repetido. ─────
  function confirmarPago(crudo, firma) {
    if (!pagos.verificar(crudo, firma)) throw new Fallo(401, 'FIRMA');
    const e = JSON.parse(crudo);
    return b.trato(() => {
      if (!b.hacer('INSERT OR IGNORE INTO eventos VALUES(?,?)', String(e.id), ahora()).changes) return { repetido: true };
      const pago = b.uno('SELECT * FROM pagos WHERE sesion=?', String(e.sesion)); if (!pago) throw new Fallo(404, 'NO_EXISTE');
      const p = pedido(pago.pedido);
      if (e.monto !== pago.monto || e.moneda !== pago.moneda) { problema(p.numero, null, 'monto', `La pasarela avisó ${e.monto} ${e.moneda} y el pedido es ${pago.monto} ${pago.moneda}`); return { numero: p.numero, ignorado: true }; }
      if (e.resultado !== 'aprobado') {
        if (pago.estado === 'pagado') return { numero: p.numero, ignorado: true };
        b.hacer("UPDATE pagos SET rechazos=rechazos+1, estado='rechazado' WHERE sesion=?", pago.sesion);
        avisar(p, 'rechazado', { clave: 'rechazado' + pago.rechazos });
        if (pago.rechazos + 1 >= 3 && p.estado === 'por_pagar') { poner(p.numero, 'vencido'); problema(p.numero, null, 'fraude', 'Tres pagos rechazados seguidos'); }
        return { numero: p.numero, rechazado: true };
      }
      if (pago.estado === 'pagado') { // segundo cobro del mismo pedido: se devuelve
        if (e.ref !== pago.ref) { pagos.reembolsar({ clave: 'doble-' + e.ref, ref: e.ref, monto: e.monto }); problema(p.numero, null, 'doble_cobro', 'Llegó un segundo cobro y se devolvió'); }
        return { numero: p.numero, repetido: true };
      }
      b.hacer("UPDATE pagos SET estado='pagado', ref=?, pais_tarjeta=? WHERE sesion=?", e.ref, e.paisTarjeta || '', pago.sesion);
      if (p.estado !== 'por_pagar') { reembolsar(p.numero, p.total, 'El pedido ya estaba cerrado', 'tarde'); return { numero: p.numero, reembolsado: true }; }
      const r = riesgo(p, { paisTarjeta: e.paisTarjeta, rechazos: pago.rechazos });
      b.hacer('UPDATE pedidos SET riesgo=?, motivos=? WHERE numero=?', r.n, r.motivos, p.numero);
      if (r.n >= cfg.riesgoLimite) { poner(p.numero, 'revision'); problema(p.numero, null, 'fraude', r.motivos); avisar(p, 'revision'); return { numero: p.numero, revision: true }; }
      despachar(p.numero);
      return { numero: p.numero };
    });
  }
  function despachar(n) { poner(n, 'pagado'); avisar(pedido(n), 'pagado'); for (const q of paquetes(n)) { huella(q.id, 'confirmado', 'tienda|'); programar('enviar', q.id); } }
  // Lo más que se puede pagar por un paquete sin perder más de lo que ya se aceptó al venderlo
  const tope = (q, p) => Math.max(precios.neto(q.parte, p.tasa, p.cambio), q.costo + q.aduana);

  // ───── Crear el pedido en el proveedor ─────
  const intento = q => { b.hacer('INSERT OR IGNORE INTO intentos(ref,paquete,proveedor) VALUES(?,?,?)', `${ref(q)}@${q.proveedor}`, q.id, q.proveedor); return b.uno('SELECT * FROM intentos WHERE ref=?', `${ref(q)}@${q.proveedor}`); };
  const lineasDe = q => JSON.parse(q.lineas);
  const costoCon = (p, id, ls) => { const k = precios.paquete(paises.leer(p.pais), id, ls); return { ...k, total: k.mercancia + k.envio + k.aduana }; };

  function retener(q, tipo, detalle) { b.hacer("UPDATE paquetes SET estado='retenido' WHERE id=?", q.id); terminar('enviar', q.id); problema(q.pedido, q.id, tipo, detalle); }

  // Pasa el paquete al proveedor de respaldo. Devuelve false si no hay uno que sirva.
  function respaldo(q, porque) {
    const p = pedido(q.pedido), pais = paises.leer(p.pais), usados = b.todos('SELECT proveedor FROM intentos WHERE paquete=?', q.id).map(x => x.proveedor), ls = lineasDe(q);
    for (const c of prov.activos()) {
      if (usados.includes(c.id) || !c.atiende(p.pais)) continue;
      const nuevas = ls.map(l => { const o = precios.opciones(pais, l, usados).find(y => y.proveedor === c.id); return o && { ...l, sku: o.sku, costo: o.costo }; });
      if (!nuevas.every(Boolean)) continue;
      const k = costoCon(p, c.id, nuevas);
      if (k.total > tope(q, p)) { retener(q, 'perdida', `${porque}. El respaldo, ${c.nombre}, te haría perder dinero`); return true; }
      b.hacer('UPDATE paquetes SET proveedor=?, lineas=?, costo=?, aduana=?, llega_min=?, llega_max=? WHERE id=?', c.id, JSON.stringify(nuevas), k.mercancia + k.envio, k.aduana, ahora() + k.dias[0] * DIA, ahora() + k.dias[1] * DIA, q.id);
      registrar('sistema', 'respaldo', `Pedido #${q.pedido}: ${porque}. Pasa a ${c.nombre}`);
      programar('enviar', q.id);
      return true;
    }
    return false;
  }

  async function enviar(id) {
    if (enCurso.has(id)) return; enCurso.add(id);
    try {
      const q = b.uno('SELECT * FROM paquetes WHERE id=?', id);
      if (!q || q.estado !== 'pendiente') return terminar('enviar', id);
      const p = pedido(q.pedido), i = intento(q), ls = lineasDe(q), direccion = cripto.abrir(p.contacto);
      try {
        if (!i.dudoso) { // antes de pedir: ¿sigue habiendo, y al mismo precio?
          const o = await prov.llamar(q.proveedor, 'ofertas', ls.map(l => l.sku));
          if (ls.some(l => !(o[l.sku]?.existencia >= l.c))) throw Object.assign(new Error('Producto agotado'), { tipo: 'agotado' });
          if (costoCon(p, q.proveedor, ls.map(l => ({ ...l, costo: o[l.sku].costo }))).total > tope(q, p)) throw Object.assign(new Error('El proveedor subió el precio'), { tipo: 'caro' });
          b.hacer('UPDATE intentos SET dudoso=1 WHERE ref=?', i.ref); // por si se apaga a mitad de camino
        }
        if (b.uno('SELECT estado FROM paquetes WHERE id=?', id).estado !== 'pendiente') return;
        const r = await prov.llamar(q.proveedor, 'crear', { ref: ref(q), lineas: ls.map(l => ({ sku: l.sku, c: l.c })), direccion, pais: p.pais });
        b.trato(() => {
          b.hacer("UPDATE intentos SET resultado='creado', veces=veces+1 WHERE ref=?", i.ref);
          b.hacer("UPDATE paquetes SET estado=CASE estado WHEN 'cancelando' THEN 'cancelando' ELSE 'confirmado' END, ref=? WHERE id=?", r.id, id);
          terminar('enviar', id); resolver(q.pedido, id, 'envio', 'dudoso', 'agotado', 'perdida');
          huella(id, 'preparando', 'almacen|' + (rutaDe(q, p.pais)[0] || ''));
          recalcular(q.pedido); if (b.uno('SELECT estado FROM paquetes WHERE id=?', id).estado === 'confirmado') avisar(pedido(q.pedido), 'preparando');
        });
      } catch (e) {
        if (!e.tipo) throw e;
        if (b.uno('SELECT estado FROM paquetes WHERE id=?', id).estado !== 'pendiente') return; // lo cancelaron mientras tanto
        const veces = i.veces + 1;
        // Si ya se había intentado crear, solo una respuesta clara del proveedor quita la duda
        const dudoso = e.tipo === 'sin_respuesta' ? (b.uno('SELECT dudoso FROM intentos WHERE ref=?', i.ref).dudoso) : ['agotado', 'rechazado', 'caro'].includes(e.tipo) ? 0 : i.dudoso;
        b.hacer('UPDATE intentos SET veces=?, dudoso=?, resultado=? WHERE ref=?', veces, dudoso, e.tipo, i.ref);
        if (dudoso) {
          programar('enviar', id, esperar(veces));
          if (veces >= cfg.reintentos) problema(q.pedido, id, 'dudoso', `${prov.dar(q.proveedor).nombre} no responde y no sabemos si tomó el pedido. Se insiste con el mismo; no se manda a otro para no duplicar.`);
          return;
        }
        if (['sin_conexion', 'sin_respuesta'].includes(e.tipo) && veces < cfg.reintentos) return programar('enviar', id, esperar(veces));
        if (respaldo(q, e.message)) return;
        if (['agotado', 'rechazado'].includes(e.tipo)) return retener(q, 'agotado', `${e.message} y no hay respaldo. Reintenta más tarde o reembolsa.`);
        if (e.tipo === 'caro') return retener(q, 'perdida', `${e.message}: despacharlo te haría perder dinero`);
        programar('enviar', id, esperar(veces)); problema(q.pedido, id, 'envio', `${prov.dar(q.proveedor).nombre}: ${e.message}. Se sigue intentando.`);
      }
    } finally { enCurso.delete(id); }
  }

  // ───── Cancelar y reembolsar ─────
  function reembolsar(n, monto, motivo, clave) {
    const p = pedido(n), pago = b.uno("SELECT ref FROM pagos WHERE pedido=? AND estado='pagado'", n); if (!pago) return 0;
    const id = `${n}:${clave}`; if (b.uno('SELECT 1 x FROM reembolsos WHERE clave=?', id)) return 0;
    const libre = p.total - b.uno('SELECT COALESCE(SUM(monto),0) s FROM reembolsos WHERE pedido=?', n).s, m = Math.min(monto, libre); if (m <= 0) return 0;
    b.hacer('INSERT INTO reembolsos VALUES(?,?,?,?,?,?)', id, n, m, motivo, pagos.reembolsar({ clave: id, ref: pago.ref, monto: m }), ahora());
    avisar(p, 'reembolso', { clave: 'reembolso:' + clave, monto: m });
    return m;
  }
  function anular(q, motivo) { // el paquete ya no saldrá: se marca y se devuelve su dinero
    b.trato(() => {
      b.hacer("UPDATE paquetes SET estado='cancelado' WHERE id=?", q.id); terminar('enviar', q.id); terminar('cancelar', q.id);
      resolver(q.pedido, q.id, 'envio', 'dudoso', 'agotado', 'perdida', 'atraso', 'cancelacion');
      reembolsar(q.pedido, q.parte, motivo, 'paquete' + q.id);
      recalcular(q.pedido);
      if (pedido(q.pedido).estado === 'cancelado') avisar(pedido(q.pedido), 'cancelado');
    });
  }
  async function cancelarPaquete(q, motivo) {
    const dudosos = b.todos('SELECT proveedor FROM intentos WHERE paquete=? AND (dudoso=1 OR resultado=?)', q.id, 'creado');
    if (q.estado === 'retenido' || (q.estado === 'pendiente' && !dudosos.length)) { anular(q, motivo); return 'cancelado'; }
    if (!['pendiente', 'confirmado', 'cancelando'].includes(q.estado)) return 'ya_salio';
    if (enCurso.has(q.id)) { b.hacer("UPDATE paquetes SET estado='cancelando' WHERE id=?", q.id); terminar('enviar', q.id); programar('cancelar', q.id, cfg.esperaBase); return 'pendiente'; }
    b.hacer("UPDATE paquetes SET estado='cancelando' WHERE id=?", q.id); terminar('enviar', q.id);
    try {
      if (!await prov.llamar(q.proveedor, 'cancelar', ref(q))) { b.hacer("UPDATE paquetes SET estado='confirmado' WHERE id=?", q.id); terminar('cancelar', q.id); problema(q.pedido, q.id, 'cancelacion', 'El proveedor ya lo envió: no se pudo cancelar'); return 'ya_salio'; }
      anular(q, motivo); return 'cancelado';
    } catch (e) { if (!e.tipo) throw e; programar('cancelar', q.id, cfg.esperaBase); problema(q.pedido, q.id, 'cancelacion', 'Cancelación pendiente: el proveedor no responde'); return 'pendiente'; }
  }
  async function cancelar(n, motivo = 'Cancelado por el cliente') {
    const p = pedido(n);
    if (p.estado === 'por_pagar') { poner(n, 'cancelado'); b.hacer("UPDATE paquetes SET estado='cancelado' WHERE pedido=?", n); avisar(p, 'cancelado'); return { cancelado: true }; }
    if (p.estado === 'revision') { b.trato(() => { reembolsar(n, p.total, motivo, 'total'); b.hacer("UPDATE paquetes SET estado='cancelado' WHERE pedido=?", n); poner(n, 'cancelado'); resolver(n, null, 'fraude'); avisar(p, 'cancelado'); }); return { cancelado: true }; }
    const vivos = paquetes(n).filter(q => !['cancelado', 'reemplazado', 'reembolsado'].includes(q.estado));
    if (!['pagado', 'preparando'].includes(p.estado) || !vivos.length) throw new Fallo(409, 'NO_SE_PUEDE_CANCELAR');
    const r = []; for (const q of vivos) r.push(await cancelarPaquete(q, motivo));
    registrar('sistema', 'cancelacion', `Pedido #${n}: ${r.join(', ')}`);
    return { cancelado: r.every(x => x === 'cancelado'), pendiente: r.includes('pendiente'), yaSalio: r.includes('ya_salio') };
  }

  // ───── Seguimiento, atrasos, pérdidas y vencidos ─────
  // Marca un paquete como atrasado, con el motivo y la nueva fecha
  function atrasar(q, motivo, nueva) {
    b.hacer('UPDATE paquetes SET atrasado=1 WHERE id=?', q.id);
    b.hacer('INSERT INTO atrasos VALUES(?,?,?,?) ON CONFLICT(paquete) DO UPDATE SET motivo=excluded.motivo, nueva=excluded.nueva, cuando=excluded.cuando', q.id, motivo, nueva, ahora());
    problema(q.pedido, q.id, 'atraso', motivo); avisar(pedido(q.pedido), 'atraso', { clave: 'atraso:' + q.id, motivo, fecha: nueva });
  }
  // Pregunta a un proveedor (o transportista) cómo va un paquete y anota lo nuevo
  async function seguir(q) {
    let r; try { r = await prov.llamar(q.proveedor, 'consultar', ref(q)); } catch { return; }
    if (!r) return problema(q.pedido, q.id, 'envio', 'El proveedor dice que no tiene este pedido');
    if (r.estado === 'cancelado') return retener(q, 'agotado', 'El proveedor canceló el pedido. Reintenta o reembolsa.');
    const nuevo = DE_PROVEEDOR[r.estado], actual = b.uno('SELECT * FROM paquetes WHERE id=?', q.id);
    const avanza = nuevo && (actual.estado === 'perdido' ? nuevo === 'entregado' : AVANCE.indexOf(nuevo) > AVANCE.indexOf(actual.estado));
    b.trato(() => {
      if (r.url && /^https:\/\//.test(r.url)) b.hacer('INSERT INTO enlaces_rastreo VALUES(?,?) ON CONFLICT(paquete) DO UPDATE SET url=excluded.url', q.id, String(r.url).slice(0, 500));
      if (r.motivo && r.nuevaFecha && nuevo !== 'entregado' && b.uno('SELECT motivo FROM atrasos WHERE paquete=?', q.id)?.motivo !== r.motivo) atrasar(actual, String(r.motivo).slice(0, 200), +r.nuevaFecha);
      if (!avanza) return;
      for (const e of r.eventos || []) if (AVANCE.includes(e.paso)) huella(q.id, e.paso, String(e.lugar || '').slice(0, 80), +e.cuando || ahora());
      huella(q.id, nuevo, '');
      b.hacer('UPDATE paquetes SET estado=?, guia=?, transportista=? WHERE id=?', nuevo, r.guia, r.transportista, q.id);
      if (nuevo === 'entregado') resolver(q.pedido, q.id, 'atraso', 'perdido');
      recalcular(q.pedido); if (nuevo !== 'confirmado') avisar(pedido(q.pedido), nuevo, { clave: `${nuevo}:${q.id}`, guia: r.guia });
    });
  }
  async function sincronizar() {
    for (const q of b.todos("SELECT * FROM paquetes WHERE estado IN ('confirmado','enviado','en_pais','aduana','reparto','perdido')")) await seguir(q);
  }
  function revisarTiempos() {
    for (const q of b.todos("SELECT * FROM paquetes WHERE estado IN ('pendiente','confirmado','enviado','en_pais','aduana','reparto')")) {
      const p = pedido(q.pedido); if (['por_pagar', 'revision', 'vencido', 'cancelado'].includes(p.estado)) continue;
      const fecha = Math.max(q.llega_max, b.uno('SELECT nueva FROM atrasos WHERE paquete=?', q.id)?.nueva ?? 0); if (ahora() <= fecha) continue;
      if (ahora() > fecha + cfg.diasPerdido * DIA && EN_CAMINO.includes(q.estado)) {
        b.hacer("UPDATE paquetes SET estado='perdido' WHERE id=?", q.id); resolver(q.pedido, q.id, 'atraso'); problema(q.pedido, q.id, 'perdido', 'Lleva demasiado sin llegar. Reenvía o reembolsa.'); avisar(p, 'perdido', { clave: 'perdido:' + q.id });
      } else if (!q.atrasado) atrasar(q, 'Pasó la fecha prometida y el transportista aún no confirma la llegada', ahora() + 5 * DIA);
    }
    for (const p of b.todos("SELECT * FROM pedidos WHERE estado='por_pagar' AND creado<?", ahora() - cfg.horasSinPagar * HORA)) { poner(p.numero, 'vencido'); b.hacer("UPDATE paquetes SET estado='cancelado' WHERE pedido=?", p.numero); }
  }

  // ───── Lo que el cliente puede hacer mientras espera ─────
  const paqueteDe = (n, id) => b.uno('SELECT * FROM paquetes WHERE id=? AND pedido=?', id, n) || (() => { throw new Fallo(404, 'NO_EXISTE'); })();
  const RECIBIBLE = [...EN_CAMINO, 'entregado', 'perdido'];
  function recibi(n, id) {
    const q = paqueteDe(n, id); if (!RECIBIBLE.includes(q.estado)) throw new Fallo(409, 'ESTADO_INVALIDO');
    b.trato(() => {
      b.hacer('INSERT OR IGNORE INTO recibidos VALUES(?,?)', q.id, ahora());
      if (q.estado === 'entregado') return;
      b.hacer("UPDATE paquetes SET estado='entregado' WHERE id=?", q.id); huella(q.id, 'entregado', 'destino|@destino');
      resolver(n, q.id, 'atraso', 'perdido'); recalcular(n); avisar(pedido(n), 'entregado', { clave: `entregado:${q.id}` });
    });
  }
  function reclamar(n, d) {
    const p = pedido(n); if (['por_pagar', 'vencido'].includes(p.estado)) throw new Fallo(409, 'ESTADO_INVALIDO');
    if (!PROBLEMAS.includes(d.tipo)) throw new Fallo(400, 'CAMPO', { campo: 'tipo' });
    const detalle = texto(d.detalle, 800, 5, 'detalle');
    if (b.uno('SELECT COUNT(*) c FROM reclamos WHERE pedido=?', n).c >= 10) throw new Fallo(429, 'MUCHOS_INTENTOS', { espera: 3600 });
    b.trato(() => { b.hacer('INSERT INTO reclamos(pedido,tipo,detalle,creado) VALUES(?,?,?,?)', n, d.tipo, cripto.cifrar(detalle), ahora()); problema(n, null, 'reclamo', 'El cliente reportó un problema'); });
  }
  function responder(n, id, respuesta) {
    const r = b.uno('SELECT * FROM reclamos WHERE id=? AND pedido=?', id, n); if (!r) throw new Fallo(404, 'NO_EXISTE');
    const t = texto(respuesta, 800, 2, 'respuesta');
    b.trato(() => {
      b.hacer('UPDATE reclamos SET respuesta=?, respondido=? WHERE id=?', cripto.cifrar(t), ahora(), id);
      if (!b.uno('SELECT 1 x FROM reclamos WHERE pedido=? AND respuesta IS NULL', n)) resolver(n, null, 'reclamo');
      avisar(pedido(n), 'respuesta', { clave: 'respuesta:' + id });
    });
  }

  // ───── Solo demostración: mover un paquete sin esperar ─────
  async function demoAvanzar(n, id) {
    let q = paqueteDe(n, id); if (['por_pagar', 'revision', 'vencido', 'cancelado'].includes(pedido(n).estado)) throw new Fallo(409, 'ESTADO_INVALIDO');
    if (q.estado === 'pendiente') { programar('enviar', id); await enviar(id); return; }
    if (!['confirmado', ...EN_CAMINO].includes(q.estado)) throw new Fallo(409, 'ESTADO_INVALIDO');
    const s = prov.dar(q.proveedor).simular; if (!s) throw new Fallo(409, 'ESTADO_INVALIDO');
    s.avanzar(ref(q)); await seguir(q);
  }
  function demoAtraso(n, id) {
    const q = paqueteDe(n, id); if (!['pendiente', 'confirmado', ...EN_CAMINO].includes(q.estado) || ['por_pagar', 'revision', 'vencido'].includes(pedido(n).estado)) throw new Fallo(409, 'ESTADO_INVALIDO');
    b.trato(() => atrasar(q, DEMORAS[q.id % DEMORAS.length], Math.max(q.llega_max, ahora()) + 6 * DIA));
  }
  async function procesar() {
    for (const t of b.todos('SELECT * FROM tareas WHERE proximo<=? ORDER BY proximo LIMIT 100', ahora())) {
      if (t.tipo === 'enviar') await enviar(t.dato);
      else { const q = b.uno('SELECT * FROM paquetes WHERE id=?', t.dato); if (q?.estado !== 'cancelando') terminar('cancelar', t.dato); else { b.hacer('UPDATE tareas SET proximo=? WHERE clave=?', ahora() + cfg.esperaBase * 4, t.clave); await cancelarPaquete(q, 'Cancelado'); } }
    }
  }

  // ───── Devoluciones ─────
  const puedeDevolver = p => p.estado === 'entregado' && ahora() < p.entregado + PAISES[p.pais].devolucion * DIA && !b.uno('SELECT 1 x FROM devoluciones WHERE pedido=?', p.numero);
  function pedirDevolucion(n, d) {
    const p = pedido(n); if (!puedeDevolver(p)) throw new Fallo(409, 'NO_SE_PUEDE_DEVOLVER');
    if (!MOTIVOS.includes(d.motivo)) throw new Fallo(400, 'CAMPO', { campo: 'motivo' });
    b.hacer('INSERT INTO devoluciones VALUES(?,?,?,?,?)', n, d.motivo, d.detalle ? cripto.cifrar(texto(d.detalle, 500, 0, 'detalle')) : '', 'pedida', ahora());
    problema(n, null, 'devolucion', 'El cliente pidió una devolución');
  }
  function decidirDevolucion(n, accion) {
    const d = b.uno('SELECT * FROM devoluciones WHERE pedido=?', n), p = pedido(n);
    const sigue = { aprobar: ['pedida', 'aprobada'], rechazar: ['pedida', 'rechazada'], recibida: ['aprobada', 'reembolsada'] }[accion];
    if (!d || !sigue || d.estado !== sigue[0]) throw new Fallo(409, 'ESTADO_INVALIDO');
    b.trato(() => {
      b.hacer('UPDATE devoluciones SET estado=? WHERE pedido=?', sigue[1], n);
      if (accion === 'aprobar') avisar(p, 'devolucion_aprobada');
      if (accion === 'rechazar') { avisar(p, 'devolucion_rechazada'); resolver(n, null, 'devolucion'); }
      if (accion === 'recibida') { reembolsar(n, p.total, 'Devolución', 'devolucion'); resolver(n, null, 'devolucion'); paso(n, 'devuelto'); }
    });
  }

  // ───── Decisiones del dueño sobre un problema ─────
  async function accion(n, que, paqueteId) {
    const p = pedido(n);
    if (que === 'aprobar_fraude') { if (p.estado !== 'revision') throw new Fallo(409, 'ESTADO_INVALIDO'); b.trato(() => { resolver(n, null, 'fraude'); despachar(n); }); return; }
    if (que === 'cancelar') return cancelar(n, 'Cancelado por GROW Envíos');
    const q = b.uno('SELECT * FROM paquetes WHERE id=? AND pedido=?', paqueteId, n); if (!q) throw new Fallo(404, 'NO_EXISTE');
    if (que === 'reintentar') {
      if (!['retenido', 'pendiente'].includes(q.estado)) throw new Fallo(409, 'ESTADO_INVALIDO');
      b.trato(() => { b.hacer('DELETE FROM intentos WHERE paquete=? AND dudoso=0', q.id); b.hacer('UPDATE intentos SET veces=0 WHERE paquete=?', q.id); b.hacer("UPDATE paquetes SET estado='pendiente' WHERE id=?", q.id); resolver(n, q.id, 'agotado', 'perdida', 'envio'); programar('enviar', q.id); });
    } else if (que === 'reenviar') { // paquete perdido: uno NUEVO, con referencia nueva
      if (q.estado !== 'perdido') throw new Fallo(409, 'ESTADO_INVALIDO');
      b.trato(() => {
        b.hacer("UPDATE paquetes SET estado='reemplazado' WHERE id=?", q.id); resolver(n, q.id, 'perdido', 'atraso');
        const id = Number(b.hacer("INSERT INTO paquetes(pedido,grupo,proveedor,lineas,estado,llega_min,llega_max,costo,aduana,parte) VALUES(?,(SELECT MAX(grupo)+1 FROM paquetes WHERE pedido=?),?,?,'pendiente',?,?,?,?,?)", n, n, q.proveedor, q.lineas, ahora() + 7 * DIA, ahora() + 20 * DIA, q.costo, q.aduana, q.parte).lastInsertRowid);
        programar('enviar', id); recalcular(n);
      });
    } else if (que === 'reembolsar') {
      if (q.estado === 'perdido') b.trato(() => { b.hacer("UPDATE paquetes SET estado='reembolsado' WHERE id=?", q.id); reembolsar(n, q.parte, 'Paquete perdido', 'paquete' + q.id); resolver(n, q.id, 'perdido', 'atraso'); recalcular(n); });
      else await cancelarPaquete(q, 'Reembolsado por GROW Envíos');
    } else throw new Fallo(400, 'CAMPO', { campo: 'accion' });
  }

  // ───── Vistas ─────
  function paqueteVisto(q, p, direccion, nombres, dueno) {
    const atraso = b.uno('SELECT motivo,nueva,cuando FROM atrasos WHERE paquete=?', q.id), ciudad = direccion?.ciudad || '';
    const ruta = rutaDe(q, p.pais);
    return {
      id: q.id, grupo: q.grupo, estado: q.estado, atrasado: !!q.atrasado, guia: q.guia, transportista: q.transportista, llega: [q.llega_min, q.llega_max],
      atraso: atraso && q.atrasado && !['entregado', 'cancelado', 'reembolsado', 'reemplazado'].includes(q.estado) ? { ...atraso } : null,
      url: b.uno('SELECT url FROM enlaces_rastreo WHERE paquete=?', q.id)?.url || null,
      recibido: b.uno('SELECT cuando FROM recibidos WHERE paquete=?', q.id)?.cuando || null,
      puedeRecibir: RECIBIBLE.includes(q.estado) && !b.uno('SELECT 1 x FROM recibidos WHERE paquete=?', q.id) && !b.uno('SELECT 1 x FROM devoluciones WHERE pedido=?', q.pedido), // si ya pidió devolverlo, lo tiene
      simulado: !!prov.dar(q.proveedor)?.simular, // los botones de «Simular» solo salen con proveedores de prueba
      internacional: ruta.length > 1 && !prov.dar(q.proveedor)?.atiende(p.pais)?.local,
      ruta: ruta.length ? [...ruta, ciudad].filter((x, i, l) => x && x !== l[i - 1]) : [],
      rastro: b.todos('SELECT paso,cuando,lugar FROM rastro WHERE paquete=? ORDER BY cuando,rowid', q.id).map(x => ({ paso: x.paso, cuando: x.cuando, lugar: x.lugar.replace('@destino', ciudad) })),
      articulos: lineasDe(q).map(l => ({ v: l.v, c: l.c, foto: nombres[l.v]?.foto, variante: nombres[l.v]?.variante, nombre: dueno ? b.uno('SELECT p.nombre FROM variantes v JOIN productos p ON p.id=v.producto_id WHERE v.id=?', l.v).nombre : nombres[l.v]?.nombre })),
      ...(dueno ? { proveedor: prov.dar(q.proveedor)?.nombre, ref: q.ref, costo: q.costo, aduana: q.aduana } : {}),
    };
  }
  function ver(p, dueno) {
    const d = b.uno('SELECT motivo,estado,creado,detalle FROM devoluciones WHERE pedido=?', p.numero);
    const nombres = Object.fromEntries(JSON.parse(p.lineas).map(l => [l.v, l])), direccion = cripto.abrir(p.contacto);
    return {
      numero: p.numero, pais: p.pais, moneda: p.moneda, idioma: p.idioma, estado: p.estado, creado: p.creado, entregado: p.entregado, lineas: JSON.parse(p.lineas), desglose: JSON.parse(p.desglose), direccion,
      paquetes: paquetes(p.numero).map(q => paqueteVisto(q, p, direccion, nombres, dueno)),
      pasos: b.todos('SELECT estado,cuando FROM pasos WHERE pedido=? ORDER BY cuando,rowid', p.numero).map(x => ({ ...x })),
      devolucion: d ? { motivo: d.motivo, estado: d.estado, creado: d.creado, ...(dueno ? { detalle: d.detalle ? cripto.abrir(d.detalle) : '' } : {}) } : null,
      reclamos: b.todos('SELECT * FROM reclamos WHERE pedido=? ORDER BY id', p.numero).map(r => ({ id: r.id, tipo: r.tipo, detalle: r.detalle ? cripto.abrir(r.detalle) : '', creado: r.creado, respuesta: r.respuesta ? cripto.abrir(r.respuesta) : null, respondido: r.respondido })),
      reembolsado: b.uno('SELECT COALESCE(SUM(monto),0) s FROM reembolsos WHERE pedido=?', p.numero).s,
      puedeDevolver: puedeDevolver(p), devolverHasta: p.estado === 'entregado' ? p.entregado + PAISES[p.pais].devolucion * DIA : null, puedeCancelar: ['por_pagar', 'pagado', 'preparando', 'revision'].includes(p.estado), puedeReportar: !['por_pagar', 'vencido'].includes(p.estado),
      ...(p.estado === 'por_pagar' ? { sesion: b.uno('SELECT sesion FROM pagos WHERE pedido=?', p.numero)?.sesion } : {}),
      ...(dueno ? { riesgo: p.riesgo, motivos: p.motivos, cambio: p.cambio } : {}),
    };
  }

  function olvidar(cli) { // borrar cuenta: se cierran los pedidos sin pagar y se quitan los datos personales
    b.trato(() => {
      for (const p of b.todos("SELECT numero FROM pedidos WHERE cliente_id=? AND estado='por_pagar'", cli)) { poner(p.numero, 'vencido'); b.hacer("UPDATE paquetes SET estado='cancelado' WHERE pedido=?", p.numero); }
      b.hacer('UPDATE avisos SET para=? WHERE pedido IN (SELECT numero FROM pedidos WHERE cliente_id=?)', cripto.cifrar(''), cli);
      b.hacer("UPDATE devoluciones SET detalle='' WHERE pedido IN (SELECT numero FROM pedidos WHERE cliente_id=?)", cli);
      b.hacer("UPDATE reclamos SET detalle='', respuesta=CASE WHEN respuesta IS NULL THEN NULL ELSE '' END WHERE pedido IN (SELECT numero FROM pedidos WHERE cliente_id=?)", cli);
      b.hacer('UPDATE pedidos SET contacto=NULL, dir_idx=NULL WHERE cliente_id=?', cli);
      b.hacer('DELETE FROM clientes WHERE id=?', cli);
    });
  }

  return { olvidar, comprar, confirmarPago, procesar, enviar, sincronizar, revisarTiempos, cancelar, accion, pedirDevolucion, decidirDevolucion, reembolsar, ver, pedido, recibi, reclamar, responder, demoAvanzar, demoAtraso,
    mio(cli, n) { const p = b.uno('SELECT * FROM pedidos WHERE numero=? AND cliente_id=?', n, cli); if (!p) throw new Fallo(404, 'NO_EXISTE'); return p; },
    mios: cli => b.todos('SELECT * FROM pedidos WHERE cliente_id=? ORDER BY numero DESC', cli).map(p => ver(p)) };
}
