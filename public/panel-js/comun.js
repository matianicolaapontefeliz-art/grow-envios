// Piezas que comparten las secciones del panel.
import { h, api, nota, icono, boton } from '/comun.js';
import { ESTADOS, PROBLEMAS } from '/textos.js';
export { h, api, nota, icono };

export const usd = v => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format((v || 0) / 100);
export const local = (v, m) => new Intl.NumberFormat(m === 'EUR' ? 'es-ES' : 'es-DO', { style: 'currency', currency: m }).format(v / 100);
export const cuando = t => new Date(t).toLocaleString('es-DO', { dateStyle: 'short', timeStyle: 'short' });
export const estado = e => (ESTADOS[e] || [e])[0];
// La sección abierta y sus filtros. Lo pone panel.js
export const P = { paises: [], ir: () => {}, pintar: () => {}, hoy: null };
export const nombrePais = c => P.paises.find(p => p.codigo === c)?.nombre || c;
const ERR = { DATOS_INCORRECTOS: 'Clave o código incorrectos. Cada código sirve una sola vez.', MUCHOS_INTENTOS: 'Demasiados intentos. Espera.', PAIS_SIN_VERIFICAR: 'Ese país aún no está verificado.', ESTADO_INVALIDO: 'Eso ya no se puede hacer.', OFERTA_SIN_REBAJA: 'Con ese descuento el precio no baja respecto al de hoy. Sube el porcentaje.', OFERTA_PIERDE: 'Con esa oferta pierdes dinero. Marca la casilla si la quieres igual.', NO_EXISTE: 'Eso no existe.', NADA_ELEGIDO: 'Elige al menos un producto.', DEMASIADOS: 'Son muchos a la vez (máximo 500). Usa un filtro para que sean menos.', SIN_RED: 'No hay conexión. Intenta de nuevo.' };
export const textoError = e => ERR[e.codigo] || (e.codigo === 'CAMPO' ? `Revisa este dato: ${e.datos?.campo || ''}.` : 'No se pudo: ' + (e.codigo || e.message));
export const error = e => { if (e.codigo === 'ENTRA_PRIMERO') return P.salio(); nota(textoError(e), true); };
export const btn = (t, f, clase = '', extra = {}) => boton(t, f, clase, extra, error);
// Hace un cambio, lo dice y vuelve a pintar la sección
export const hacer = async (ruta, cuerpo, ok = 'Listo') => { await api('panel/' + ruta, cuerpo); nota(ok); await P.pintar(); };
// En celular cada fila se lee como una ficha: la celda lleva el nombre de su columna
export const tabla = (cabeza, filas) => h('div.tabla', h('table', h('thead', h('tr', cabeza.map(x => h('th', x)))), h('tbody', filas.map(f => h('tr', f.map((x, k) => h('td', { 'data-nombre': cabeza[k] }, h('span', x))))))));
export const sello = (texto, clase = '') => h('span.etiqueta' + (clase && '.' + clase), texto);
export const plegable = (titulo, extra, ...dentro) => h('details.tarjeta', extra, h('summary', titulo, icono('abajo')), h('div.columna', dentro));
export const miniatura = foto => h('span.foto.miniatura', h('img', { src: foto + '-c.webp', alt: '', loading: 'lazy' }));
export const consulta = f => new URLSearchParams(Object.entries(f).filter(([, v]) => v !== '' && v != null)).toString();
export const selector = (nombre, valor, opciones, cambia) => h('label.campo', nombre, h('select', { onchange: e => cambia(e.target.value) }, opciones.map(([v, t]) => h('option', { value: v, selected: v === valor }, t))));
export const campoBusca = (texto, valor, cambia) => { let reloj; return h('input', { type: 'search', placeholder: texto, 'aria-label': texto, value: valor, autocomplete: 'off', oninput: e => { clearTimeout(reloj); const v = e.target.value; reloj = setTimeout(() => cambia(v), 250); } }); };
export function paginas(r, cambia) {
  const n = Math.max(1, Math.ceil(r.total / r.porPagina)); if (n < 2) return null;
  const b = (texto, k, no) => h('button.btn', { type: 'button', disabled: no, onclick: () => { cambia(k); window.scrollTo(0, 0); } }, texto);
  return h('div.paginas', b('Anterior', r.pagina - 1, r.pagina === 0), h('span', `Página ${r.pagina + 1} de ${n}`), b('Siguiente', r.pagina + 1, r.pagina + 1 >= n));
}
// Lista que se vuelve a pedir al cambiar un filtro. Si llega tarde una respuesta vieja, se ignora.
export function listaViva(pedir) {
  const caja = h('div.columna', h('div.esq.alto-3'), h('div.esq.alto-3')); let turno = 0;
  const cargar = async () => { const mio = ++turno; try { const x = await pedir(); if (mio === turno) caja.replaceChildren(...x.flat(2).filter(Boolean)); } catch (e) { if (mio === turno) caja.replaceChildren(h('p.mal-texto', textoError(e))); if (e.codigo === 'ENTRA_PRIMERO') error(e); } };
  cargar(); return { caja, cargar };
}

