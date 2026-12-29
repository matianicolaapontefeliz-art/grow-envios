// Ajustes: contacto, países, avisos enviados, copias y registro.
import { h, api, cuando, btn, hacer, tabla, sello, plegable } from '/panel-js/comun.js';

const CAMPOS = [['correo', 'Correo', 'email'], ['whatsapp', 'WhatsApp, con código de país', 'tel'], ['horario', 'Horario de atención', 'text'], ['direccion', 'Dirección (opcional)', 'text']];
const verContacto = datos => { const x = CAMPOS.map(([k, n, tipo]) => [k, h('input', { type: tipo, value: datos.contacto[k] || '', maxlength: '160', name: k }), n]); return [h('h2', 'Contacto para los clientes'), h('div.tarjeta', h('p.gris', 'Se muestra en la página «Contacto». Deja vacío lo que no quieras publicar.'), x.map(([, e, n]) => h('label.campo', n, e)), h('div.botones', btn('Guardar contacto', () => hacer('contacto', Object.fromEntries(x.map(([k, e]) => [k, e.value.trim()])), 'Contacto guardado'), 'principal')))]; };
const verPaises = datos => [h('h2', 'Países'), datos.paises.map(p => {
      const cambio = h('input', { type: 'number', step: 'any', min: '0.0001', value: String(p.cambio) }), gana = h('input', { type: 'number', min: '0', max: '500', value: String(p.ganancia) });
      return plegable(h('span.resumen-pedido', h('span', p.nombre), sello(p.activo ? 'Encendido' : p.verificado ? 'Apagado' : 'Sin verificar', p.activo ? 'bien' : '')), {},
        p.verificado && [h('p', `Moneda ${p.moneda} · idioma ${p.idioma} · ${p.impuesto.nombre} ${Math.round(p.impuesto.tasa * 100)}% · devoluciones ${p.devolucion} días`), h('p', p.aduanaTexto), h('p', 'Prohibidos: ' + p.prohibidos.join(', ')), p.permiso.length > 0 && h('p', 'Piden certificado antes de vender de verdad: ' + p.permiso.join(', ')),
          h('label.campo', `Cambio (${p.moneda} por US$1, de ejemplo)`, cambio), h('label.campo', 'Tu ganancia sobre el costo del producto (%)', gana),
          h('div.botones', btn('Guardar', () => hacer('paises/' + p.codigo, { cambio: Number(cambio.value), ganancia: Number(gana.value) }), 'principal'), btn(p.activo ? 'Apagar' : 'Encender', () => hacer('paises/' + p.codigo, { activo: !p.activo })))],
        h('h3', 'Revisar con un contador o abogado'), h('ul.datos', p.revisar.map(x => h('li', x))), h('div.botones', p.fuentes.map(([n, u]) => h('a.btn.plano', { href: u, target: '_blank', rel: 'noreferrer' }, n + ' ↗'))));
    })];
const verAvisos = datos => [h('h2', 'Avisos a clientes'), h('p.gris', 'En la demo no sale ningún correo: aquí ves lo que se enviaría.'), !datos.avisos.length && h('p', 'Todavía no hay avisos.'),
      datos.avisos.map(a => plegable(h('span.resumen-pedido', h('span', a.asunto), h('small', cuando(a.cuando))), {}, h('p.gris', `Para: ${a.para || '(cuenta borrada)'}`), h('div', a.cuerpo.split('\n').map(l => h('p', l)))))];
const verRegistro = datos => [h('h2', 'Copias de seguridad'), datos.respaldosNube ? h('div.tarjeta', h('p', 'Cloudflare guarda solo el historial de la base de los últimos 30 días.'))
        : h('div.tarjeta', h('p', datos.respaldos.length ? datos.respaldos.join(', ') : 'Sin copias todavía'), btn('Hacer copia ahora', () => hacer('respaldo', {}), 'principal')),
      h('h2', 'Registro de cambios'), h('p' + (datos.registroSano ? '.gris' : '.mal-texto'), datos.registroSano ? 'Sin alteraciones detectadas.' : '¡ATENCIÓN! Alguien modificó el registro.'), tabla(['Cuándo', 'Quién', 'Qué', 'Detalle'], datos.registro.map(r => [cuando(r.cuando), r.quien, r.accion, r.detalle]))];

export async function ajustes() { const datos = await api('panel/ajustes'); return [h('h1', 'Ajustes'), verContacto(datos), verPaises(datos), verAvisos(datos), verRegistro(datos)]; }
