import { h, api, nota, icono, boton } from '/comun.js';
import { ESTADOS, PROBLEMAS } from '/textos.js';

const app = document.getElementById('app');
let datos, vista = 'resumen';
const VISTAS = { resumen: 'Resumen', pedidos: 'Pedidos', ofertas: 'Ofertas', paises: 'Países', proveedores: 'Proveedores', productos: 'Productos', correos: 'Avisos', registro: 'Registro' };
const usd = v => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format((v || 0) / 100);
const local = (v, m) => new Intl.NumberFormat(m === 'EUR' ? 'es-ES' : 'es-DO', { style: 'currency', currency: m }).format(v / 100);
const cuando = t => new Date(t).toLocaleString('es-DO', { dateStyle: 'short', timeStyle: 'short' });
const estado = e => (ESTADOS[e] || [e])[0];
const nombrePais = c => datos.paises.find(p => p.codigo === c)?.nombre || c;
const ERR = { DATOS_INCORRECTOS: 'Clave o código incorrectos. Cada código sirve una sola vez.', MUCHOS_INTENTOS: 'Demasiados intentos. Espera.', PAIS_SIN_VERIFICAR: 'Ese país aún no está verificado.', ESTADO_INVALIDO: 'Eso ya no se puede hacer.', OFERTA_SIN_REBAJA: 'Con ese descuento el precio no baja respecto al de hoy. Sube el porcentaje.', OFERTA_PIERDE: 'Con esa oferta pierdes dinero. Marca la casilla si la quieres igual.', CAMPO: 'Revisa los datos: descuento de 1 a 90, final después del inicio y límite mayor que 0.', NO_EXISTE: 'Ese producto no existe.' };
const error = e => nota(ERR[e.codigo] || 'No se pudo: ' + (e.codigo || e.message), true);
const hacer = async (ruta, cuerpo, ok = 'Listo') => { try { await api('panel/' + ruta, cuerpo); nota(ok); } catch (e) { error(e); } await cargar(); };
const btn = (t, f, clase = '', extra = {}) => boton(t, f, clase, extra, error);
// En celular cada fila se lee como una ficha: la celda lleva el nombre de su columna
const tabla = (cabeza, filas) => h('div.tabla', h('table', h('thead', h('tr', cabeza.map(x => h('th', x)))), h('tbody', filas.map(f => h('tr', f.map((x, k) => h('td', { 'data-nombre': cabeza[k] }, h('span', x))))))));
const sello = (texto, clase = '') => h('span.etiqueta' + (clase && '.' + clase), texto);
const plegable = (titulo, extra, ...dentro) => h('details.tarjeta', extra, h('summary', titulo, icono('abajo')), h('div.columna', dentro));

function acciones(p) {
  const a = (t, accion, paquete, clase = '') => btn(t, () => hacer('pedidos/' + p.numero, { accion, paquete }), clase);
  return h('div.botones',
    p.estado === 'revision' && [a('Aprobar y enviar', 'aprobar_fraude', undefined, 'principal'), a('Rechazar y reembolsar', 'cancelar')],
    p.paquetes.map(q => [q.estado === 'retenido' && [a('Reintentar', 'reintentar', q.id), a('Reembolsar paquete', 'reembolsar', q.id)], q.estado === 'perdido' && [a('Reenviar', 'reenviar', q.id), a('Reembolsar paquete', 'reembolsar', q.id)]]),
    p.devolucion?.estado === 'pedida' && [a('Aprobar devolución', 'devolucion_aprobar', undefined, 'principal'), a('Rechazar devolución', 'devolucion_rechazar')],
    p.devolucion?.estado === 'aprobada' && a('Recibí el producto: reembolsar', 'devolucion_recibida', undefined, 'principal'),
    ['pagado', 'preparando', 'por_pagar'].includes(p.estado) && a('Cancelar', 'cancelar', undefined, 'plano'));
}
function tarjeta(p, abierta = false) {
  const probs = datos.problemas.filter(x => x.pedido === p.numero);
  return plegable(h('span.resumen-pedido', h('span', `#${p.numero} · ${local(p.desglose.total, p.moneda)}`), h('small', `${nombrePais(p.pais)} · ${estado(p.estado)}`)), { open: abierta },
    probs.map(x => h('div.alerta', icono('alerta'), h('span', x.detalle))),
    h('p.gris', `${cuando(p.creado)} · ${p.direccion ? `${p.direccion.nombre}, ${p.direccion.ciudad}` : 'cuenta borrada'}${p.riesgo ? ` · riesgo ${p.riesgo} (${p.motivos})` : ''}`),
    p.paquetes.map(q => h('div', h('strong', `Paquete ${q.grupo}: ${estado(q.estado)}`), h('div', q.articulos.map(a => `${a.c}× ${a.nombre}`).join(', ')), h('div.gris', `${q.proveedor}${q.guia ? ' · ' + q.guia : ''} · te cuesta ${usd(q.costo + q.aduana)}`))),
    p.devolucion && h('p', `Devolución ${estado(p.devolucion.estado)}: ${p.devolucion.motivo} ${p.devolucion.detalle || ''}`),
    p.reclamos.map(r => reclamo(p, r)),
    acciones(p));
}

