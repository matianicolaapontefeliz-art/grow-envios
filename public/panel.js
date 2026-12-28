import { h, api, nota } from '/comun.js';
import { ESTADOS } from '/textos.js';

const app = document.getElementById('app');
let datos, vista = 'resumen';
const VISTAS = { resumen: 'Resumen', pedidos: 'Pedidos', paises: 'Países', proveedores: 'Proveedores', productos: 'Productos', correos: 'Avisos', registro: 'Registro' };
const usd = v => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format((v || 0) / 100);
const local = (v, m) => new Intl.NumberFormat('es-DO', { style: 'currency', currency: m }).format(v / 100);
const cuando = t => new Date(t).toLocaleString('es-DO', { dateStyle: 'short', timeStyle: 'short' });
const estado = e => (ESTADOS[e] || [e])[0];
const nombrePais = c => datos.paises.find(p => p.codigo === c)?.nombre || c;
const ERR = { DATOS_INCORRECTOS: 'Clave o código incorrectos. Cada código sirve una sola vez.', MUCHOS_INTENTOS: 'Demasiados intentos. Espera.', PAIS_SIN_VERIFICAR: 'Ese país aún no está verificado.', ESTADO_INVALIDO: 'Eso ya no se puede hacer.' };
const error = e => nota(ERR[e.codigo] || 'No se pudo: ' + (e.codigo || e.message), true);
const hacer = async (ruta, cuerpo, ok = 'Listo') => { try { await api('panel/' + ruta, cuerpo); nota(ok); } catch (e) { error(e); } await cargar(); };
const boton = (t, f, clase = 'claro') => h('button' + (clase && '.' + clase), { type: 'button', onclick: async e => { e.currentTarget.disabled = true; await f(); } }, t);
const tabla = (cabeza, filas) => h('div.tabla', h('table', h('thead', h('tr', cabeza.map(x => h('th', x)))), h('tbody', filas.map(f => h('tr', f.map(x => h('td', x)))))));

function acciones(p) {
  const a = (t, accion, paquete, clase) => boton(t, () => hacer('pedidos/' + p.numero, { accion, paquete }), clase);
  return h('div.botones',
    p.estado === 'revision' && [a('Aprobar y enviar', 'aprobar_fraude', undefined, ''), a('Rechazar y reembolsar', 'cancelar', undefined, 'rojo')],
    p.paquetes.map(q => [q.estado === 'retenido' && [a('Reintentar', 'reintentar', q.id), a('Reembolsar paquete', 'reembolsar', q.id, 'rojo')], q.estado === 'perdido' && [a('Reenviar', 'reenviar', q.id), a('Reembolsar paquete', 'reembolsar', q.id, 'rojo')]]),
    p.devolucion?.estado === 'pedida' && [a('Aprobar devolución', 'devolucion_aprobar', undefined, ''), a('Rechazar devolución', 'devolucion_rechazar', undefined, 'rojo')],
    p.devolucion?.estado === 'aprobada' && a('Recibí el producto: reembolsar', 'devolucion_recibida', undefined, ''),
    ['pagado', 'preparando', 'por_pagar'].includes(p.estado) && a('Cancelar', 'cancelar', undefined, 'rojo'));
}
function tarjeta(p) {
  const probs = datos.problemas.filter(x => x.pedido === p.numero);
  return h('details.caja', { open: probs.length > 0 },
    h('summary', `#${p.numero} · ${estado(p.estado)} · ${local(p.desglose.total, p.moneda)}${probs.length ? ' · ⚠ ' + probs.length : ''}`),
    probs.map(x => h('p.mal-texto', x.detalle)),
    h('div.gris', `${cuando(p.creado)} · ${p.direccion ? `${p.direccion.nombre}, ${p.direccion.ciudad}` : 'cuenta borrada'}${p.riesgo ? ` · riesgo ${p.riesgo} (${p.motivos})` : ''}`),
    p.paquetes.map(q => h('div', `Paquete ${q.grupo}: ${q.proveedor} · ${estado(q.estado)}${q.guia ? ' · ' + q.guia : ''} — `, q.articulos.map(a => `${a.c}× ${a.nombre}`).join(', '), h('span.gris', ` (te cuesta ${usd(q.costo + q.aduana)})`))),
    p.devolucion && h('div', `Devolución ${estado(p.devolucion.estado)}: ${p.devolucion.motivo} ${p.devolucion.detalle || ''}`),
    acciones(p));
}

