// PRECIO FINAL = producto + envío + aduana + impuestos + comisión de pago + tu ganancia.
// Costos del proveedor en centavos de US$. Lo que paga el cliente, en centavos de su moneda.
import { Fallo, entero } from './fallo.js';
const DIA = 864e5;

export function crearPrecios({ cfg, b, catalogo, prov, paises, ofertas }) {
  const prohibido = (p, etiquetas) => etiquetas.split(',').some(e => e && p.prohibidos.includes(e));
  // Proveedores que pueden surtir esta línea en este país, con existencias
  function opciones(p, l, excluir, sinStock) {
    return catalogo.ofertas(l.v).flatMap(o => {
      const c = prov.dar(o.proveedor), est = prov.estado(o.proveedor), zona = c?.atiende(p.codigo);
      return zona && est.activo && !excluir.includes(o.proveedor) && (sinStock || o.existencia >= l.c) && o.costo > 0 ? [{ ...o, zona, enfermo: est.fallas >= cfg.reintentos }] : [];
    });
  }
  // Costo de un paquete (un proveedor) en US$
  function paquete(p, id, lineas) {
    const zona = prov.dar(id).atiende(p.codigo), gramos = lineas.reduce((s, l) => s + l.peso * l.c, 0), mercancia = lineas.reduce((s, l) => s + l.costo * l.c, 0), envio = zona.envio(gramos);
    const aduana = p.aduana({ origen: zona.origen, gramos, valorUsd: mercancia + envio, tipos: new Set(lineas.map(l => l.cat)).size, cambio: p.cambio });
    return { proveedor: id, lineas, mercancia, envio, aduana, dias: zona.dias };
  }
  const puntos = ps => ps.reduce((s, x) => s + x.mercancia + x.envio + x.aduana + x.dias[1] * cfg.valorDiaUsd, 0);

  // Elige proveedor por existencias, costo total, tiempo y país
  function repartir(p, lineas, sinStock) {
    const con = lineas.map(l => ({ l, ops: opciones(p, l, [], sinStock) }));
    const sanas = con.map(x => ({ l: x.l, ops: x.ops.some(o => !o.enfermo) ? x.ops.filter(o => !o.enfermo) : x.ops }));
    const linea = (x, id) => { const o = x.ops.find(y => y.proveedor === id); return o && { ...x.l, sku: o.sku, costo: o.costo }; };
    const porLinea = new Map();
    for (const x of sanas) { const mejor = x.ops.map(o => [o.proveedor, puntos([paquete(p, o.proveedor, [linea(x, o.proveedor)])])]).sort((a, c) => a[1] - c[1])[0][0]; (porLinea.get(mejor) || porLinea.set(mejor, []).get(mejor)).push(linea(x, mejor)); }
    let planes = [[...porLinea].map(([id, ls]) => paquete(p, id, ls))];
    for (const c of prov.activos()) { const ls = sanas.map(x => linea(x, c.id)); if (ls.every(Boolean)) planes.push([paquete(p, c.id, ls)]); }
    return planes.sort((a, c) => puntos(a) - puntos(c))[0];
  }

  // Devuelve lo que ve el cliente (publico) y lo que ve el dueño (interno)
  // Lo que queda para la tienda si cobra "total" (moneda del cliente) con estos costos en US$
  function cuentas(p, total, costosUsd) {
    const r = p.impuesto.tasa, impuesto = Math.round(total - total / (1 + r)), comision = Math.round(total * cfg.comisionPct + cfg.comisionFijaUsd * p.cambio);
    return { impuesto, comision, ganancia: total - impuesto - comision - costosUsd.reduce((s, x) => s + Math.round(x * p.cambio), 0) };
  }
  // ¿Se puede ofrecer este artículo con la oferta? Devuelve el precio de oferta o null.
  function rebaja(p, o, variante, normal, costosUsd) {
    const r = ofertas.calcular(o, variante, p.codigo, normal, p.redondeo);
    return r && (r.permite || cuentas(p, r.precio, costosUsd).ganancia > 0) ? r : null; // no se vende perdiendo si tú no lo aceptaste
  }

  function cotizar(codigo, pedidas, { exigirGanancia = true, conOfertas = true, sinStock = false } = {}) {
    const p = paises.activo(codigo);
    if (!Array.isArray(pedidas) || !pedidas.length || pedidas.length > 20) throw new Fallo(400, 'CARRITO');
    const junta = new Map(); for (const l of pedidas) { entero(l?.v, 1, 1e12, 'carrito'); entero(l?.c, 1, 10, 'carrito'); junta.set(l.v, (junta.get(l.v) || 0) + l.c); }
    const quitar = [], lineas = [];
    for (const [v, c] of junta) {
      const x = catalogo.variante(v);
      if (!x || x.pausado || c > 10) { quitar.push({ v, porque: 'NO_DISPONIBLE' }); continue; }
      if (prohibido(p, x.etiquetas)) { quitar.push({ v, porque: 'PROHIBIDO' }); continue; }
      if (!opciones(p, { v, c }, [], sinStock).length) { quitar.push({ v, porque: 'AGOTADO' }); continue; }
      lineas.push({ v, c, p: x.producto_id, cat: x.cat, peso: x.peso, ganancia: x.ganancia ?? p.ganancia, foto: x.foto, nombre: p.idioma === 'en' ? x.producto_en : x.producto, variante: p.idioma === 'en' ? `${x.eje_en}: ${x.nombre_en}` : `${x.eje}: ${x.nombre}` });
    }
    if (!lineas.length) return { publico: { pais: codigo, moneda: p.moneda, lineas: [], quitar, total: 0 }, interno: null };
    const plan = repartir(p, lineas, sinStock), r = p.impuesto.tasa, pct = cfg.comisionPct, fija = cfg.comisionFijaUsd;
    const suma = f => plan.reduce((s, x) => s + f(x), 0);
    const mercancia = suma(x => x.mercancia), envio = suma(x => x.envio), aduana = suma(x => x.aduana);
    const meta = suma(x => x.lineas.reduce((s, l) => s + l.costo * l.c * l.ganancia / 100, 0));
    // Se despeja el total: total/(1+impuesto) - comisión(total) - costos = ganancia
    const exacto = (mercancia + envio + aduana + meta + fija) / (1 / (1 + r) - pct) * p.cambio;
    const normal = Math.ceil(exacto / p.redondeo) * p.redondeo, local = usd => Math.round(usd * p.cambio);

    // Ofertas: cada artículo en oferta baja en la misma proporción que su precio de oferta
    let descuento = 0, perdidaAceptada = false;
    const activas = conOfertas ? ofertas.activas() : null;
    if (activas && lineas.some(l => activas.has(l.p))) {
      const suelto = lineas.map(l => { if (lineas.length === 1 && l.c === 1) return { total: normal, costos: [mercancia, envio, aduana] }; const x = cotizar(codigo, [{ v: l.v, c: 1 }], { exigirGanancia: false, conOfertas: false, sinStock }); return { total: x.publico.total, costos: x.interno.plan.flatMap(k => [k.mercancia, k.envio, k.aduana]) }; });
      const base = lineas.reduce((s, l, i) => s + suelto[i].total * l.c, 0), quedan = new Map();
      lineas.forEach((l, i) => {
        const o = activas.get(l.p); if (!o) return;
        const hay = quedan.get(o.id) ?? o.quedan ?? Infinity, unidades = Math.min(l.c, hay); if (!unidades) return;
        const x = rebaja(p, o, l.v, suelto[i].total, suelto[i].costos); if (!x) return;
        const parte = normal * (suelto[i].total * unidades) / base;
        const menos = Math.floor(parte * (1 - x.precio / suelto[i].total) / p.redondeo + 1e-9) * p.redondeo; if (menos <= 0) return;
        quedan.set(o.id, hay - unidades); descuento += menos; perdidaAceptada ||= x.permite;
        l.oferta = { id: x.id, pct: x.pct, unidades, descuento: menos };
      });
    }
    if (descuento && !perdidaAceptada && cuentas(p, normal - descuento, [mercancia, envio, aduana]).ganancia <= 0) { descuento = 0; for (const l of lineas) delete l.oferta; }
    const total = normal - descuento;
    const { impuesto, comision, ganancia: gananciaLocal } = cuentas(p, total, [mercancia, envio, aduana]);
    const productos = total + descuento - impuesto - comision - local(envio) - local(aduana); // antes del descuento
    if (p.tope.usd && productos / p.cambio > p.tope.usd) throw new Fallo(409, 'SUPERA_TOPE', { porque: p.tope.porque }); // se mide con el precio de venta
    if (p.tope.local && productos > p.tope.local) throw new Fallo(409, 'SUPERA_TOPE', { porque: p.tope.porque });
    if (exigirGanancia && gananciaLocal <= 0 && !perdidaAceptada) throw new Fallo(409, 'SIN_GANANCIA', { ganancia: gananciaLocal }); // no se vende perdiendo
    // Qué parte del total corresponde a cada paquete
    const peso = x => x.mercancia + x.envio + x.aduana, todo = suma(peso); let resto = total;
    plan.forEach((x, i) => { x.parte = i === plan.length - 1 ? resto : Math.round(total * peso(x) / todo); resto -= x.parte; });
    const hoy = cfg.ahora(), llega = [hoy + Math.max(...plan.map(x => x.dias[0])) * DIA, hoy + Math.max(...plan.map(x => x.dias[1])) * DIA];
    return {
      publico: { pais: codigo, moneda: p.moneda, lineas: lineas.map(({ ganancia, peso: _, ...l }) => l), quitar, productos, ...(descuento ? { descuento } : {}), envio: local(envio), aduana: local(aduana), impuesto, comision, total, llega, paquetes: plan.map(x => ({ articulos: x.lineas.reduce((s, l) => s + l.c, 0), llega: x.dias.map(d => hoy + d * DIA), lineas: x.lineas.map(l => l.v) })), impuestoNombre: p.impuesto.nombre },
      interno: { plan, total, impuesto, comision, ganancia: gananciaLocal, gananciaUsd: Math.round(gananciaLocal / p.cambio), tasa: r, cambio: p.cambio },
    };
  }
  // Neto en US$ que deja la parte del cliente de un paquete, para no despacharlo perdiendo
  const neto = (parte, tasa, cambio) => (parte / (1 + tasa) - parte * cfg.comisionPct) / cambio;
  return { cotizar, opciones, paquete, neto, prohibido, cuentas, rebaja };
}