// Reporte de un cliente, con su respuesta
function reclamo(p, r) {
  const texto = h('textarea', { maxlength: '500', 'aria-label': 'Respuesta' });
  return h('div.reporte', h('strong', `Reporte: ${(PROBLEMAS[r.tipo] || PROBLEMAS.otro)[0]}`), h('span.gris', cuando(r.creado)), r.detalle && h('p', r.detalle),
    r.respuesta !== null ? h('div.respuesta', h('p', 'Respondiste: ' + r.respuesta)) : [texto, h('div.botones', btn('Responder', () => hacer(`pedidos/${p.numero}/responder`, { reclamo: r.id, respuesta: texto.value }, 'Respuesta enviada'), 'principal'))]);
}

/* ───── Ofertas ───── */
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
      opciones.replaceChildren(...r.productos.slice(0, 8).map(p => h('button', { type: 'button', onclick: () => { formulario.producto = p.id; formulario.nombre = p.nombre; elegido.textContent = `Producto elegido: ${p.nombre}`; opciones.hidden = true; busca.value = ''; salida.replaceChildren(); } }, h('span.foto.miniatura', h('img', { src: p.foto + '-c.webp', alt: '' })), h('span', p.nombre + (p.oferta ? ` (ya tiene −${p.oferta}%)` : '')))));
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
        if (v.pierde && !acepto.checked) { nota(ERR.OFERTA_PIERDE, true); return; }
        await api('panel/ofertas', { ...d, aceptoPerder: acepto.checked }); formulario.producto = null; nota('Oferta creada'); await cargar();
      }, 'principal'))].filter(Boolean)); // replaceChildren escribiría "false" en la pantalla
  };
  return h('div.tarjeta', h('h3', 'Crear oferta'), h('label.campo', 'Producto', busca), opciones, elegido,
    h('label.campo', 'Descuento (%)', pct), h('label.campo', 'Empieza', inicio), h('label.campo', 'Termina (déjalo vacío si no tiene final)', final), h('label.campo', 'Límite de unidades (opcional)', limite),
    h('div.botones', btn('Ver cómo queda', revisar)), salida);
}