const V = {
  resumen() {
    const t = datos.numeros.total, cifra = (titulo, v, mal) => h('div.caja', h('span.gris', titulo), h('strong' + (mal ? '.mal-texto' : ''), usd(v)));
    const conProblema = datos.pedidos.filter(p => datos.problemas.some(x => x.pedido === p.numero));
    return [h('h2', `Problemas primero (${datos.problemas.length})`), conProblema.length ? conProblema.map(tarjeta) : h('div.caja.suave', 'No hay problemas pendientes.'),
      h('h2', 'Ganancia real (US$)'), h('div.cifras', cifra('Cobrado', t.cobrado), cifra('Proveedores', t.proveedores, true), cifra('Aduana', t.aduana, true), cifra('Impuestos', t.impuestos, true), cifra('Comisiones', t.comisiones, true), cifra('Reembolsos', t.reembolsos, true), cifra('Te queda', t.ganancia, t.ganancia < 0)),
      tabla(['País', 'Te queda', 'Cobrado', 'Pedidos'], datos.numeros.porPais.map(x => [nombrePais(x.pais), usd(x.ganancia), usd(x.cobrado), String(x.pedidos)])),
      h('div.caja.suave', h('h3', 'Botones de la demo'), boton('Avanzar los envíos un paso', () => hacer('demo/avanzar', {}), ''), h('p.gris', 'Simula que el proveedor mueve cada paquete: enviado, aduana, entregado.'))];
  },
  pedidos() {
    const paises = [...new Set(datos.pedidos.map(p => p.pais))];
    return [h('h2', 'Pedidos por país'), !paises.length && h('p', 'Todavía no hay pedidos.'), paises.map(c => { const l = datos.pedidos.filter(p => p.pais === c); return [h('h3', `${nombrePais(c)} (${l.length})`), l.map(tarjeta)]; })];
  },
  paises() {
    return [h('h2', 'Países'), datos.paises.map(p => {
      const cambio = h('input', { type: 'number', step: 'any', min: '0.0001', value: String(p.cambio) }), gana = h('input', { type: 'number', min: '0', max: '500', value: String(p.ganancia) });
      return h('details.caja', h('summary', `${p.nombre} · ${p.activo ? 'ENCENDIDO' : p.verificado ? 'apagado' : 'sin verificar'}`),
        p.verificado && [h('div', `Moneda ${p.moneda} · idioma ${p.idioma} · ${p.impuesto.nombre} ${Math.round(p.impuesto.tasa * 100)}% · devoluciones ${p.devolucion} días`), h('div', p.aduanaTexto), h('div', 'Prohibidos: ' + p.prohibidos.join(', ')), p.permiso.length > 0 && h('div', 'Piden certificado antes de vender de verdad: ' + p.permiso.join(', ')),
          h('label', `Cambio (${p.moneda} por US$1, de ejemplo)`, cambio), h('label', 'Tu ganancia sobre el costo del producto (%)', gana),
          h('div.botones', boton('Guardar', () => hacer('paises/' + p.codigo, { cambio: Number(cambio.value), ganancia: Number(gana.value) }), ''), boton(p.activo ? 'Apagar' : 'Encender', () => hacer('paises/' + p.codigo, { activo: !p.activo }), p.activo ? 'claro' : ''))],
        h('h3', 'Revisar con un contador o abogado'), h('ul', p.revisar.map(x => h('li', x))), p.fuentes.map(([n, u]) => h('a', { href: u, target: '_blank', rel: 'noreferrer' }, '↗ ' + n)));
    })];
  },
  proveedores() {
    return [h('h2', 'Proveedores'), datos.proveedores.map(c => h('div.caja', h('div.fila', h('h3', c.nombre), h('span.sello' + (!c.activo || c.fallas ? '.mal' : ''), !c.activo ? 'pausado' : c.fallas ? `${c.fallas} fallos` : 'bien')),
      h('div.gris', `${c.productos} productos · ` + c.paises.filter(x => x.dias).map(x => `${x.pais} ${x.dias[0]}–${x.dias[1]} días`).join(' · ')), c.error && h('div.mal-texto', c.error),
      h('div.botones', boton(c.activo ? 'Pausar' : 'Activar', () => hacer('proveedores/' + c.id, { activo: !c.activo }))),
      c.simulado && [h('div.gris', 'Probar un fallo: ' + ({ bien: 'ahora responde bien', caido: 'ahora está CAÍDO', corte: 'cortará la próxima conexión' })[c.modo]), h('div.botones', boton('Responde bien', () => hacer('proveedores/' + c.id, { modo: 'bien' })), boton('Caído', () => hacer('proveedores/' + c.id, { modo: 'caido' })), boton('Cortar a mitad', () => hacer('proveedores/' + c.id, { modo: 'corte' })))]))];
  },
  productos() {
    return [h('h2', 'Productos'), h('p.gris', 'El precio de cada país es el total de 1 unidad. Entre paréntesis, tu ganancia prevista.'), datos.productos.map(p => {
      const g = h('input', { type: 'number', min: '-90', max: '500', value: p.ganancia == null ? '' : String(p.ganancia), placeholder: 'la del país' });
      return h('details.caja', h('summary', `${p.nombre}${p.pausado ? ' · pausado' : ''}${p.existencia ? '' : ' · agotado'}`), h('div.linea', h('img', { src: p.foto + '-c.webp', alt: '', loading: 'lazy' }), h('div', p.paises.map(x => h('div' + (x.ganancia <= 0 || x.no ? '.mal-texto' : ''), x.no ? `${x.pais}: no se vende (${x.no})` : `${x.pais}: ${local(x.total, x.moneda)} (${usd(x.ganancia)})`)), h('div.gris', `${p.existencia} en existencia${p.etiquetas ? ' · ' + p.etiquetas : ''}`))),
        h('label', 'Ganancia propia de este producto (%)', g), h('div.botones', boton('Guardar', () => hacer('productos/' + p.id, { ganancia: g.value === '' ? null : Number(g.value) }), ''), boton(p.pausado ? 'Poner a la venta' : 'Pausar', () => hacer('productos/' + p.id, { pausado: !p.pausado }))));
    })];
  },
  correos() { return [h('h2', 'Avisos a clientes'), h('p.gris', 'En la demo no sale ningún correo: aquí ves lo que se enviaría.'), datos.avisos.map(a => h('details.caja', h('summary', a.asunto), h('div.gris', `Para: ${a.para || '(cuenta borrada)'} · ${cuando(a.cuando)}`), a.cuerpo.split('\n').map(l => h('div', l))))]; },
  registro() {
    return [h('h2', 'Copias de seguridad'), h('div.caja', h('div', datos.respaldos.length ? datos.respaldos.join(', ') : 'Sin copias todavía'), boton('Hacer copia ahora', () => hacer('respaldo', {}), '')),
      h('h2', 'Registro de cambios'), h('p' + (datos.registroSano ? '.gris' : '.mal-texto'), datos.registroSano ? 'Sin alteraciones detectadas.' : '¡ATENCIÓN! Alguien modificó el registro.'), tabla(['Cuándo', 'Quién', 'Qué', 'Detalle'], datos.registro.map(r => [cuando(r.cuando), r.quien, r.accion, r.detalle]))];
  },
};

