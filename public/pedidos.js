// Mis pedidos: pestañas, detalle con seguimiento por paquete, reseñas, avisos y página de prueba del transportista.
import { h, api, nota, icono, svg, imagen } from '/comun.js';
import { E, t, par, a, ir, btn, irBoton, dinero, dia, momento, guardar, leer, foto, vacio, etiqueta, estado, migas, doble, formulario, pieLegal } from '/base.js';
import { formas, sello, encabezado } from '/formas.js';
import { PASOS, LUGARES, PROBLEMAS } from '/textos.js';
import { desglose, barraTotal } from '/compra.js';
import { crearClave, formDevolucion } from '/cuenta.js';

const EN_CAMINO = ['enviado', 'en_pais', 'aduana', 'reparto'];
const MUERTOS = ['cancelado', 'reemplazado', 'reembolsado'];
const PESTANAS = [['pagar', 'tabPagar'], ['preparando', 'tabPreparando'], ['camino', 'tabCamino'], ['entregado', 'tabEntregado'], ['devoluciones', 'tabDevol']];
const pestanaDe = p => p.devolucion || ['cancelado', 'devuelto', 'reembolsado'].includes(p.estado) ? 'devoluciones' : ['por_pagar', 'vencido'].includes(p.estado) ? 'pagar' : p.estado === 'entregado' ? 'entregado' : EN_CAMINO.includes(p.estado) ? 'camino' : 'preparando';
const vivos = p => p.paquetes.filter(q => !MUERTOS.includes(q.estado));
const estimada = q => q.atraso ? [q.atraso.nueva, q.atraso.nueva] : q.llega;
const rango = ([x, y]) => dia(x) === dia(y) ? dia(x) : `${dia(x)} – ${dia(y)}`;
const lugar = texto => { const [tipo, ciudad = ''] = String(texto || '').split('|'); return LUGARES[tipo] ? par(LUGARES[tipo]).replace('{c}', ciudad).replace(/[,\s]+$/, '') : ''; };

/* ───── Lista ───── */
export async function pedidos() {
  const lista = await api('pedidos');
  if (!lista.length) return [encabezado('pedidos', h('h1', t('pedidos')), migas([t('pedidos')])), vacio('pedidos', t('sinPedidos'), t('sinPedidosAyuda'), irBoton(t('seguir'), '/', 'principal'))];
  const pedida = new URLSearchParams(location.search).get('tab');
  // Sin pestaña elegida se abre la primera que tenga algo en marcha
  const actual = PESTANAS.some(x => x[0] === pedida) ? pedida : ['camino', 'preparando', 'pagar', 'entregado', 'devoluciones'].find(k => lista.some(p => pestanaDe(p) === k)) || 'camino';
  const suyos = lista.filter(p => pestanaDe(p) === actual);
  const pestanas = h('div.pestanas.cinco', { role: 'tablist' }, PESTANAS.map(([k, v]) => { const n = lista.filter(p => pestanaDe(p) === k).length; return h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === actual), onclick: () => { history.replaceState(history.state, '', '/pedidos?tab=' + k); E.pintar(); } }, h('span', t(v)), n > 0 && h('b', String(n))); }));
  return [encabezado('pedidos', h('h1', t('pedidos')), migas([t('pedidos')])), pestanas, suyos.length ? suyos.map(tarjetaPedido) : vacio('pedidos', t('sinEnPestana'), ''), pieLegal()];
}
// De un vistazo: cuánto camino lleva. La flecha va donde va el paquete.
function avance(p) {
  const n = { pagar: 0, preparando: 1, camino: 2, entregado: 3 }[pestanaDe(p)]; if (n === undefined) return null;
  return h('div.avance', { 'aria-hidden': 'true' }, [1, 2, 3].map(k => h('i', { 'data-si': k <= n || null }, k === n && n < 3 && sello(16))));
}
function tarjetaPedido(p) {
  const q = vivos(p).filter(x => x.estado !== 'entregado'), atrasado = q.some(x => x.atraso);
  const cuando = ['por_pagar', 'vencido', 'cancelado', 'devuelto'].includes(p.estado) ? null : q.length ? [Math.min(...q.map(x => estimada(x)[0])), Math.max(...q.map(x => estimada(x)[1]))] : null;
  return a('a.tarjeta.pedido', '/pedidos/' + p.numero,
    h('div.fila', h('strong', `${t('pedido')} #${p.numero}`), h('span.sellos', atrasado && h('span.etiqueta.mal', t('atrasado')), etiqueta(p.devolucion?.estado === 'pedida' ? 'pedida' : p.estado))),
    h('div.miniaturas', p.lineas.filter(l => l.foto).slice(0, 5).map(l => foto(l.foto, l.nombre))),
    avance(p),
    cuando ? h('div.fecha-corta', sello(18), h('span', `${t(atrasado ? 'nuevaFecha' : 'fechaEstimada')}: `, h('strong', rango(cuando)))) : p.estado === 'entregado' && p.entregado ? h('div.fecha-corta', icono('bien', 20), h('span', `${t('entregadoEl')} ${dia(p.entregado)}`)) : null,
    h('div.fila', h('span.gris', dia(p.creado)), h('strong', dinero(p.desglose.total, p.moneda))));
}

