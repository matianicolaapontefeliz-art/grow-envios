// LA VITRINA: el precio de cada artículo en cada país, calculado una vez y guardado en memoria.
// Cuando algo cambia se recalcula solo ese producto. Las ofertas se aplican al leer, para que al
// vencer una el precio normal vuelva en ese mismo instante.
const VALE = 10 * 60e3, FRESCO = 5000;

export function crearVitrina({ cfg, b, catalogo, prov, paises, precios, ofertas }) {
  const guardado = new Map(); // país → { cuando, productos: Map(id → { x, vs }) }
  const mostrado = new Map(); // país → lista ya con ofertas

  // Precio normal de 1 unidad. "fuente" ya trae todo leído: no se consulta la base por cada artículo.
  function cotizarUno(p, v, fuente, estados, sinStock) {
    try {
      const r = precios.cotizar(p.codigo, [{ v, c: 1 }], { conOfertas: false, sinStock, fuente, estados, p });
      if (!r.interno) return null;
      return { total: r.publico.total, costos: r.interno.plan.flatMap(x => [x.mercancia, x.envio, x.aduana]), dias: [Math.max(...r.interno.plan.map(x => x.dias[0])), Math.max(...r.interno.plan.map(x => x.dias[1]))] };
    } catch { return null; } // así no se vende en ese país
  }

  // Precios normales de un país. De paso se anota en el historial lo que haya cambiado.
  function calcular(p, datos, pocos) {
    const de = new Map(), estados = prov.estados(), ultimos = pocos ? null : ofertas.ultimos(p.codigo), productos = new Map();
    for (const { x, variantes } of datos.values()) for (const v of variantes) de.set(v.id, { ficha: { id: v.id, nombre: v.nombre, nombre_en: v.nombre_en, peso: v.peso, producto_id: x.id, cat: x.tipo, producto: x.nombre, producto_en: x.nombre_en, eje: x.eje, eje_en: x.eje_en, foto: x.foto, etiquetas: x.etiquetas, ganancia: x.ganancia, pausado: x.pausado }, ofertas: v.ofertas });
    const fuente = { variante: id => de.get(id).ficha, ofertas: id => de.get(id).ofertas };
    b.trato(() => {
      for (const { x, variantes } of datos.values()) {
        if (x.pausado || precios.prohibido(p, x.etiquetas)) continue;
        const vs = variantes.flatMap(({ ofertas: _, ...v }) => {
          const hay = cotizarUno(p, v.id, fuente, estados);
          if (hay) { ofertas.anotar(v.id, p.codigo, hay.total, ultimos ? ultimos.get(v.id) : undefined); return [{ ...v, ...hay }]; }
          const sin = cotizarUno(p, v.id, fuente, estados, true); // sin existencias: se muestra como agotado
          return sin ? [{ ...v, ...sin, agotado: true }] : [];
        });
        if (vs.length) productos.set(x.id, { x, vs });
      }
    });
    return productos;
  }
  function normal(codigo, datos) {
    const g = guardado.get(codigo), ahora = cfg.ahora();
    if (g && ahora - g.cuando <= VALE && ahora >= g.cuando) return g.productos;
    const productos = calcular(paises.leer(codigo), datos || catalogo.leerProductos());
    guardado.set(codigo, { cuando: ahora, productos }); mostrado.delete(codigo);
    return productos;
  }

  // Lo que se muestra: precios normales con las ofertas vigentes encima
  function mostrar(p, { x, vs }, activas) {
    const o = activas.get(x.id);
    const variantes = vs.map(v => {
      const r = o && !v.agotado ? precios.rebaja(p, o, v.id, v.total, v.costos) : null;
      return { id: v.id, nombre: v.nombre, nombre_en: v.nombre_en, total: r ? r.precio : v.total, ...(r ? { antes: r.antes, pct: r.pct } : {}), ...(v.agotado ? { agotado: true } : {}), dias: v.dias, costos: v.costos, fin: r?.fin, quedan: r?.quedan };
    });
    const hay = variantes.filter(v => !v.agotado), elegidas = hay.length ? hay : variantes;
    // La tarjeta muestra la rebaja más grande; si no hay, el precio más bajo
    const cara = elegidas.filter(v => v.pct).sort((a, c) => c.pct - a.pct || a.total - c.total)[0] || [...elegidas].sort((a, c) => a.total - c.total)[0];
    return { x, variantes, desde: cara.total, antes: cara.antes, pct: cara.pct, fin: cara.pct ? cara.fin : undefined, quedan: cara.pct ? cara.quedan : undefined, agotado: !hay.length, dias: cara.dias };
  }

  const activos = () => paises.todos().filter(x => x.activo);
  return {
    invalidar() { guardado.clear(); mostrado.clear(); },
    // Recalcula todos los países activos: al arrancar o si cambia algo que afecta a todo
    refrescar() { this.invalidar(); const datos = catalogo.leerProductos(); for (const p of activos()) normal(p.codigo, datos); },
    // Recalcula solo unos productos
    actualizar(ids) {
      if (!ids.length) return; if (ids.length > 300) return this.refrescar();
      const datos = catalogo.leerProductos(ids);
      for (const p of activos()) {
        const g = guardado.get(p.codigo); if (!g) continue;
        const nuevos = calcular(p, datos, true); let falta = false;
        for (const id of ids) if (nuevos.has(id)) { falta ||= !g.productos.has(id); g.productos.set(id, nuevos.get(id)); } else g.productos.delete(id);
        if (falta) g.productos = new Map([...g.productos].sort((a, c) => a[1].x.orden - c[1].x.orden)); // el que vuelve a la venta recupera su lugar
        mostrado.delete(p.codigo);
      }
    },
    lista(codigo) {
      const productos = normal(codigo), m = mostrado.get(codigo), ahora = cfg.ahora();
      if (m && m.version === ofertas.version() && ahora >= m.cuando && ahora < m.hasta) return m.lista;
      const p = paises.leer(codigo), activas = ofertas.activas(), lista = [...productos.values()].map(e => mostrar(p, e, activas));
      const hasta = Math.min(ahora + FRESCO, ...lista.map(e => e.fin).filter(Boolean));
      mostrado.set(codigo, { lista, version: ofertas.version(), cuando: ahora, hasta });
      return lista;
    },
    uno(codigo, id) { const e = normal(codigo).get(id); return e && mostrar(paises.leer(codigo), e, ofertas.activas()); },
  };
}
