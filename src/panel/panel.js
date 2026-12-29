// MI PANEL. Cada sección pide solo lo suyo. Los números van en centavos de US$ para poder sumar países distintos.
import { Fallo, texto, entero } from '../fallo.js';
import { CATEGORIAS, nombreCat, nombreSub } from '../catalogo/categorias.js';

const DIA = 864e5, PAGINA = 20, MAX_GRUPO = 500;
const COBRADOS = "'confirmado','enviado','en_pais','aduana','reparto','entregado','perdido','reemplazado','reembolsado'"; // paquetes que el proveedor sí cobró
const POR_COBRAR = "'pendiente','retenido','cancelando'"; // aún no salen: se cuenta el costo previsto para no inflar la ganancia
const GRUPOS = { preparar: ['pagado', 'preparando', 'revision'], camino: ['enviado', 'en_pais', 'aduana', 'reparto'], entregado: ['entregado'], sin_pagar: ['por_pagar', 'vencido'], cancelado: ['cancelado'] };
export const CONTACTO = ['correo', 'whatsapp', 'horario', 'direccion'];
const pag = v => Math.max(0, Math.floor(+v) || 0);

export function crearPanel({ cfg, b, prov, paises, precios, pedidos, catalogo, registro, respaldos, cripto, ofertas, vitrina, buscador, opiniones, cuentas }) {
  const n = (q, ...a) => b.uno(q, ...a).n;
  const listaPaises = () => paises.todos().map(p => ({ codigo: p.codigo, nombre: p.nombre, activo: p.activo }));

  /* ───── Ventas ───── */
  function ganancia(desde = 0) {
    const lista = b.todos(`SELECT p.pais, COUNT(*) pedidos, SUM(ROUND(p.total/p.cambio)) cobrado, SUM(ROUND(COALESCE(r.s,0)/p.cambio)) reembolsos,
        SUM(ROUND(json_extract(p.desglose,'$.impuesto')*(1-COALESCE(r.s,0)*1.0/p.total)/p.cambio)) impuestos, SUM(ROUND(p.comision/p.cambio)) comisiones, SUM(COALESCE(q.c,0)) proveedores, SUM(COALESCE(q.a,0)) aduana
      FROM pedidos p JOIN pagos g ON g.pedido=p.numero AND g.estado='pagado'
      LEFT JOIN (SELECT pedido, SUM(monto) s FROM reembolsos GROUP BY pedido) r ON r.pedido=p.numero
      LEFT JOIN (SELECT pedido, SUM(costo) c, SUM(aduana) a FROM paquetes WHERE estado IN (${COBRADOS},${POR_COBRAR}) GROUP BY pedido) q ON q.pedido=p.numero
      WHERE p.creado>=? GROUP BY p.pais ORDER BY cobrado DESC`, desde).map(x => ({ ...x, ganancia: x.cobrado - x.reembolsos - x.impuestos - x.comisiones - x.proveedores - x.aduana }));
    const total = lista.reduce((t, x) => { for (const k in x) if (k !== 'pais') t[k] = (t[k] || 0) + x[k]; return t; }, {});
    return { porPais: lista, total };
  }
  const inicioDe = periodo => { const hoy = new Date(cfg.ahora()); hoy.setHours(0, 0, 0, 0); return { hoy: +hoy, semana: +hoy - 6 * DIA, mes: +hoy - 29 * DIA }[periodo] || 0; };
  function masVendidos(desde) {
    return b.todos(`SELECT p.id, p.nombre, p.foto, SUM(json_extract(l.value,'$.c')) unidades FROM pedidos o JOIN pagos g ON g.pedido=o.numero AND g.estado='pagado', json_each(o.lineas) l JOIN productos p ON p.id=json_extract(l.value,'$.p')
      WHERE o.creado>=? AND o.estado!='cancelado' GROUP BY p.id ORDER BY unidades DESC LIMIT 5`, desde).map(x => ({ ...x }));
  }

  /* ───── Productos ───── */
  // Los que cumplen la búsqueda y los filtros del panel, en orden
  function filtrar({ q = '', cat = '', sub = '', estado = '' }) {
    const activas = ofertas.activas(), busca = String(q).trim().slice(0, 60); let lista = catalogo.productos();
    if (busca) { const { puntos } = buscador.buscar(busca), id = busca.toLowerCase(), exacto = lista.find(p => p.id === id); lista = exacto ? [exacto] : lista.filter(p => puntos.has(p.id)).sort((a, c) => (puntos.get(c.id) || 99) - (puntos.get(a.id) || 99)); }
    if (cat) lista = lista.filter(p => p.cat === cat && (!sub || p.sub === sub));
    if (estado === 'pausado') lista = lista.filter(p => p.pausado);
    if (estado === 'venta') lista = lista.filter(p => !p.pausado);
    if (estado === 'oferta') lista = lista.filter(p => activas.has(p.id));
    if (estado === 'agotado') { const hay = new Set(b.todos('SELECT DISTINCT v.producto_id p FROM enlaces e JOIN variantes v ON v.id=e.variante_id WHERE e.existencia>0').map(x => x.p)); lista = lista.filter(p => !hay.has(p.id)); }
    return { lista, activas };
  }
  function productos(f = {}, pagina = f.pagina) {
    if (typeof f === 'string') f = { q: f };
    const { lista, activas } = filtrar(f), k = pag(pagina), activos = paises.todos().filter(x => x.activo);
    return { total: lista.length, pagina: k, porPagina: PAGINA, productos: lista.slice(k * PAGINA, (k + 1) * PAGINA).map(p => {
      const vs = catalogo.variantes(p.id);
      return { id: p.id, nombre: p.nombre, foto: p.foto, donde: `${nombreCat(p.cat, 0)} › ${nombreSub(p.cat, p.sub, 0)}`, cat: p.cat, sub: p.sub, pausado: !!p.pausado, ganancia: p.ganancia, etiquetas: p.etiquetas, oferta: activas.get(p.id)?.pct || null,
        existencia: vs.reduce((s, v) => s + catalogo.ofertas(v.id).reduce((t, o) => t + o.existencia, 0), 0),
        paises: activos.map(k => { try { const r = precios.cotizar(k.codigo, [{ v: vs[0].id, c: 1 }], { exigirGanancia: false, conOfertas: false }); return r.interno ? { pais: k.codigo, total: r.publico.total, moneda: k.moneda, ganancia: r.interno.gananciaUsd } : { pais: k.codigo, no: r.publico.quitar[0]?.porque }; } catch (e) { return { pais: k.codigo, no: e.codigo }; } }) };
    }) };
  }

  /* ───── Ofertas ───── */
  // Cómo quedaría una oferta en cada país, antes de crearla
  function previa(d) {
    const x = catalogo.producto(String(d.producto || '')); if (!x) throw new Fallo(404, 'NO_EXISTE');
    const o = ofertas.validar(d); vitrina.actualizar([x.id]); // el precio anterior sale del historial
    const lista = paises.todos().filter(k => k.activo && !precios.prohibido(k, x.etiquetas)).map(k => {
      const e = vitrina.uno(k.codigo, x.id);
      return { pais: k.codigo, moneda: k.moneda, variantes: (e?.variantes || []).flatMap(v => {
        const normal = ofertas.ultimo(v.id, k.codigo); if (normal == null) return [];
        const r = ofertas.calcular({ id: 0, ...o, quedan: o.limite, permite_perdida: 0 }, v.id, k.codigo, normal, k.redondeo);
        if (!r) return [];
        const gana = precios.cuentas(k, r.precio, v.costos).ganancia;
        return [{ id: v.id, nombre: v.nombre, antes: r.antes, precio: r.precio, pct: r.pct, gananciaUsd: Math.round(gana / k.cambio), pierde: gana <= 0 }];
      }) };
    });
    return { producto: x.id, nombre: x.nombre, paises: lista, sirve: lista.some(p => p.variantes.length), pierde: lista.some(p => p.variantes.some(v => v.pierde)) };
  }

  // Un cambio a varios productos a la vez. Lo que no se pudo queda explicado, no se calla.
  function varios(d) {
    const ids = d.todos ? filtrar(d.filtro || {}).lista.map(p => p.id) : [...new Set(Array.isArray(d.ids) ? d.ids.map(String) : [])];
    if (!ids.length) throw new Fallo(400, 'NADA_ELEGIDO'); if (ids.length > MAX_GRUPO) throw new Fallo(400, 'DEMASIADOS', { max: MAX_GRUPO });
    const hechos = [], saltados = [], nombre = id => b.uno('SELECT nombre FROM productos WHERE id=?', id)?.nombre || id;
    const cadaUno = f => b.trato(() => { for (const id of ids) if (f(id).changes) hechos.push(id); else saltados.push({ id, nombre: nombre(id), porque: 'NO_EXISTE' }); });
    if (d.accion === 'pausar' || d.accion === 'vender') cadaUno(id => b.hacer('UPDATE productos SET pausado=? WHERE id=?', d.accion === 'pausar' ? 1 : 0, id));
    else if (d.accion === 'ganancia') { const g = d.valor === null ? null : entero(d.valor, 0, 500, 'ganancia'); cadaUno(id => b.hacer('UPDATE productos SET ganancia=? WHERE id=?', g, id)); }
    else if (d.accion === 'mover') { const [c, s] = String(d.valor).split('/'); if (!CATEGORIAS[c]?.subs[s]) throw new Fallo(400, 'CAMPO', { campo: 'categoria' }); cadaUno(id => b.hacer('UPDATE clasificacion SET cat=?, sub=? WHERE producto_id=?', c, s, id)); catalogo.cambio(); }
    else if (d.accion === 'oferta') {
      const datos = { pct: d.valor, inicio: cfg.ahora(), fin: d.dias ? cfg.ahora() + entero(d.dias, 1, 60, 'dias') * DIA : null, limite: null }; ofertas.validar(datos);
      for (const id of ids) { try { const v = previa({ ...datos, producto: id }); if (!v.sirve || v.pierde) { saltados.push({ id, nombre: v.nombre, porque: v.sirve ? 'PIERDE' : 'SIN_REBAJA' }); continue; } ofertas.crear(id, ofertas.validar(datos), false); hechos.push(id); } catch (e) { if (!(e instanceof Fallo)) throw e; saltados.push({ id, nombre: nombre(id), porque: e.codigo }); } }
    } else if (d.accion === 'quitar_oferta') { const activas = ofertas.activas(); for (const id of ids) { const o = activas.get(id); if (o) { ofertas.anular(o.id); hechos.push(id); } else saltados.push({ id, nombre: nombre(id), porque: 'SIN_OFERTA' }); } }
    else throw new Fallo(400, 'CAMPO', { campo: 'accion' });
    vitrina.actualizar(hechos);
    return { hechos: hechos.length, saltados: saltados.slice(0, 50), noHechos: saltados.length, ids: hechos };
  }

  /* ───── Clientes ───── */
  const clienteVisto = x => { const d = cripto.abrir(x.datos); return { id: x.id, nombre: d.nombre, correo: d.correo, invitado: !!x.invitado, desde: x.creado, pedidos: x.pedidos, gastado: x.gastado || 0, ultimo: x.ultimo }; };
  const CLIENTES = `SELECT c.id,c.datos,c.creado,i.cliente_id invitado, COUNT(p.numero) pedidos, SUM(CASE WHEN g.estado='pagado' AND p.estado!='cancelado' THEN ROUND(p.total/p.cambio) END) gastado, MAX(p.numero) ultimo FROM clientes c LEFT JOIN invitados i ON i.cliente_id=c.id LEFT JOIN pedidos p ON p.cliente_id=c.id LEFT JOIN pagos g ON g.pedido=p.numero`;
  function clientes({ q = '', pagina } = {}) {
    const busca = String(q).trim().toLowerCase().slice(0, 80), k = pag(pagina);
    if (!busca) return { total: n('SELECT COUNT(*) n FROM clientes'), pagina: k, porPagina: PAGINA, clientes: b.todos(`${CLIENTES} GROUP BY c.id ORDER BY c.id DESC LIMIT ? OFFSET ?`, PAGINA, k * PAGINA).map(clienteVisto) };
    // Los datos están cifrados: se abren los 5,000 más recientes para buscar por nombre o correo
    const ids = b.todos('SELECT id,datos FROM clientes ORDER BY id DESC LIMIT 5000').filter(x => { const d = cripto.abrir(x.datos); return `${d.nombre} ${d.correo}`.toLowerCase().includes(busca); }).map(x => x.id);
    return { total: ids.length, pagina: k, porPagina: PAGINA, clientes: ids.slice(k * PAGINA, (k + 1) * PAGINA).map(id => clienteVisto(b.uno(`${CLIENTES} WHERE c.id=? GROUP BY c.id`, id))) };
  }

  /* ───── Pedidos ───── */
  const LINEAS = 'SELECT p.*, d.estado devolucion FROM pedidos p LEFT JOIN devoluciones d ON d.pedido=p.numero';
  function listaPedidos({ q = '', grupo = '', pais = '', cliente = '', pagina } = {}) {
    const donde = [], a = [], k = pag(pagina), numero = String(q).replace(/\D/g, '');
    if (numero) { donde.push('p.numero=?'); a.push(+numero); }
    if (grupo === 'problema') donde.push('p.numero IN (SELECT pedido FROM problemas WHERE resuelto IS NULL)');
    else if (grupo === 'devolucion') donde.push('d.pedido IS NOT NULL');
    else if (GRUPOS[grupo]) donde.push(`p.estado IN (${GRUPOS[grupo].map(x => `'${x}'`)})`);
    if (pais) { donde.push('p.pais=?'); a.push(String(pais)); }
    if (cliente) { donde.push('p.cliente_id=?'); a.push(+cliente || 0); }
    const w = donde.length ? ' WHERE ' + donde.join(' AND ') : '';
    return { total: n(`SELECT COUNT(*) n FROM pedidos p LEFT JOIN devoluciones d ON d.pedido=p.numero${w}`, ...a), pagina: k, porPagina: PAGINA, pedidos: b.todos(`${LINEAS}${w} ORDER BY p.numero DESC LIMIT ? OFFSET ?`, ...a, PAGINA, k * PAGINA).map(pedidos.linea) };
  }
  const mensajes = () => b.todos('SELECT * FROM mensajes ORDER BY atendido IS NOT NULL, creado DESC LIMIT 50').map(m => ({ id: m.id, correo: cripto.abrir(m.correo), texto: cripto.abrir(m.texto), creado: m.creado, atendido: m.atendido }));

  return {
    masProductos: true, ganancia, previa, productos, varios, clientes, pedidos: listaPedidos,
    // Lo primero que se ve: qué hay que atender hoy
    hoy() {
      const hoy = inicioDe('hoy'), t = ganancia(hoy).total, conProblema = b.todos('SELECT pedido, MIN(creado) desde FROM problemas WHERE resuelto IS NULL GROUP BY pedido ORDER BY desde LIMIT 20');
      const conStock = n('SELECT COUNT(DISTINCT v.producto_id) n FROM enlaces e JOIN variantes v ON v.id=e.variante_id WHERE e.existencia>0'), total = n('SELECT COUNT(*) n FROM productos');
      return {
        ventas: { pedidos: t.pedidos || 0, cobrado: t.cobrado || 0, ganancia: t.ganancia || 0 },
        totalProblemas: n('SELECT COUNT(DISTINCT pedido) n FROM problemas WHERE resuelto IS NULL'),
        problemas: conProblema.map(x => ({ pedido: x.pedido, desde: x.desde, detalles: b.todos('SELECT tipo,detalle FROM problemas WHERE pedido=? AND resuelto IS NULL', x.pedido).map(y => ({ ...y })), ...pedidos.linea(b.uno(LINEAS + ' WHERE p.numero=?', x.pedido)) })),
        porHacer: { preguntas: n('SELECT COUNT(*) n FROM preguntas WHERE respuesta IS NULL'), mensajes: n('SELECT COUNT(*) n FROM mensajes WHERE atendido IS NULL'), agotados: total - conStock, ofertasPorVencer: n('SELECT COUNT(*) n FROM ofertas WHERE anulada=0 AND inicio<=? AND fin>? AND fin<?', cfg.ahora(), cfg.ahora(), cfg.ahora() + DIA) },
        proveedores: prov.todos().map(c => ({ id: c.id, nombre: c.nombre, ...prov.estado(c.id) })).filter(e => e.activo && e.fallas).map(e => ({ id: e.id, nombre: e.nombre, fallas: e.fallas, error: e.error })),
        faltaContacto: !b.uno("SELECT 1 x FROM ajustes_tienda WHERE clave IN ('correo','whatsapp') AND valor!=''"),
        paises: listaPaises(), simulado: prov.todos().some(c => c.simulado),
      };
    },
    ventas(periodo = 'mes') { const desde = inicioDe(periodo); return { periodo, ...ganancia(desde), masVendidos: masVendidos(desde), paises: listaPaises() }; },
    pedido(k) { return { ...pedidos.ver(pedidos.pedido(k), true), problemas: b.todos('SELECT tipo,detalle,creado FROM problemas WHERE pedido=? AND resuelto IS NULL', k).map(x => ({ ...x })) }; },
    crearOferta(d) {
      const v = previa(d), pierde = v.pierde;
      if (!v.sirve) throw new Fallo(409, 'OFERTA_SIN_REBAJA');
      if (pierde && d.aceptoPerder !== true) throw new Fallo(409, 'OFERTA_PIERDE', v);
      const id = ofertas.crear(v.producto, ofertas.validar(d), pierde && d.aceptoPerder === true);
      return { id, producto: v.producto, pct: d.pct, pierde };
    },
    ofertas: () => ofertas.lista(),
    // Un solo buscador para todo: número de pedido, producto o cliente
    buscar(q) {
      const t = texto(q, 80, 1, 'q'), num = /^#?\d+$/.test(t);
      return { pedidos: num ? listaPedidos({ q: t }).pedidos : [], productos: num ? [] : filtrar({ q: t }).lista.slice(0, 6).map(p => ({ id: p.id, nombre: p.nombre, foto: p.foto })), clientes: num || t.length < 2 ? [] : clientes({ q: t }).clientes.slice(0, 5) };
    },
    atencion: () => ({ preguntas: opiniones.pendientes(), resenas: opiniones.todas(), mensajes: mensajes() }),
    atenderMensaje(id) { if (!b.hacer('UPDATE mensajes SET atendido=? WHERE id=?', cfg.ahora(), id).changes) throw new Fallo(404, 'NO_EXISTE'); },
    proveedores: () => prov.todos().map(c => { const e = prov.estado(c.id); return { id: c.id, nombre: c.nombre, simulado: c.simulado, activo: !!e.activo, fallas: e.fallas, error: e.error, visto: e.visto, modo: c.simular?.leerModo(), paises: paises.todos().filter(k => k.activo).map(k => ({ pais: k.codigo, dias: c.atiende(k.codigo)?.dias })), productos: n('SELECT COUNT(DISTINCT v.producto_id) n FROM enlaces e JOIN variantes v ON v.id=e.variante_id WHERE e.proveedor=?', c.id) }; }),
    contacto: () => Object.fromEntries(b.todos('SELECT clave,valor FROM ajustes_tienda').filter(x => CONTACTO.includes(x.clave)).map(x => [x.clave, x.valor])),
    ponerContacto(d) {
      const v = Object.fromEntries(CONTACTO.map(k => [k, d[k] ? texto(d[k], 160, 0, k) : '']));
      if (v.correo) v.correo = cuentas.correo(v.correo);
      if (v.whatsapp && !/^\+?[\d\s()-]{8,20}$/.test(v.whatsapp)) throw new Fallo(400, 'CAMPO', { campo: 'whatsapp' });
      b.trato(() => { for (const [k, x] of Object.entries(v)) b.hacer('INSERT INTO ajustes_tienda VALUES(?,?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor', k, x); });
    },
    ajustes() {
      return {
        contacto: this.contacto(), registro: registro.ultimos(80), registroSano: registro.revisar().bien, respaldos: respaldos.listar().reverse().slice(0, 7), respaldosNube: !!respaldos.nube,
        paises: paises.todos().map(p => ({ codigo: p.codigo, nombre: p.nombre, activo: p.activo, verificado: p.verificado, cambio: p.cambio, ganancia: p.ganancia, moneda: p.moneda, idioma: p.idioma, impuesto: p.impuesto, aduanaTexto: p.aduanaTexto, devolucion: p.devolucion, prohibidos: p.prohibidos, permiso: p.permiso, revisar: p.revisar, fuentes: p.fuentes })),
        avisos: b.todos('SELECT * FROM avisos ORDER BY cuando DESC, rowid DESC LIMIT 60').map(a => ({ pedido: a.pedido, para: cripto.abrir(a.para), asunto: a.asunto, cuerpo: a.cuerpo, cuando: a.cuando })),
      };
    },
    categorias: () => Object.entries(CATEGORIAS).map(([id, c]) => ({ id, nombre: c.nombre[0], subs: Object.entries(c.subs).map(([s, x]) => ({ id: s, nombre: x[0][0] })) })),
  };
}