/* ───── Detalle ───── */
// Pasos cumplidos: los anotados y, en pedidos antiguos sin anotaciones, los que dice su estado (sin fecha: no se inventa)
const PASO_DE = { confirmado: 'preparando', enviado: 'enviado', en_pais: 'en_pais', aduana: 'aduana', reparto: 'reparto', entregado: 'entregado' };

function linea(q) {
  const orden = ['confirmado', 'preparando', 'enviado', ...(q.internacional ? ['en_pais', 'aduana'] : []), 'reparto', 'entregado'];
  const hecho = new Map(q.rastro.map(x => [x.paso, x]));
  const ultimo = Math.max(orden.indexOf(PASO_DE[q.estado]), ...orden.map((k, j) => hecho.has(k) ? j : -1));
  return h('ol.tiempo', orden.map((k, j) => {
    const x = hecho.get(k), como = j < ultimo || (j === ultimo && k === 'entregado') ? 'hecha' : j === ultimo ? 'ahora' : 'falta';
    const donde = x && lugar(x.lugar);
    return h('li', { 'data-estado': como, 'aria-current': como === 'ahora' ? 'step' : null },
      h('span.punto', como === 'hecha' ? icono('bien', 20) : como === 'ahora' ? icono('flecha', 20) : null),
      h('div', h('strong', par(PASOS[k])), x && h('span', momento(x.cuando) + (donde ? ` · ${donde}` : ''))));
  }));
}

// Dibujo del recorrido por ciudades. Marca hasta dónde dicen los avisos que llegó; no es un mapa en vivo.
function mapa(q) {
  const c = q.ruta; if (c.length < 2) return null;
  const hechos = new Set([...q.rastro.map(x => x.paso), PASO_DE[q.estado]]), pais = q.internacional ? c.length - 2 : 0;
  const hasta = hechos.has('entregado') ? c.length - 1 : hechos.has('reparto') || hechos.has('aduana') || hechos.has('en_pais') ? pais : hechos.has('enviado') ? 0 : -1;
  const ancho = 340, paso = (ancho - 64) / (c.length - 1), punto = k => [32 + k * paso, k % 2 ? 72 : 36];
  const tramo = (k, clase) => { const [x1, y1] = punto(k), [x2, y2] = punto(k + 1), m = (x1 + x2) / 2; return svg('path', { d: `M${x1} ${y1} C${m} ${y1} ${m} ${y2} ${x2} ${y2}`, class: clase }); };
  return h('div.grupo', h('h3', t('ruta')),
    svg('svg', { viewBox: `0 0 ${ancho} 132`, class: 'mapa', role: 'img', 'aria-label': `${t('ruta')}: ${c.join(', ')}` },
      c.slice(1).map((x, k) => tramo(k, k < hasta ? 'via hecha' : 'via')),
      c.map((nombre, k) => {
        const [x, y] = punto(k), palabras = nombre.length > 9 && nombre.includes(' ') ? nombre.split(' ') : [nombre], lado = k === 0 ? Math.max(x, 2 + nombre.length * 2.4) : k === c.length - 1 ? Math.min(x, ancho - 2 - Math.max(...palabras.map(p => p.length)) * 3) : x;
        return [svg('circle', { cx: x, cy: y, r: k === c.length - 1 || k === 0 ? 8 : 6, class: k <= hasta ? 'ciudad hecha' : 'ciudad' }),
          svg('text', { x: lado, y: 100, 'text-anchor': 'middle', class: k <= hasta ? 'hecha' : '' }, palabras.map((p, j) => svg('tspan', { x: lado, dy: j ? 13 : 0 }, p.length > 13 ? p.slice(0, 12) + '.' : p))),
          svg('path', { d: `M${x} ${y + 10}V88`, class: 'guia' })];
      })),
    h('p.gris.chico', q.internacional ? t('rutaNota') : `${t('rutaNota')} ${t('local')}`));
}