/* ───── Un pedido: se abre y ahí se pide su detalle ───── */
export function filaPedido(p, { abierto = false, avisos = [] } = {}) {
  const dentro = h('div.columna', h('div.esq.alto-2')); let pedido = false;
  const abrir = async () => { if (pedido) return; pedido = true; try { dentro.replaceChildren(...detalle(await api('panel/pedidos/' + p.numero))); } catch (e) { pedido = false; error(e); } };
  const x = h('details.tarjeta', { ontoggle: e => { if (e.target.open) abrir(); }, 'data-pedido': String(p.numero) }, h('summary', h('span.resumen-pedido', h('span', `#${p.numero} · ${local(p.total, p.moneda)}`), h('small', `${p.cliente || 'cuenta borrada'} · ${nombrePais(p.pais)} · ${estado(p.devolucion === 'pedida' ? 'pedida' : p.estado)}`), avisos.map(a => h('small.mal-texto', a))), icono('abajo')), dentro);
  if (abierto) { x.open = true; abrir(); }
  return x;
}
function detalle(p) {
  const a = (texto, accion, paquete, clase = '') => btn(texto, () => hacer('pedidos/' + p.numero, { accion, paquete }), clase);
  return [p.problemas.map(x => h('div.alerta', icono('alerta'), h('span', x.detalle))),
    h('p.gris', `${cuando(p.creado)} · ${p.direccion ? `${p.direccion.nombre}, ${p.direccion.ciudad}` : 'cuenta borrada'}${p.riesgo ? ` · riesgo ${p.riesgo} (${p.motivos})` : ''}`),
    p.paquetes.map(q => h('div', h('strong', `Paquete ${q.grupo}: ${estado(q.estado)}`), h('div', q.articulos.map(x => `${x.c}× ${x.nombre}`).join(', ')), h('div.gris', `${q.proveedor}${q.guia ? ' · ' + q.guia : ''} · te cuesta ${usd(q.costo + q.aduana)}`))),
    p.devolucion && h('p', `Devolución ${estado(p.devolucion.estado)}: ${p.devolucion.motivo} ${p.devolucion.detalle || ''}`),
    p.reclamos.map(r => reclamo(p, r)),
    h('div.botones',
      p.estado === 'revision' && [a('Aprobar y enviar', 'aprobar_fraude', undefined, 'principal'), a('Rechazar y reembolsar', 'cancelar')],
      p.paquetes.map(q => [q.estado === 'retenido' && [a('Reintentar', 'reintentar', q.id), a('Reembolsar paquete', 'reembolsar', q.id)], q.estado === 'perdido' && [a('Reenviar', 'reenviar', q.id), a('Reembolsar paquete', 'reembolsar', q.id)]]),
      p.devolucion?.estado === 'pedida' && [a('Aprobar devolución', 'devolucion_aprobar', undefined, 'principal'), a('Rechazar devolución', 'devolucion_rechazar')],
      p.devolucion?.estado === 'aprobada' && a('Recibí el producto: reembolsar', 'devolucion_recibida', undefined, 'principal'),
      ['pagado', 'preparando', 'por_pagar'].includes(p.estado) && a('Cancelar', 'cancelar', undefined, 'plano'))].flat(2).filter(Boolean);
}
// Reporte de un cliente, con su respuesta
function reclamo(p, r) {
  const texto = h('textarea', { maxlength: '500', 'aria-label': 'Respuesta' });
  return h('div.reporte', h('strong', `Reporte: ${(PROBLEMAS[r.tipo] || PROBLEMAS.otro)[0]}`), h('span.gris', cuando(r.creado)), r.detalle && h('p', r.detalle),
    r.respuesta !== null ? h('div.respuesta', h('p', 'Respondiste: ' + r.respuesta)) : [texto, h('div.botones', btn('Responder', () => hacer(`pedidos/${p.numero}/responder`, { reclamo: r.id, respuesta: texto.value }, 'Respuesta enviada'), 'principal'))]);
}
