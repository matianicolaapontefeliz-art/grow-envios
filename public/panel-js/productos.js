// Productos: buscar, filtrar, cambiar uno o cambiar muchos a la vez.
import { h, api, nota, icono, usd, local, btn, hacer, selector, campoBusca, consulta, listaViva, paginas, plegable, miniatura } from '/panel-js/comun.js';

const ESTADOS = [['', 'Todos'], ['venta', 'A la venta'], ['pausado', 'Pausados'], ['agotado', 'Agotados'], ['oferta', 'En oferta']];
const PORQUE = { PIERDE: 'perdería dinero', SIN_REBAJA: 'el precio no baja', SIN_OFERTA: 'no tenía oferta', NO_EXISTE: 'ya no existe' };
let categorias;
function tarjeta(p) {
  const g = h('input', { type: 'number', min: '-90', max: '500', value: p.ganancia == null ? '' : String(p.ganancia), placeholder: 'la del país' });
  const nota = p.pausado ? 'Pausado' : !p.existencia ? 'Agotado' : p.oferta ? `En oferta −${p.oferta}%` : '';
  return plegable(h('span.fila', miniatura(p.foto), h('span.resumen-pedido', h('span', p.nombre), h('small', [nota, p.donde].filter(Boolean).join(' · ')))), {},
    h('ul.datos', p.paises.map(x => h('li' + (x.ganancia <= 0 || x.no ? '.mal-texto' : ''), x.no ? `${x.pais}: no se vende (${x.no})` : `${x.pais}: ${local(x.total, x.moneda)} (ganas ${usd(x.ganancia)})`))),
    h('p.gris', `${p.existencia} en existencia${p.etiquetas ? ' · ' + p.etiquetas : ''}`),
    h('label.campo', 'Ganancia propia de este producto (%)', g), h('div.botones', btn('Guardar', () => hacer('productos/' + p.id, { ganancia: g.value === '' ? null : Number(g.value) }), 'principal'), btn(p.pausado ? 'Poner a la venta' : 'Pausar', () => hacer('productos/' + p.id, { pausado: !p.pausado }))));
}

