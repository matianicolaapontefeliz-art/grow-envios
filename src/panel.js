// Números del panel. Todo en centavos de US$ para poder sumar países distintos.
const COBRADOS = "('confirmado','enviado','aduana','entregado','perdido','reemplazado','reembolsado')"; // paquetes que el proveedor sí cobró

export function crearPanel({ b, prov, paises, precios, pedidos, catalogo, registro, respaldos, cripto }) {
  function ganancia() {
    const porPais = {};
    for (const p of b.todos("SELECT p.* FROM pedidos p JOIN pagos g ON g.pedido=p.numero AND g.estado='pagado'")) {
      const x = porPais[p.pais] ||= { pais: p.pais, pedidos: 0, cobrado: 0, reembolsos: 0, impuestos: 0, comisiones: 0, proveedores: 0, aduana: 0, ganancia: 0 };
      const dev = b.uno('SELECT COALESCE(SUM(monto),0) s FROM reembolsos WHERE pedido=?', p.numero).s, usd = v => Math.round(v / p.cambio);
      const c = b.uno(`SELECT COALESCE(SUM(costo),0) c, COALESCE(SUM(aduana),0) a FROM paquetes WHERE pedido=? AND estado IN ${COBRADOS}`, p.numero);
      // En pedidos que aún no salen se cuenta el costo previsto, para no inflar la ganancia
      const falta = b.uno("SELECT COALESCE(SUM(costo),0) c, COALESCE(SUM(aduana),0) a FROM paquetes WHERE pedido=? AND estado IN ('pendiente','retenido','cancelando')", p.numero);
      const f = { cobrado: usd(p.total), reembolsos: usd(dev), impuestos: usd(JSON.parse(p.desglose).impuesto * (1 - dev / p.total)), comisiones: usd(p.comision), proveedores: c.c + falta.c, aduana: c.a + falta.a };
      x.pedidos++; for (const [k, v] of Object.entries(f)) x[k] += v;
      x.ganancia += f.cobrado - f.reembolsos - f.impuestos - f.comisiones - f.proveedores - f.aduana;
    }
    const lista = Object.values(porPais), total = lista.reduce((t, x) => { for (const k in x) if (k !== 'pais') t[k] = (t[k] || 0) + x[k]; return t; }, {});
    return { porPais: lista, total };
  }
  return {
    datos() {
      const problemas = b.todos('SELECT * FROM problemas WHERE resuelto IS NULL ORDER BY creado DESC');
      const conProblema = new Set(problemas.map(x => x.pedido));
      const lista = b.todos('SELECT * FROM pedidos ORDER BY numero DESC LIMIT 300').map(p => pedidos.ver(p, true));
      lista.sort((a, c) => (conProblema.has(c.numero) - conProblema.has(a.numero)) || c.numero - a.numero); // problemas primero
      return {
        problemas, pedidos: lista, numeros: ganancia(), registro: registro.ultimos(80), registroSano: registro.revisar().bien, respaldos: respaldos.listar().reverse().slice(0, 7), respaldosNube: !!respaldos.nube,
        paises: paises.todos().map(p => ({ codigo: p.codigo, nombre: p.nombre, activo: p.activo, verificado: p.verificado, cambio: p.cambio, ganancia: p.ganancia, moneda: p.moneda, idioma: p.idioma, impuesto: p.impuesto, aduanaTexto: p.aduanaTexto, devolucion: p.devolucion, prohibidos: p.prohibidos, permiso: p.permiso, revisar: p.revisar, fuentes: p.fuentes })),
        proveedores: prov.todos().map(c => { const e = prov.estado(c.id); return { id: c.id, nombre: c.nombre, simulado: c.simulado, activo: !!e.activo, fallas: e.fallas, error: e.error, visto: e.visto, modo: c.simular?.leerModo(), paises: ['DO', 'US', 'ES'].map(k => ({ pais: k, dias: c.atiende(k)?.dias })), productos: b.uno('SELECT COUNT(DISTINCT v.producto_id) n FROM enlaces e JOIN variantes v ON v.id=e.variante_id WHERE e.proveedor=?', c.id).n }; }),
        productos: catalogo.productos().map(p => { const vs = catalogo.variantes(p.id); return { id: p.id, nombre: p.nombre, foto: p.foto, pausado: !!p.pausado, ganancia: p.ganancia, etiquetas: p.etiquetas, existencia: vs.reduce((s, v) => s + catalogo.ofertas(v.id).reduce((t, o) => t + o.existencia, 0), 0), paises: paises.todos().filter(k => k.activo).map(k => { try { const r = precios.cotizar(k.codigo, [{ v: vs[0].id, c: 1 }], { exigirGanancia: false }); return r.interno ? { pais: k.codigo, total: r.publico.total, moneda: k.moneda, ganancia: r.interno.gananciaUsd } : { pais: k.codigo, no: r.publico.quitar[0]?.porque }; } catch (e) { return { pais: k.codigo, no: e.codigo }; } }) }; }),
        avisos: b.todos('SELECT * FROM avisos ORDER BY cuando DESC, rowid DESC LIMIT 60').map(a => ({ pedido: a.pedido, para: cripto.abrir(a.para), asunto: a.asunto, cuerpo: a.cuerpo, cuando: a.cuando })),
      };
    },
    ganancia,
  };
}
