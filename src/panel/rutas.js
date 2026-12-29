import { Fallo, texto, entero } from '../fallo.js';
import { claveCorrecta, hashClave, azar, verificarTotp } from '../cripto.js';

export function rutasPanel({ cfg, b, cripto, paises, pedidos, ofertas, opiniones, vitrina, panel, respaldos, registrar }) {
  const num = '(\\d{1,9})', d_ = 'dueño', id = v => entero(v, 1, 1e12, 'id');
  let falsaGuardada; const falsa = () => falsaGuardada ||= hashClave(azar());
  const dueno = (ruta, f) => ({ ruta: ruta.replace(' /', ' /api/panel/'), quien: 'd', f });

  return [
    { ruta: 'POST /api/panel/entrar', f: ({ d, ip, abrir, limite }) => {
      limite('dueno:' + ip, 8, 900); limite('dueno', 40, 900);
      const x = b.uno('SELECT * FROM dueno WHERE id=1'), ok = claveCorrecta(String(d.clave || '').slice(0, 100), x?.clave || falsa()), paso = x && verificarTotp(cripto.abrir(x.secreto), String(d.codigo || ''), x.ultimo, cfg.ahora());
      if (!x || !ok || paso == null) { registrar(ip, 'panel', 'Intento de entrada fallido'); throw new Fallo(401, 'DATOS_INCORRECTOS'); }
      b.hacer('UPDATE dueno SET ultimo=? WHERE id=1', paso); abrir('d', null, 8 * 3600); registrar(d_, 'panel', 'Entró al panel'); return {};
    } },
    { ruta: 'POST /api/panel/salir', f: ({ cerrar }) => cerrar('d') },
    dueno('GET /hoy', () => panel.hoy()),
    dueno('GET /ventas', ({ pedido }) => panel.ventas(pedido.periodo)),
    dueno('GET /buscar', ({ pedido }) => panel.buscar(pedido.q)),

    dueno('GET /pedidos', ({ pedido }) => panel.pedidos(pedido)),
    dueno(`GET /pedidos/${num}`, ({ k }) => panel.pedido(+k)),
    dueno(`POST /pedidos/${num}/responder`, ({ d, k }) => { pedidos.responder(+k, id(d.reclamo), d.respuesta); registrar(d_, 'reclamo', `#${k}: respondido`); return panel.pedido(+k); }),
    dueno(`POST /pedidos/${num}`, async ({ d, k }) => {
      registrar(d_, 'pedido', `#${k}: ${texto(d.accion, 30, 2, 'accion')}`);
      if (d.accion.startsWith('devolucion_')) pedidos.decidirDevolucion(+k, d.accion.slice(11)); else await pedidos.accion(+k, d.accion, d.paquete);
      await pedidos.procesar(); return panel.pedido(+k);
    }),

    dueno('GET /categorias', () => panel.categorias()),
    dueno('GET /productos', ({ pedido }) => panel.productos(pedido)),
    dueno('POST /productos/varios', ({ d }) => { const r = panel.varios(d); registrar(d_, 'varios', `${d.accion}${d.valor != null ? ' ' + d.valor : ''}: ${r.hechos} productos (${r.ids.slice(0, 12).join(', ')}${r.ids.length > 12 ? '…' : ''})`); return r; }),
    dueno('POST /productos/([a-z0-9-]{1,40})', ({ d, k }) => {
      const x = b.uno('SELECT * FROM productos WHERE id=?', k); if (!x) throw new Fallo(404, 'NO_EXISTE');
      const g = d.ganancia === null ? null : d.ganancia === undefined ? x.ganancia : entero(d.ganancia, -90, 500, 'ganancia'), pausa = typeof d.pausado === 'boolean' ? +d.pausado : x.pausado;
      b.hacer('UPDATE productos SET ganancia=?, pausado=? WHERE id=?', g, pausa, k); registrar(d_, 'producto', `${k}: ganancia ${x.ganancia ?? 'del país'}→${g ?? 'del país'}, ${pausa ? 'pausado' : 'a la venta'}`);
      vitrina.actualizar([k]); return {};
    }),

    dueno('GET /ofertas', () => panel.ofertas()),
    dueno('POST /ofertas/previa', ({ d }) => panel.previa(d)),
    dueno('POST /ofertas', ({ d }) => { const r = panel.crearOferta(d); registrar(d_, 'oferta', `${r.producto}: ${r.pct}%${r.pierde ? ' (aceptando pérdida)' : ''}`); return r; }),
    dueno(`POST /ofertas/${num}/quitar`, ({ k }) => { ofertas.anular(+k); registrar(d_, 'oferta', `quitada la #${k}`); return {}; }),

    dueno('GET /clientes', ({ pedido }) => panel.clientes(pedido)),
    dueno('GET /atencion', () => panel.atencion()),
    dueno(`POST /preguntas/${num}`, ({ d, k }) => { if (d.descartar === true) opiniones.descartar(+k); else opiniones.responder(+k, d.respuesta); registrar(d_, 'pregunta', `#${k}: ${d.descartar === true ? 'descartada' : 'respondida'}`); return {}; }),
    dueno(`POST /resenas/${num}`, ({ d, k }) => { opiniones.ocultar(+k, d.oculta === true); registrar(d_, 'resena', `#${k}: ${d.oculta === true ? 'oculta' : 'visible'}`); return {}; }),
    dueno(`POST /mensajes/${num}`, ({ k }) => { panel.atenderMensaje(+k); return {}; }),

    dueno('GET /ajustes', () => panel.ajustes()),
    dueno('POST /contacto', ({ d }) => { panel.ponerContacto(d); registrar(d_, 'contacto', 'Datos de contacto cambiados'); return {}; }),
    dueno('POST /paises/([A-Z]{2})', ({ d, k }) => { paises.cambiar(k, d, d_); vitrina.refrescar(); return {}; }),
    dueno('POST /respaldo', () => { respaldos.hacer(); registrar(d_, 'respaldo', 'Copia hecha a mano'); return {}; }),
  ];
}