// Ventas de hoy: pedidos pagados hoy, pasados a US$ con el cambio de cada pedido
function deHoy() {
  const hoy = new Date().toDateString(), lista = datos.pedidos.filter(p => new Date(p.creado).toDateString() === hoy && !['por_pagar', 'vencido', 'cancelado'].includes(p.estado));
  return { cuantos: lista.length, total: lista.reduce((s, p) => s + p.desglose.total / p.cambio, 0) };
}
const filtroProductos = { q: '', pagina: 0 };
function tarjetaProducto(p) {
  const g = h('input', { type: 'number', min: '-90', max: '500', value: p.ganancia == null ? '' : String(p.ganancia), placeholder: 'la del país' });
  return plegable(h('span.fila', h('span.foto.miniatura', h('img', { src: p.foto + '-c.webp', alt: '', loading: 'lazy' })), h('span.resumen-pedido', h('span', p.nombre), (p.pausado || !p.existencia || p.oferta) && h('small', p.pausado ? 'Pausado' : !p.existencia ? 'Agotado' : `En oferta −${p.oferta}%`))), {},
    h('ul.datos', p.paises.map(x => h('li' + (x.ganancia <= 0 || x.no ? '.mal-texto' : ''), x.no ? `${x.pais}: no se vende (${x.no})` : `${x.pais}: ${local(x.total, x.moneda)} (${usd(x.ganancia)})`))),
    h('p.gris', `${p.existencia} en existencia${p.etiquetas ? ' · ' + p.etiquetas : ''}`),
    h('label.campo', 'Ganancia propia de este producto (%)', g), h('div.botones', btn('Guardar', () => hacer('productos/' + p.id, { ganancia: g.value === '' ? null : Number(g.value) }), 'principal'), btn(p.pausado ? 'Poner a la venta' : 'Pausar', () => hacer('productos/' + p.id, { pausado: !p.pausado }))));
}
const V = {
  resumen() {
    const t = datos.numeros.total, hoy = deHoy();
    const conProblema = datos.pedidos.filter(p => datos.problemas.some(x => x.pedido === p.numero));
    const cifra = (titulo, v, detalle, mal) => h('div.clave-numero' + (mal ? '.mal' : ''), h('span', titulo), h('strong', v), detalle && h('span', detalle));
    const linea = (k, v) => h('div.fila', h('span', k), h('span', usd(v)));
    return [h('div.claves', cifra('Ventas de hoy', usd(hoy.total), `${hoy.cuantos} ${hoy.cuantos === 1 ? 'pedido' : 'pedidos'}`),
        cifra('Con problemas', String(conProblema.length), conProblema.length ? 'Míralos abajo' : 'Todo en orden', conProblema.length > 0),
        cifra('Ganancia total', usd(t.ganancia), 'Desde el inicio', (t.ganancia || 0) < 0)),
      h('h2', `Problemas primero (${datos.problemas.length})`), conProblema.length ? conProblema.map(p => tarjeta(p, conProblema.length < 3)) : h('div.tarjeta.suave', 'No hay problemas pendientes.'),
      h('h2', 'Ganancia real (US$)'), h('div.tarjeta', h('div.desglose', linea('Cobrado', t.cobrado), linea('Proveedores', t.proveedores), linea('Aduana', t.aduana), linea('Impuestos', t.impuestos), linea('Comisiones', t.comisiones), linea('Reembolsos', t.reembolsos),
        h('div.fila.total', h('span', 'Te queda'), h('span' + ((t.ganancia || 0) < 0 ? '.mal-texto' : ''), usd(t.ganancia))))),
      datos.numeros.porPais.length > 0 && tabla(['País', 'Te queda', 'Cobrado', 'Pedidos'], datos.numeros.porPais.map(x => [nombrePais(x.pais), usd(x.ganancia), usd(x.cobrado), String(x.pedidos)])),
      h('div.tarjeta.gris-fondo', h('h3', 'Botones de la demo'), btn('Avanzar los envíos un paso', () => hacer('demo/avanzar', {})), h('p.gris', 'Simula que el proveedor mueve cada paquete: enviado, aduana, entregado.'))];
  },
  pedidos() {
    const paises = [...new Set(datos.pedidos.map(p => p.pais))];
    return [!paises.length && h('div.vacio', h('div.marco-icono', icono('pedidos', 40)), h('h2', 'Todavía no hay pedidos'), h('p', 'Cuando alguien compre, aparece aquí.')), paises.map(c => { const l = datos.pedidos.filter(p => p.pais === c); return [h('h2', `${nombrePais(c)} (${l.length})`), l.map(p => tarjeta(p))]; })];
  },
  ofertas() {
    return [h('h2', 'Ofertas'), h('p.gris', 'El precio anterior es el más bajo de los 30 días antes de la oferta, sacado del historial. El porcentaje se calcula solo.'), nuevaOferta(),
      h('h2', `Tus ofertas (${datos.ofertas.length})`), !datos.ofertas.length && h('p', 'Todavía no hay ofertas.'),
      datos.ofertas.map(o => h('div.tarjeta', h('div.fila', h('strong', o.nombre), sello(NOMBRE_OFERTA[o.estado], o.estado === 'activa' ? 'bien' : '')),
        h('p.gris', `−${o.pct}% · desde ${cuando(o.inicio)}${o.fin ? ` hasta ${cuando(o.fin)}` : ' sin final'}${o.limite ? ` · ${o.usadas} de ${o.limite} unidades` : o.usadas ? ` · ${o.usadas} vendidas` : ''}${o.permite_perdida ? ' · aceptaste perder' : ''}`),
        ['activa', 'programada'].includes(o.estado) && h('div.botones', btn('Quitar oferta', () => hacer(`ofertas/${o.id}/quitar`, {}, 'Oferta quitada'))))),
    ];
  },
  paises() {
    return [h('h2', 'Países'), datos.paises.map(p => {
      const cambio = h('input', { type: 'number', step: 'any', min: '0.0001', value: String(p.cambio) }), gana = h('input', { type: 'number', min: '0', max: '500', value: String(p.ganancia) });
      return plegable(h('span.resumen-pedido', h('span', p.nombre), sello(p.activo ? 'Encendido' : p.verificado ? 'Apagado' : 'Sin verificar', p.activo ? 'bien' : '')), {},
        p.verificado && [h('p', `Moneda ${p.moneda} · idioma ${p.idioma} · ${p.impuesto.nombre} ${Math.round(p.impuesto.tasa * 100)}% · devoluciones ${p.devolucion} días`), h('p', p.aduanaTexto), h('p', 'Prohibidos: ' + p.prohibidos.join(', ')), p.permiso.length > 0 && h('p', 'Piden certificado antes de vender de verdad: ' + p.permiso.join(', ')),
          h('label.campo', `Cambio (${p.moneda} por US$1, de ejemplo)`, cambio), h('label.campo', 'Tu ganancia sobre el costo del producto (%)', gana),
          h('div.botones', btn('Guardar', () => hacer('paises/' + p.codigo, { cambio: Number(cambio.value), ganancia: Number(gana.value) }), 'principal'), btn(p.activo ? 'Apagar' : 'Encender', () => hacer('paises/' + p.codigo, { activo: !p.activo })))],
        h('h3', 'Revisar con un contador o abogado'), h('ul.datos', p.revisar.map(x => h('li', x))), h('div.botones', p.fuentes.map(([n, u]) => h('a.btn.plano', { href: u, target: '_blank', rel: 'noreferrer' }, n + ' ↗'))));
    })];
  },
  proveedores() {
    return [h('h2', 'Proveedores'), datos.proveedores.map(c => h('div.tarjeta', h('div.fila', h('h3', c.nombre), sello(!c.activo ? 'Pausado' : c.fallas ? `${c.fallas} fallos` : 'Bien', c.activo && c.fallas ? 'mal' : c.activo ? 'bien' : '')),
      h('p.gris', `${c.productos} productos · ` + c.paises.filter(x => x.dias).map(x => `${x.pais} ${x.dias[0]}–${x.dias[1]} días`).join(' · ')), c.error && h('p.mal-texto', c.error),
      h('div.botones', btn(c.activo ? 'Pausar' : 'Activar', () => hacer('proveedores/' + c.id, { activo: !c.activo }))),
      c.simulado && [h('p.gris', 'Probar un fallo:'), h('div.opciones', [['bien', 'Responde bien'], ['caido', 'Caído'], ['corte', 'Cortar a mitad']].map(([m, n]) => h('button.opcion', { type: 'button', 'aria-pressed': String(c.modo === m), onclick: () => hacer('proveedores/' + c.id, { modo: m }) }, n)))]))];
  },
  productos() {
    const lista = h('div.columna');
    const cargarPagina = async () => {
      try {
        const r = await api(`panel/productos?pagina=${filtroProductos.pagina}&q=${encodeURIComponent(filtroProductos.q)}`);
        const paginas = Math.max(1, Math.ceil(r.total / r.porPagina)), ir = d => { filtroProductos.pagina += d; cargarPagina(); window.scrollTo(0, 0); };
        lista.replaceChildren(h('p.gris', `${r.total} productos`), ...r.productos.map(tarjetaProducto),
          h('div.paginas', h('button.btn', { type: 'button', disabled: r.pagina === 0, onclick: () => ir(-1) }, 'Anterior'), h('span', `Página ${r.pagina + 1} de ${paginas}`), h('button.btn', { type: 'button', disabled: r.pagina + 1 >= paginas, onclick: () => ir(1) }, 'Siguiente')));
      } catch (e) { error(e); }
    };
    let reloj;
    const busca = h('input', { type: 'search', placeholder: 'Buscar producto', 'aria-label': 'Buscar producto', value: filtroProductos.q, oninput: e => { clearTimeout(reloj); reloj = setTimeout(() => { filtroProductos.q = e.target.value; filtroProductos.pagina = 0; cargarPagina(); }, 250); } });
    lista.replaceChildren(h('div.esq.alto-3'), h('div.esq.alto-3')); cargarPagina();
    return [h('h2', 'Productos'), h('p.gris', 'El precio de cada país es el total de 1 unidad, sin ofertas. Entre paréntesis, tu ganancia prevista.'), busca, lista];
  },
  correos() {
    return [h('h2', 'Avisos a clientes'), h('p.gris', 'En la demo no sale ningún correo: aquí ves lo que se enviaría.'), !datos.avisos.length && h('p', 'Todavía no hay avisos.'),
      datos.avisos.map(a => plegable(h('span.resumen-pedido', h('span', a.asunto), h('small', cuando(a.cuando))), {}, h('p.gris', `Para: ${a.para || '(cuenta borrada)'}`), h('div', a.cuerpo.split('\n').map(l => h('p', l)))))];
  },
  registro() {
    return [h('h2', 'Copias de seguridad'), datos.respaldosNube ? h('div.tarjeta', h('p', 'Cloudflare guarda solo el historial de la base de los últimos 30 días.'))
        : h('div.tarjeta', h('p', datos.respaldos.length ? datos.respaldos.join(', ') : 'Sin copias todavía'), btn('Hacer copia ahora', () => hacer('respaldo', {}), 'principal')),
      h('h2', 'Registro de cambios'), h('p' + (datos.registroSano ? '.gris' : '.mal-texto'), datos.registroSano ? 'Sin alteraciones detectadas.' : '¡ATENCIÓN! Alguien modificó el registro.'), tabla(['Cuándo', 'Quién', 'Qué', 'Detalle'], datos.registro.map(r => [cuando(r.cuando), r.quien, r.accion, r.detalle]))];
  },
};