const barra = salir => h('header.barra', h('span.marca', h('img', { src: '/iconos/icono-64.png', alt: '' }), 'GROW Envíos · Panel'), salir && boton('Salir', async () => { await api('panel/salir', {}); entrar(); }));
function pintar() {
  app.replaceChildren(barra(true), h('div.prueba', 'Modo de prueba: proveedores y pagos simulados.'),
    h('main', h('div.fichas', Object.entries(VISTAS).map(([k, n]) => h('button.claro', { type: 'button', 'aria-pressed': String(k === vista), onclick: () => { vista = k; pintar(); } }, n))), V[vista]()));
}
function entrar() {
  app.replaceChildren(barra(false), h('main', h('img.logo', { src: '/grow-envios-logo.png', alt: 'GROW Envíos' }), h('h1', 'Mi panel'),
    h('form', { onsubmit: async e => { e.preventDefault(); try { await api('panel/entrar', Object.fromEntries(new FormData(e.target))); await cargar(); } catch (x) { error(x); } } },
      h('label', 'Clave', h('input', { name: 'clave', type: 'password', required: true, autocomplete: 'current-password' })),
      h('label', 'Código de 6 números de tu teléfono', h('input', { name: 'codigo', inputmode: 'numeric', pattern: '\\d{6}', maxlength: '6', required: true, autocomplete: 'one-time-code' })),
      h('button', { type: 'submit' }, 'Entrar'))));
}
async function cargar() { try { datos = await api('panel/datos'); pintar(); } catch (e) { if (e.codigo === 'ENTRA_PRIMERO') entrar(); else error(e); } }
cargar();
