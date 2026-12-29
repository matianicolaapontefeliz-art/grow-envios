// Cómo se le muestra un pedido al cliente y al dueño (dueno = true trae costos y riesgo).
import { PAISES } from '../paises.js';
import { EN_CAMINO, RECIBIBLE } from './pedidos.js';

const DIA = 864e5;

export function crearVistas({ b, cripto, prov, rutaDe, paquetes, lineasDe, puedeDevolver, opiniones, cuentas }) {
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
      articulos: lineasDe(q).map(l => ({ v: l.v, c: l.c, foto: nombres[l.v]?.foto, variante: nombres[l.v]?.variante, nombre: dueno ? b.uno('SELECT p.nombre FROM variantes v JOIN productos p ON p.id=v.producto_id WHERE v.id=?', l.v).nombre : nombres[l.v]?.nombre, p: nombres[l.v]?.p })),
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
      ...(dueno ? { riesgo: p.riesgo, motivos: p.motivos, cambio: p.cambio } : { codigo: cuentas.codigo(p.numero, p.cliente_id), porResenar: p.estado === 'entregado' || EN_CAMINO.includes(p.estado) ? opiniones.porResenar(p.numero, [...new Set(JSON.parse(p.lineas).map(l => l.p))]) : [] }),
    };
  }

  // Resumen de una línea para las listas largas del panel
  const linea = p => { const c = cripto.abrir(p.contacto); return { numero: p.numero, pais: p.pais, moneda: p.moneda, estado: p.estado, creado: p.creado, total: p.total, cliente: c?.nombre || null, ciudad: c?.ciudad || null, articulos: JSON.parse(p.lineas).reduce((s, l) => s + l.c, 0), devolucion: p.devolucion || null }; };
  return { ver, linea };
}
