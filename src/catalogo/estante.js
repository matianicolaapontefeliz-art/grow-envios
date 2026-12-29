// EL ESTANTE: qué productos se muestran según lo que se busca y se filtra. Todo se resuelve en el
// servidor y va por páginas, para que el celular baje solo lo que se ve.
import { CATEGORIAS, nombreCat, nombreSub } from './categorias.js';
import { FILTROS, atributosDe, tonosDe, nombreValor, ordenTallas } from './atributos.js';
import { palabras } from './texto.js';

export const PAGINA = 20;
const ORDENES = { menor: (a, c) => a.desde - c.desde, mayor: (a, c) => c.desde - a.desde, nuevos: (a, c) => c.x.creado - a.x.creado };
const lista = v => String(v || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 12);

export function crearEstante({ vitrina, catalogo, buscador, opiniones }) {
  let atributos = null, version = -1;
  const de = id => { if (version !== catalogo.version()) { atributos = new Map(); version = catalogo.version(); } let a = atributos.get(id); if (!a) { const p = catalogo.todo().get(id); atributos.set(id, a = p ? atributosDe(p.x, p.variantes) : {}); } return a; };
  const tramos = p => { const d = Math.round(1000 * p.cambio); return [[0, d], [d, d * 2.5], [d * 2.5, d * 5], [d * 5, Infinity]]; };

  const portadas = new WeakMap(); // se guarda mientras la lista de precios sea la misma

  // Lo que lleva una tarjeta
  const ficha = (e, i) => {
    const { x, variantes, desde, antes, pct, fin, quedan, agotado, dias } = e, r = opiniones.resumen(x.id), hay = variantes.filter(v => !v.agotado);
    // Lo que se puede elegir: los colores si se vende por color; si no, el nombre de cada opción (tallas, tamaños…)
    const tonos = x.eje === 'Color' ? [...new Set(hay.flatMap(v => tonosDe(v.nombre)))] : [];
    return { id: x.id, cat: x.cat, sub: x.sub, nombre: i ? x.nombre_en : x.nombre, foto: x.foto, vista: catalogo.vista(x.foto), desde, antes, pct, fin, quedan, ...(agotado ? { agotado } : {}), dias, ...(new Set(variantes.filter(v => !v.agotado).map(v => v.total)).size > 1 ? { varios: true } : {}), ...(r ? { nota: r } : {}),
      ...(catalogo.recorte(x.foto) ? { recorte: true } : {}), ...(tonos.length ? { tonos } : {}), eje: i ? x.eje_en : x.eje, opciones: hay.map(v => i ? v.nombre_en : v.nombre), ...(hay.length === 1 ? { v: hay[0].id } : {}) };
  };

  // Mezcla categorías para que no salga todo igual; primero las que ya miró
  function mezclar(es, gustos) {
    const grupos = new Map(gustos.filter(c => CATEGORIAS[c]).map(c => [c, []]));
    for (const e of es) (grupos.get(e.x.cat) || grupos.set(e.x.cat, []).get(e.x.cat)).push(e);
    const filas = [...grupos.values()], r = [];
    for (let k = 0; r.length < es.length; k++) for (const g of filas) if (g[k]) r.push(g[k]);
    return r;
  }

  function consultar(p, f) {
    const i = p.idioma === 'en' ? 1 : 0, todo = vitrina.lista(p.codigo), q = String(f.q || '').slice(0, 60).trim();
    const cat = CATEGORIAS[f.cat] ? f.cat : '', sub = cat && CATEGORIAS[cat].subs[f.sub] ? f.sub : '', ts = tramos(p);
    let base = todo, puntos = null, corregida = null, parecidos = false;
    if (q) {
      let r = buscador.buscar(q); if (!r.puntos.size && palabras(q).length > 1) { r = buscador.buscar(q, true); parecidos = r.puntos.size > 0; }
      ({ puntos, corregida } = r); base = todo.filter(e => puntos.has(e.x.id));
    }
    // Cada filtro es una pregunta de sí o no; así se puede contar cada uno sin contar el propio
    const elegidos = Object.fromEntries(['talla', 'color', 'material', 'para'].map(k => [k, lista(f[k])])), tramo = f.precio !== undefined && f.precio !== '' ? ts[+f.precio] : null;
    const pruebas = {
      cat: cat && (e => e.x.cat === cat), sub: sub && (e => e.x.sub === sub), precio: tramo && (e => e.desde >= tramo[0] && e.desde < tramo[1]),
      oferta: f.oferta && (e => e.pct >= (f.oferta === '20' ? 20 : 1)), rapido: f.rapido && (e => e.dias[1] <= 12),
      ...Object.fromEntries(Object.entries(elegidos).map(([k, vs]) => [k, vs.length && (e => { const a = de(e.x.id)[k]; return vs.some(v => a?.includes(v)); })])),
    };
    const activas = Object.entries(pruebas).filter(([, t]) => t), menos = k => base.filter(e => activas.every(([n, t]) => n === k || t(e)));
    let r = menos(null);
    const total = r.length;

    // Sin resultados: algo parecido en vez de una pantalla vacía
    let alternativas;
    if (!total) {
      const sinFiltros = base.length ? base : cat ? todo.filter(e => e.x.cat === cat) : [...new Set([...todo.filter(e => e.pct).sort((a, c) => c.pct - a.pct).slice(0, 8), ...mezclar(todo, lista(f.gustos))])]; // ofertas y, si no alcanzan, de todo un poco
      alternativas = { porque: base.length ? 'filtros' : 'nada', productos: (base.length && puntos ? [...sinFiltros].sort((a, c) => puntos.get(c.x.id) - puntos.get(a.x.id)) : sinFiltros).filter(e => !e.agotado).slice(0, 8).map(e => ficha(e, i)) };
    }
    if (ORDENES[f.orden]) r = [...r].sort(ORDENES[f.orden]);
    else if (puntos) r = [...r].sort((a, c) => puntos.get(c.x.id) - puntos.get(a.x.id));
    else if (f.orden === 'mezcla') r = mezclar(r, lista(f.gustos));
    r = [...r.filter(e => !e.agotado), ...r.filter(e => e.agotado)]; // lo agotado, al final
    const desde = Math.max(0, Math.floor(+f.desde) || 0), cuantos = Math.min(200, Math.max(1, Math.floor(+f.cuantos) || PAGINA));

    const salida = { total, desde, productos: r.slice(desde, desde + cuantos).map(e => ficha(e, i)), ...(alternativas ? { alternativas } : {}), ...(corregida ? { corregida } : {}), ...(parecidos ? { parecidos } : {}) };
    if (f.facetas) {
      const contar = (k, valor) => { const n = new Map(); for (const e of menos(k)) for (const v of [valor(e)].flat()) if (v != null) n.set(v, (n.get(v) || 0) + 1); return n; };
      const tabla = (n, nombre, orden) => [...n].map(([v, c]) => ({ v, n: c, nombre: nombre(v) })).sort(orden || ((a, c) => c.n - a.n));
      const porCat = contar('cat', e => e.x.cat), visibles = cat || (porCat.size === 1 ? [...porCat.keys()][0] : '');
      salida.facetas = {
        cat: Object.keys(CATEGORIAS).filter(c => porCat.has(c)).map(c => ({ v: c, n: porCat.get(c), nombre: nombreCat(c, i) })),
        ...(cat ? { sub: (n => Object.keys(CATEGORIAS[cat].subs).filter(s => n.has(s)).map(s => ({ v: s, n: n.get(s), nombre: nombreSub(cat, s, i) })))(contar('sub', e => e.x.sub)) } : {}),
        precio: (n => ts.map((t, k) => ({ v: String(k), n: n.get(k) || 0, tramo: [t[0], t[1] === Infinity ? null : t[1]] })))(contar('precio', e => ts.findIndex(t => e.desde >= t[0] && e.desde < t[1]))),
        oferta: menos('oferta').filter(e => e.pct).length, rapido: menos('rapido').filter(e => e.dias[1] <= 12).length,
        ...Object.fromEntries((FILTROS[visibles] || []).map(k => [k, tabla(contar(k, e => de(e.x.id)[k] || []), v => nombreValor(k, v, i), k === 'talla' ? (a, c) => ordenTallas(a.v, c.v) : null)]).filter(([k, v]) => v.length > 1 || elegidos[k].length)),
      };
    }
    return salida;
  }

  return {
    ficha, consultar,
    // Mientras se escribe: corrección, dónde está y los primeros productos
    sugerir(p, q) {
      const i = p.idioma === 'en' ? 1 : 0, { puntos, corregida } = buscador.buscar(q), es = vitrina.lista(p.codigo).filter(e => puntos.has(e.x.id)).sort((a, c) => (a.agotado || 0) - (c.agotado || 0) || puntos.get(c.x.id) - puntos.get(a.x.id));
      const lugares = new Map(); for (const e of es.slice(0, 30)) { const k = e.x.cat + '/' + e.x.sub; lugares.set(k, (lugares.get(k) || 0) + puntos.get(e.x.id)); }
      return { corregida, lugares: [...lugares].sort((a, c) => c[1] - a[1]).slice(0, 2).map(([k]) => { const [cat, sub] = k.split('/'); return { cat, sub, nombre: `${nombreCat(cat, i)} › ${nombreSub(cat, sub, i)}` }; }), productos: es.slice(0, 5).map(e => ({ id: e.x.id, nombre: i ? e.x.nombre_en : e.x.nombre, foto: e.x.foto, desde: e.desde })) };
    },
    // Varios por su número, en el orden pedido (guardados, vistos, comparar)
    // conVariantes: también las opciones con su número, para cambiarlas desde el carrito
    varios(p, ids, conVariantes) { const i = p.idioma === 'en' ? 1 : 0; return ids.map(id => vitrina.uno(p.codigo, id)).filter(Boolean).map(e => ({ ...ficha(e, i), ...(conVariantes ? { variantes: e.variantes.map(v => ({ id: v.id, nombre: i ? v.nombre_en : v.nombre, total: v.total, ...(v.antes ? { antes: v.antes } : {}), ...(v.agotado ? { agotado: true } : {}) })) } : {}) })); },
    // De la misma subcategoría y precio cercano; si faltan, de la misma categoría
    parecidos(p, id, cuantos = 8) {
      const i = p.idioma === 'en' ? 1 : 0, todo = vitrina.lista(p.codigo), yo = todo.find(e => e.x.id === id); if (!yo) return [];
      const lejos = e => Math.abs(Math.log(e.desde / yo.desde)) + (e.x.sub === yo.x.sub ? 0 : 10);
      return todo.filter(e => e.x.cat === yo.x.cat && e !== yo && !e.agotado).sort((a, c) => lejos(a) - lejos(c)).slice(0, cuantos).map(e => ficha(e, i));
    },
    // Lo justo para pintar la portada
    portada(p) {
      const clave = vitrina.lista(p.codigo); if (portadas.has(clave)) return portadas.get(clave);
      const i = p.idioma === 'en' ? 1 : 0, hay = vitrina.lista(p.codigo).filter(e => !e.agotado), diez = tramos(p)[0][1], n = 10, f = l => l.slice(0, n).map(e => ficha(e, i));
      const cuenta = new Map(); for (const e of vitrina.lista(p.codigo)) { cuenta.set(e.x.cat, (cuenta.get(e.x.cat) || 0) + 1); const k = e.x.cat + '/' + e.x.sub; cuenta.set(k, (cuenta.get(k) || 0) + 1); }
      // La foto de cada subcategoría: el primer producto suyo que hay y que tiene recorte
      const foto = new Map(); for (const e of [...hay.filter(e => catalogo.recorte(e.x.foto)), ...hay]) { const k = e.x.cat + '/' + e.x.sub; if (!foto.has(k)) foto.set(k, e.x.foto); }
      const hecha = {
        categorias: Object.entries(CATEGORIAS).filter(([c]) => cuenta.has(c)).map(([c, { nombre, subs }]) => ({ id: c, nombre: nombre[i], n: cuenta.get(c), subs: Object.entries(subs).filter(([s]) => cuenta.has(c + '/' + s)).map(([s, [nom]]) => ({ id: s, nombre: nom[i], n: cuenta.get(c + '/' + s), foto: foto.get(c + '/' + s), ...(catalogo.recorte(foto.get(c + '/' + s)) ? { recorte: true } : {}) })) })),
        portada: { ofertas: f(hay.filter(e => e.pct).sort((a, c) => (a.fin || Infinity) - (c.fin || Infinity) || c.pct - a.pct)), mayorRebaja: Math.max(0, ...hay.map(e => e.pct || 0)), baratos: f(hay.filter(e => e.desde < diez).sort(ORDENES.menor)), nuevos: f(hay.filter(e => e.x.creado).sort(ORDENES.nuevos)) },
      };
      portadas.set(clave, hecha); return hecha;
    },
  };
}