function seguimiento(q) {
  if (!q.guia) return h('p.gris', t('sinGuia'));
  const copiar = () => navigator.clipboard.writeText(q.guia).then(() => nota(t('copiado')), () => nota(t('noCopio'), true));
  const boton = q.url ? h('a.btn', { href: q.url, target: '_blank', rel: 'noopener noreferrer' }, t('verPagina'), icono('fuera', 20)) : h('a.btn', { href: '/rastreo/' + q.guia, onclick: e => { e.preventDefault(); ir('/rastreo/' + q.guia); } }, t('verPagina'), icono('fuera', 20));
  return h('div.grupo', h('h3', t('seguimiento')), h('div.guia', h('code', q.guia), h('button.btn', { type: 'button', onclick: copiar }, icono('copiar', 20), t('copiar'))), h('p.gris', `${t('transportista')}: ${q.transportista || ''}`), boton);
}

function paquete(p, q, k, total, reportar) {
  const accion = (ruta, ok) => async () => { await api(`${ruta}`, { paquete: q.id }); if (ok) nota(ok); await E.pintar(); E.avisosYa?.(); };
  const movible = q.simulado && !['por_pagar', 'vencido', 'cancelado', 'revision'].includes(p.estado) && ['confirmado', ...EN_CAMINO].includes(q.estado);
  return h('section.tarjeta',
    h('div.fila', h('h2', t('paqueteDe', { n: k + 1, t: total })), etiqueta(q.estado)),
    q.articulos.map(x => h('div.articulo', x.foto && h('span.foto.miniatura', imagen(x.foto)), h('span', `${x.c} × ${x.nombre}${x.variante ? ` · ${x.variante}` : ''}`))),
    q.atraso && h('div.atraso', { role: 'alert' }, icono('reloj'),
      h('div.columna', h('strong', q.atraso.motivo), h('p', `${t('nuevaFecha')}: `, h('strong', dia(q.atraso.nueva))), h('div', h('h3', t('queHacer')), h('p', t('queHacerT'))), h('button.btn', { type: 'button', onclick: reportar }, t('problema')))),
    !MUERTOS.includes(q.estado) && [linea(q), mapa(q), seguimiento(q)],
    h('div.botones', q.puedeRecibir && btn([icono('bien', 20), t('loRecibi')], accion(`pedidos/${p.numero}/recibido`, t('recibidoOk')), 'principal'),
      p.puedeReportar && h('button.btn', { type: 'button', onclick: reportar }, icono('alerta', 20), t('problema')),
      a('a.btn', '/ayuda?pedido=' + p.numero, icono('ayuda', 20), t('ayuda'))),
    movible && h('div.demo-envio', h('strong', t('demoEnvio')), h('p.gris', t('demoEnvioT')),
      h('div.botones', btn(t('demoAvanzar'), accion(`demo/pedidos/${p.numero}/avanzar`)), !q.atraso && btn(t('demoAtraso'), accion(`demo/pedidos/${p.numero}/atraso`), 'plano'))));
}