export async function productos(f) {
  categorias ||= await api('panel/categorias');
  const elegidos = new Map(), grupo = h('div.en-grupo', { hidden: true, role: 'region', 'aria-label': 'Cambiar varios productos' }), resultado = h('div'); let todos = false, ultimo = { total: 0, productos: [] };
  const cuantos = () => todos ? ultimo.total : elegidos.size;
  const { caja, cargar } = listaViva(async () => {
    const r = ultimo = await api('panel/productos?' + consulta(f)), casillas = [];
    const pagina = h('input', { type: 'checkbox', checked: r.productos.length > 0 && r.productos.every(p => elegidos.has(p.id)), onchange: e => { for (const [p, c] of casillas) { c.checked = e.target.checked; if (c.checked) elegidos.set(p.id, p.nombre); else elegidos.delete(p.id); } todos = false; barra(); } });
    const filas = r.productos.map(p => { const c = h('input', { type: 'checkbox', checked: todos || elegidos.has(p.id), 'aria-label': 'Elegir ' + p.nombre, onchange: () => { if (todos) { todos = false; elegidos.clear(); casillas.forEach(([x, k]) => { if (k.checked) elegidos.set(x.id, x.nombre); }); } if (c.checked) elegidos.set(p.id, p.nombre); else elegidos.delete(p.id); pagina.checked = casillas.every(([, k]) => k.checked); barra(); } }); casillas.push([p, c]); return h('div.fila-producto', h('label.marca-caja', c), tarjeta(p)); });
    setTimeout(barra);
    return [h('p.gris', { role: 'status' }, `${r.total} ${r.total === 1 ? 'producto' : 'productos'}`), r.total > 0 && h('label.casilla', pagina, 'Elegir los de esta página'), filas, paginas(r, k => { f.pagina = k; cargar(); })];
  });
  const olvidar = () => { elegidos.clear(); todos = false; cargar(); };

  async function aplicar(accion, valor, mas = {}) {
    const r = await api('panel/productos/varios', { accion, valor, ...mas, ...(todos ? { todos: true, filtro: { q: f.q, cat: f.cat, sub: f.sub, estado: f.estado } } : { ids: [...elegidos.keys()] }) });
    nota(`${r.hechos} ${r.hechos === 1 ? 'producto cambiado' : 'productos cambiados'}`);
    resultado.replaceChildren(...(r.noHechos ? [h('div.alerta', { role: 'alert' }, icono('alerta'), h('div', h('strong', `${r.noHechos} no se cambiaron`), r.saltados.slice(0, 10).map(x => h('p', `${x.nombre}: ${PORQUE[x.porque] || x.porque}`)), r.noHechos > 10 && h('p', `y ${r.noHechos - 10} más`)))] : []));
    olvidar();
  }
  const ACCIONES = {
    ganancia: ['Cambiar la ganancia', () => { const n = h('input', { type: 'number', min: '0', max: '500', placeholder: 'vacío = la del país', inputmode: 'numeric' }); return [h('label.campo', 'Ganancia (%)', n), () => aplicar('ganancia', n.value === '' ? null : Number(n.value))]; }],
    oferta: ['Poner en oferta', () => { const n = h('input', { type: 'number', min: '1', max: '90', value: '15', inputmode: 'numeric' }), d = h('input', { type: 'number', min: '1', max: '60', value: '7', inputmode: 'numeric' }); return [h('div.filtros-panel', h('label.campo', 'Descuento (%)', n), h('label.campo', 'Días que dura', d)), () => aplicar('oferta', Number(n.value), { dias: Number(d.value) || null }), 'Los que perderían dinero no se ponen en oferta.']; }],
    quitar_oferta: ['Quitar la oferta', () => [null, () => aplicar('quitar_oferta')]], pausar: ['Pausar', () => [null, () => aplicar('pausar')]], vender: ['Poner a la venta', () => [null, () => aplicar('vender')]],
    mover: ['Mover de categoría', () => { const s = h('select', categorias.flatMap(c => c.subs.map(x => h('option', { value: `${c.id}/${x.id}` }, `${c.nombre} › ${x.nombre}`)))); return [h('label.campo', 'Nueva categoría', s), () => aplicar('mover', s.value)]; }],
  };
  let accion = 'ganancia';
  function barra() {
    const n = cuantos(); grupo.hidden = !n; if (!n) return;
    const [campos, hacerlo, ayuda] = ACCIONES[accion][1](), texto = `Aplicar a ${n} ${n === 1 ? 'producto' : 'productos'}`; let seguro = false;
    grupo.replaceChildren(...[h('div.fila', h('strong', `${n} ${n === 1 ? 'elegido' : 'elegidos'}`), h('button.btn.enlace-btn', { type: 'button', onclick: olvidar }, 'Quitar selección')),
      !todos && ultimo.total > elegidos.size && elegidos.size >= ultimo.productos.length && h('button.btn', { type: 'button', onclick: () => { todos = true; caja.querySelectorAll('.marca-caja input').forEach(c => { c.checked = true; }); barra(); } }, `Elegir los ${ultimo.total} de este filtro`),
      h('label.campo', 'Qué quieres hacer', h('select', { onchange: e => { accion = e.target.value; barra(); } }, Object.entries(ACCIONES).map(([k, [t]]) => h('option', { value: k, selected: k === accion }, t)))), campos, ayuda && h('p.gris', ayuda),
      btn(texto, async b => { if (n > 20 && !seguro) { seguro = true; b.textContent = `Son ${n}. Toca otra vez para confirmar`; return; } await hacerlo(); }, 'principal')].filter(Boolean));
  }
  const cambia = k => v => { f[k] = v; if (k === 'cat') f.sub = ''; f.pagina = 0; elegidos.clear(); todos = false; resultado.replaceChildren(); if (k === 'cat') subs.replaceWith(subs = verSubs()); cargar(); };
  const verSubs = () => { const c = categorias.find(x => x.id === f.cat); return c ? selector('Subcategoría', f.sub || '', [['', 'Todas'], ...c.subs.map(s => [s.id, s.nombre])], cambia('sub')) : h('span', { hidden: true }); };
  let subs = verSubs();
  return [h('h1', 'Productos'), campoBusca('Buscar producto', f.q || '', cambia('q')),
    h('div.filtros-panel', selector('Estado', f.estado || '', ESTADOS, cambia('estado')), selector('Categoría', f.cat || '', [['', 'Todas'], ...categorias.map(c => [c.id, c.nombre])], cambia('cat')), subs),
    h('p.gris', 'El precio de cada país es el total de 1 unidad, sin ofertas.'), resultado, caja, grupo];
}
