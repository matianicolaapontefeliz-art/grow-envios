import { Fallo } from '../fallo.js';

export function rutasCatalogo({ cfg, paises, precios, vitrina, catalogo, estante, opiniones, panel }) {
  const ID = '([a-z0-9-]{1,40})', num = '(\\d{1,9})';
  const paisDe = codigo => { const activos = paises.todos().filter(p => p.activo); return { activos, p: activos.find(x => x.codigo === codigo) || activos[0] }; };
  const conPais = f => ({ pedido, ...x }) => { const { p } = paisDe(pedido.pais); if (!p) throw new Fallo(409, 'PAIS_APAGADO'); return f({ p, pedido, ...x }); };

  // Lo justo para la portada: categorías y tres listas cortas. El resto se pide por páginas.
  function tienda({ pedido }) {
    const { activos, p } = paisDe(pedido.pais); if (!p) return { paises: [], categorias: [], portada: { ofertas: [], baratos: [], nuevos: [] } };
    const i = p.idioma === 'en' ? 1 : 0;
    return {
      ahora: cfg.ahora(), paises: activos.map(x => ({ codigo: x.codigo, nombre: x.idioma === 'en' ? x.nombre_en : x.nombre, moneda: x.moneda, idioma: x.idioma })),
      pais: { codigo: p.codigo, nombre: i ? p.nombre_en : p.nombre, idioma: p.idioma, moneda: p.moneda, prefijo: p.prefijo, campos: p.campos, devolucion: p.devolucion, impuesto: p.impuesto.nombre, diezDolares: Math.round(1000 * p.cambio) },
      contacto: panel.contacto(), ...estante.portada(p),
    };
  }

  const producto = conPais(({ p, k }) => {
    const e = vitrina.uno(p.codigo, k); if (!e) throw new Fallo(404, 'NO_EXISTE');
    const i = p.idioma === 'en' ? 1 : 0, x = catalogo.producto(k), hoy = cfg.ahora();
    return {
      ...estante.ficha(e, i), eje: i ? x.eje_en : x.eje, texto: i ? x.texto_en : x.texto, medidas: i ? x.medidas_en : x.medidas, fotos: ['', '-2', '-3'].map(n => ({ ruta: x.foto + n, vista: catalogo.vista(x.foto + n) })),
      variantes: e.variantes.map(v => ({ id: v.id, nombre: i ? v.nombre_en : v.nombre, total: v.total, antes: v.antes, pct: v.pct, ...(v.agotado ? { agotado: true } : {}), llega: v.dias.map(d => hoy + d * 864e5), envio: Math.round(v.costos[1] * p.cambio) })),
      ...opiniones.de(k), parecidos: estante.parecidos(p, k),
    };
  });

  return [
    { ruta: 'GET /api/tienda', publica: true, f: tienda },
    { ruta: 'GET /api/catalogo', publica: true, f: conPais(({ p, pedido }) => estante.consultar(p, pedido)) },
    { ruta: 'GET /api/sugerir', publica: true, f: conPais(({ p, pedido }) => estante.sugerir(p, String(pedido.q || '').slice(0, 60))) },
    { ruta: 'GET /api/fichas', publica: true, f: conPais(({ p, pedido }) => estante.varios(p, String(pedido.ids || '').split(',').filter(x => /^[a-z0-9-]{1,40}$/.test(x)).slice(0, 60), pedido.variantes === '1')) },
    { ruta: `GET /api/producto/${ID}`, publica: true, f: producto },
    { ruta: `POST /api/producto/${ID}/pregunta`, quien: 'c', f: ({ cli, k, d, limite }) => { limite('pregunta:' + cli, 10, 3600); return opiniones.preguntar(k, cli, d); } },
  ];
}