// Lo que cambia de estado: si no cambió, no se vuelve a dibujar (para no borrar lo que se está escribiendo)
const huella = p => JSON.stringify([p.estado, p.paquetes.map(q => [q.estado, q.rastro.length, q.atraso?.nueva, q.guia]), p.reclamos.map(r => !!r.respuesta), p.devolucion?.estado]);
let vigia;
export async function detalle(n) {
  const p = await api('pedidos/' + n), antes = huella(p);
  clearInterval(vigia);
  if (!['entregado', 'cancelado', 'vencido', 'devuelto'].includes(p.estado) || p.devolucion) vigia = setInterval(async () => {
    if (location.pathname !== '/pedidos/' + n) return clearInterval(vigia);
    const escribiendo = document.activeElement?.matches('textarea,select,input') || [...document.querySelectorAll('main textarea')].some(x => x.value);
    if (document.hidden || escribiendo) return;
    try { if (huella(await api('pedidos/' + n)) !== antes) { E.pintar(); E.avisosYa?.(); } } catch { /* sin señal: se intenta luego */ }
  }, 6000);

  const porPagar = p.estado === 'por_pagar', activos = vivos(p), abiertos = activos.filter(q => q.estado !== 'entregado'), atrasado = abiertos.some(q => q.atraso);
  const grande = p.estado === 'entregado' && p.entregado ? [t('entregadoEl'), dia(p.entregado)]
    : abiertos.length && !porPagar && !['cancelado', 'vencido', 'devuelto'].includes(p.estado) ? [t(atrasado ? 'nuevaFecha' : 'fechaEstimada'), rango([Math.min(...abiertos.map(q => estimada(q)[0])), Math.max(...abiertos.map(q => estimada(q)[1]))])] : null;

  // Reporte de problema
  const tipo = h('select', Object.entries(PROBLEMAS).map(([k, v]) => h('option', { value: k, selected: k === (atrasado ? 'no_llega' : 'danado') }, par(v)))), texto = h('textarea', { maxlength: '500' });
  const caja = p.puedeReportar && h('details.tarjeta', { id: 'problema' }, h('summary', h('span', t('problema')), icono('abajo')), h('div.columna', h('label.campo', t('tipoProblema'), tipo), h('label.campo', t('cuentanos'), texto),
    btn(t('enviarReporte'), async () => { await api(`pedidos/${n}/problema`, { tipo: tipo.value, detalle: texto.value }); texto.value = ''; texto.blur(); nota(t('reporteOk')); E.pintar(); }, 'principal')));
  const reportar = () => { caja.open = true; caja.scrollIntoView({ block: 'center', behavior: 'smooth' }); tipo.focus({ preventScroll: true }); };

  const u = new URLSearchParams(location.search), codigo = p.codigo && h('div.tarjeta.suave.codigo', h('span', t('codigoT')), h('code', p.codigo), h('p.gris', t('codigoA', { n: `#${p.numero}` })));
  return [migas([t('pedidos'), '/pedidos'], [`#${p.numero}`]),
    u.has('listo') && h('div.exito', { role: 'status' }, sello(32), h('strong', t('graciasT'))),
    u.get('pago') === 'no' && porPagar && h('div.alerta', { role: 'alert' }, icono('alerta'), h('span', t('noSeCobro'))),
    h('div.estado-grande', h('p.gris', `${t('pedido')} #${p.numero} · ${dia(p.creado)}`), h('h1', estado(p.estado)),
      grande && h('div.fecha-grande' + (atrasado ? '.tarde' : ''), { 'data-tema': 'mercado' }, formas('mercado'), h('span', grande[0]), h('strong', grande[1]))),
    h('div.dos',
      h('div.columna', p.paquetes.map((q, k) => paquete(p, q, k, p.paquetes.length, reportar))),
      h('div.columna.lado',
        porPagar && barraTotal(p.desglose.total, p.moneda, btn(t('pagarAhora'), () => { sessionStorage.setItem('ge-pago', JSON.stringify({ sesion: p.sesion, numero: p.numero, total: p.desglose.total, moneda: p.moneda })); ir('/pasarela/' + p.sesion); }, 'principal.ancho')),
        h('details.tarjeta', { open: matchMedia('(min-width:900px)').matches }, h('summary', h('span', `${t(porPagar ? 'total' : 'totalCorto')}: ${dinero(p.desglose.total, p.moneda)}`), icono('abajo')), desglose({ ...p.desglose, moneda: p.moneda }, porPagar ? 'total' : 'totalCorto')),
        p.reembolsado > 0 && h('p.mal-texto', `${t('devuelto')}: ${dinero(p.reembolsado, p.moneda)}`),
        p.devolucion && h('div.tarjeta.suave', h('strong', `${t('devolucion')}: ${estado(p.devolucion.estado)}`)),
        p.reclamos.length > 0 && h('div.tarjeta', h('h3', t('tusReportes')), p.reclamos.map(r => h('div.reporte', h('strong', par(PROBLEMAS[r.tipo] || PROBLEMAS.otro)), h('span.gris', momento(r.creado)), r.detalle && h('p', r.detalle), r.respuesta ? h('div.respuesta', h('strong', t('respuesta')), h('p', r.respuesta)) : h('p.gris', t('sinRespuesta'))))),
        p.porResenar.length > 0 && resenas(p),
        p.puedeDevolver && h('details.tarjeta', h('summary', h('span', t('pedirDev')), icono('abajo')), formDevolucion(p)),
        codigo, E.yo.invitado && crearClave(),
        caja,
        p.puedeCancelar && doble(t('cancelar'), async () => { const r = await api(`pedidos/${n}/cancelar`, {}); nota(t(r.cancelado ? 'cancelado' : 'parcial')); E.pintar(); })))];
}

