// Ofertas: crear con vista previa (dónde baja y cuánto te queda) y quitar.
import { h, api, nota, icono, usd, local, cuando, btn, hacer, tabla, sello, nombrePais, miniatura, textoError, error, P } from '/panel-js/comun.js';

const localAhora = ms => { const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };
const NOMBRE_OFERTA = { activa: 'Activa', programada: 'Programada', vencida: 'Vencida', agotada: 'Sin unidades', quitada: 'Quitada' };
const formulario = { producto: null, nombre: '' }; // se conserva al recargar la pantalla
function nuevaOferta() {
  const busca = h('input', { type: 'search', placeholder: 'Escribe el nombre del producto', 'aria-label': 'Buscar producto', autocomplete: 'off' });
  const opciones = h('div.opciones-producto', { hidden: true }), elegido = h('p', { role: 'status' }, formulario.producto ? `Producto elegido: ${formulario.nombre}` : 'Primero busca y elige un producto.');
  let reloj, turno = 0;
  busca.addEventListener('input', () => { clearTimeout(reloj); reloj = setTimeout(async () => {
    const mio = ++turno, q = busca.value.trim(); if (q.length < 2) { opciones.hidden = true; return; }
    try {
      const r = await api('panel/productos?q=' + encodeURIComponent(q)); if (mio !== turno) return;
      opciones.replaceChildren(...r.productos.slice(0, 8).map(p => h('button', { type: 'button', onclick: () => { formulario.producto = p.id; formulario.nombre = p.nombre; elegido.textContent = `Producto elegido: ${p.nombre}`; opciones.hidden = true; busca.value = ''; salida.replaceChildren(); } }, miniatura(p.foto), h('span', p.nombre + (p.oferta ? ` (ya tiene −${p.oferta}%)` : '')))));
      opciones.hidden = !r.productos.length;
    } catch (e) { error(e); }
  }, 250); });
  const pct = h('input', { type: 'number', min: '1', max: '90', value: '15', inputmode: 'numeric' }), inicio = h('input', { type: 'datetime-local', value: localAhora(Date.now()) });
  const final = h('input', { type: 'datetime-local' }), limite = h('input', { type: 'number', min: '1', placeholder: 'sin límite', inputmode: 'numeric' });
  const salida = h('div.columna');
  const datosOferta = () => ({ producto: formulario.producto || '', pct: Number(pct.value), inicio: inicio.value ? new Date(inicio.value).getTime() : Date.now(), fin: final.value ? new Date(final.value).getTime() : null, limite: limite.value ? Number(limite.value) : null });
  for (const x of [pct, inicio, final, limite]) x.addEventListener('input', () => salida.replaceChildren()); // si cambias algo, se revisa otra vez
  const revisar = async () => {
    if (!formulario.producto) { nota('Elige un producto primero.', true); busca.focus(); return; }
    const d = datosOferta(), v = await api('panel/ofertas/previa', d);
    const acepto = h('input', { type: 'checkbox' });
    salida.replaceChildren(...[
      v.pierde && h('div.alerta', { role: 'alert' }, icono('alerta'), h('span', 'CUIDADO: con esta oferta pierdes dinero. Abajo, en rojo, dónde y cuánto.')),
      !v.sirve && h('div.alerta', icono('alerta'), h('span', 'Con ese descuento el precio no baja en ningún país. Sube el porcentaje.')),
      v.paises.length > 0 && tabla(['País y opción', 'Antes', 'Con oferta', 'Te queda'], v.paises.flatMap(p => p.variantes.map(x => [`${nombrePais(p.pais)} · ${x.nombre}`, local(x.antes, p.moneda), `${local(x.precio, p.moneda)} (−${x.pct}%)`, h('span' + (x.pierde ? '.mal-texto' : ''), x.pierde ? `Pierdes ${usd(-x.gananciaUsd)}` : usd(x.gananciaUsd))]))),
      v.pierde && h('label.casilla', acepto, 'Entiendo que pierdo dinero y la quiero igual'),
      v.sirve && h('div.botones', btn('Crear oferta', async () => {
        if (v.pierde && !acepto.checked) { nota(textoError({ codigo: 'OFERTA_PIERDE' }), true); return; }
        await api('panel/ofertas', { ...d, aceptoPerder: acepto.checked }); formulario.producto = null; nota('Oferta creada'); await P.pintar();
      }, 'principal'))].filter(Boolean)); // replaceChildren escribiría "false" en la pantalla
  };
  return h('div.tarjeta', h('h3', 'Crear oferta'), h('label.campo', 'Producto', busca), opciones, elegido,
    h('label.campo', 'Descuento (%)', pct), h('label.campo', 'Empieza', inicio), h('label.campo', 'Termina (déjalo vacío si no tiene final)', final), h('label.campo', 'Límite de unidades (opcional)', limite),
    h('div.botones', btn('Ver cómo queda', revisar)), salida);
}

export async function ofertas() {
  const lista = await api('panel/ofertas');
  return [h('h1', 'Ofertas'), h('p.gris', 'El precio anterior es el más bajo de los 30 días antes de la oferta, sacado del historial. El porcentaje se calcula solo.'), nuevaOferta(),
      h('h2', `Tus ofertas (${lista.length})`), !lista.length && h('p', 'Todavía no hay ofertas.'),
      lista.map(o => h('div.tarjeta', h('div.fila', h('strong', o.nombre), sello(NOMBRE_OFERTA[o.estado], o.estado === 'activa' ? 'bien' : '')),
        h('p.gris', `−${o.pct}% · desde ${cuando(o.inicio)}${o.fin ? ` hasta ${cuando(o.fin)}` : ' sin final'}${o.limite ? ` · ${o.usadas} de ${o.limite} unidades` : o.usadas ? ` · ${o.usadas} vendidas` : ''}${o.permite_perdida ? ' · aceptaste perder' : ''}`),
        ['activa', 'programada'].includes(o.estado) && h('div.botones', btn('Quitar oferta', () => hacer(`ofertas/${o.id}/quitar`, {}, 'Oferta quitada'))))),
    ];
}