const barra = salir => h('header.barra', h('span.panel-marca', h('img', { src: '/logo-barra.webp', alt: 'GROW Envíos', width: 213, height: 64 }), h('span.etiqueta', 'Panel')), salir && btn([icono('salir', 20), h('span', 'Salir')], async () => { await api('panel/salir', {}); entrar(); }, 'plano'));
let vistaPintada;
function pintar() {
  const nueva = vista !== vistaPintada; vistaPintada = vista; document.body.classList.add('sin-menu');
  app.replaceChildren(barra(true), h('div.prueba', 'Modo de prueba: proveedores y pagos simulados.'),
    h('main' + (nueva ? '.entra' : ''), h('nav.vistas', { 'aria-label': 'Secciones' }, Object.entries(VISTAS).map(([k, n]) => h('button.opcion', { type: 'button', 'aria-pressed': String(k === vista), onclick: () => { vista = k; pintar(); } }, n))), V[vista]()));
}
function entrar() {
  document.body.classList.add('sin-menu'); vistaPintada = null;
  const enviar = h('button.btn.principal.ancho', { type: 'submit' }, 'Entrar');
  app.replaceChildren(h('main', h('div.entrada', h('img', { src: '/grow-envios-logo.png', alt: 'GROW Envíos', width: 951, height: 286 }), h('h1', 'Mi panel'),
    h('form', { onsubmit: async e => { e.preventDefault(); enviar.setAttribute('aria-busy', 'true'); try { await api('panel/entrar', Object.fromEntries(new FormData(e.target))); await cargar(); } catch (x) { error(x); enviar.removeAttribute('aria-busy'); } } },
      h('label.campo', 'Clave', h('input', { name: 'clave', type: 'password', required: true, autocomplete: 'current-password' })),
      h('label.campo', 'Código de 6 números de tu teléfono', h('input', { name: 'codigo', inputmode: 'numeric', pattern: '\\d{6}', maxlength: '6', required: true, autocomplete: 'one-time-code' })),
      enviar))));
}
async function cargar() { try { datos = await api('panel/datos'); pintar(); } catch (e) { if (e.codigo === 'ENTRA_PRIMERO') entrar(); else error(e); } }
cargar();