// Reseñar lo que ya llegó
function resenas(p) {
  return h('details.tarjeta', { id: 'resenar' }, h('summary', h('span', t('resenar')), icono('abajo')), p.porResenar.map(id => {
    const l = p.lineas.find(x => x.p === id), enviar = h('button.btn', { type: 'submit' }, t('publicar'));
    return formulario({}, enviar, async d => { const r = await api(`pedidos/${p.numero}/resena`, { producto: id, nota: Number(d.nota), texto: d.texto }); document.activeElement?.blur(); nota(t(r.visible ? 'resenaOk' : 'resenaDemo')); await E.pintar(); },
      h('div.articulo', h('span.foto.miniatura', imagen(l.foto)), h('strong', l.nombre)),
      h('label.campo', t('tuNota'), h('select', { name: 'nota' }, [5, 4, 3, 2, 1].map(n => h('option', { value: String(n) }, '★'.repeat(n) + ` ${t('notaDe', { n })}`)))), h('label.campo', t('tuResena'), h('textarea', { name: 'texto', maxlength: '600' })), enviar);
  }));
}

/* ───── Avisos ───── */
export async function avisos() {
  E.avisos = await api('avisos');
  const visto = leer('avisos-vistos', 0);
  if (E.avisos.length) guardar('avisos-vistos', E.avisos[0].cuando);
  return [encabezado('avisos', h('h1', t('avisos')), migas([t('cuenta'), '/cuenta'], [t('avisos')])), h('p.gris', t('avisosNota')),
    E.avisos.length ? E.avisos.map(x => a('a.tarjeta.aviso' + (x.cuando > visto ? '.nuevo' : ''), '/pedidos/' + x.pedido, h('div.fila.arriba', h('strong', x.asunto), h('span.gris', momento(x.cuando))), x.cuerpo.split('\n').filter(Boolean).slice(0, 3).map(l => h('p', l)), h('span.ver-todo', t('verPedido'), icono('derecha', 20))))
      : vacio('campana', t('sinAvisos'), t('sinAvisosT'), irBoton(t('seguir'), '/', 'principal'))];
}

/* ───── Página de prueba del transportista ───── */
export async function rastreo(guia) {
  const q = (await api('pedidos')).flatMap(p => p.paquetes).find(x => x.guia === guia);
  if (!q) return [h('h1', t('rastreoTitulo')), vacio('buscar', t('noGuia'), '', irBoton(t('pedidos'), '/pedidos', 'principal'))];
  return [h('h1', t('rastreoTitulo')), h('p.gris', t('rastreoNota')),
    h('div.tarjeta', h('div.fila', h('code', q.guia), etiqueta(q.estado)), h('p.gris', q.transportista || ''),
      h('ul.datos', [...q.rastro].reverse().map(x => h('li', icono('bien', 20), h('div', h('strong', par(PASOS[x.paso] || [x.paso, x.paso])), h('span.gris', `${momento(x.cuando)}${lugar(x.lugar) ? ' · ' + lugar(x.lugar) : ''}`)))))),
    btn(t('volver'), () => history.back())];
}
