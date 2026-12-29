// LA VITRINA: el precio de cada artículo en cada país, calculado una vez y guardado en memoria.
// Se vuelve a calcular cuando algo cambia (o a los 10 minutos). Las ofertas se aplican al leer,
// para que al vencer una el precio normal vuelva en ese mismo instante.
const VALE = 10 * 60e3, DIA = 864e5;

export function crearVitrina({ cfg, b, catalogo, paises, precios, ofertas }) {
  const guardado = new Map();

  function cotizarUno(p, v, sinStock) {
    try {
      const r = precios.cotizar(p.codigo, [{ v, c: 1 }], { conOfertas: false, sinStock });
      if (!r.interno) return null;
      return { total: r.publico.total, costos: r.interno.plan.flatMap(x => [x.mercancia, x.envio, x.aduana]), dias: [Math.max(...r.interno.plan.map(x => x.dias[0])), Math.max(...r.interno.plan.map(x => x.dias[1]))] };
    } catch { return null; } // así no se vende en ese país
  }

  // Precios normales de un país. De paso se anota en el historial lo que haya cambiado.
  function calcular(p) {
    const variantes = new Map();
    for (const v of catalogo.todasLasVariantes()) (variantes.get(v.producto_id) || variantes.set(v.producto_id, []).get(v.producto_id)).push(v);
    const productos = [];
    b.trato(() => {
      for (const x of catalogo.productos()) {
        if (x.pausado || precios.prohibido(p, x.etiquetas)) continue;
        const vs = (variantes.get(x.id) || []).flatMap(v => {
          const hay = cotizarUno(p, v.id);
          if (hay) { ofertas.anotar(v.id, p.codigo, hay.total); return [{ ...v, ...hay }]; }
          const sin = cotizarUno(p, v.id, true); // sin existencias: se muestra como agotado
          return sin ? [{ ...v, ...sin, agotado: true }] : [];
        });
        if (vs.length) productos.push({ x, vs });
      }
    });
    return productos;
  }

  function normal(codigo) {
    let g = guardado.get(codigo);
    const p = paises.leer(codigo), ahora = cfg.ahora();
    if (!g || ahora - g.cuando > VALE || ahora < g.cuando) guardado.set(codigo, g = { cuando: ahora, productos: calcular(p) });
    return g.productos;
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

  return {
    invalidar() { guardado.clear(); },
    // Recalcula todos los países activos (al arrancar y después de un cambio), para que el historial quede al día
    refrescar() { guardado.clear(); for (const p of paises.todos().filter(x => x.activo)) normal(p.codigo); },
    lista(codigo) { const p = paises.leer(codigo), activas = ofertas.activas(); return normal(codigo).map(e => mostrar(p, e, activas)); },
    uno(codigo, id) { const p = paises.leer(codigo), e = normal(codigo).find(e => e.x.id === id); return e && mostrar(p, e, ofertas.activas()); },
    ahora: () => cfg.ahora(), DIA,
  };
}
