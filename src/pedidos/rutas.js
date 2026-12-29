import { entero } from '../fallo.js';

const UNA_HORA = 36e5;

export function rutasPedidos({ cfg, b, pedidos, cuentas, opiniones, estante, paises }) {
  const num = '(\\d{1,9})', mio = f => async x => { const p = pedidos.mio(x.cli, +x.k); const r = await f({ ...x, n: +x.k, p }); return r === undefined ? pedidos.ver(pedidos.mio(x.cli, +x.k)) : r; };
  const paquete = d => entero(d.paquete, 1, 1e12, 'paquete');

  // Comprar con cuenta o sin ella. Sin cuenta se crea un invitado, y todo ocurre junto: o queda completo o no queda nada.
  function comprar({ cli, d, ip, abrir, limite }) {
    const ya = !cli && pedidos.porClave(d.clave);
    if (ya && cuentas.esInvitado(ya.cliente_id) && cfg.ahora() - ya.creado < UNA_HORA) cli = ya.cliente_id, abrir('c', cli); // se cortó la señal: es la misma compra
    limite(cli ? 'compra:' + cli : 'invitado:' + ip, cli ? 30 : 20, cli ? 600 : 3600);
    const nuevo = !cli;
    const r = b.trato(() => {
      if (nuevo) cli = cuentas.invitado(d.correo, d.direccion?.nombre);
      else if (cuentas.esInvitado(cli) && d.correo) cuentas.actualizarInvitado(cli, d.correo, d.direccion?.nombre);
      const x = pedidos.comprar(cli, d);
      if (d.guardar === true && !x.repetido) cuentas.guardarDireccion(cli, d.pais, d.direccion);
      return x;
    });
    if (nuevo) abrir('c', cli);
    return { ...r, codigo: cuentas.codigo(r.numero, cli) };
  }

  return [
    { ruta: 'POST /api/pedidos', quien: 'c?', f: comprar },
    { ruta: 'GET /api/pedidos', quien: 'c', f: ({ cli }) => pedidos.mios(cli) },
    { ruta: 'POST /api/pedidos/encontrar', f: ({ d, ip, abrir, limite }) => { limite('encontrar:' + ip, 10, 900); limite('encontrar:' + Number(d.numero), 10, 3600); abrir('c', cuentas.porCodigo(d.numero, d.codigo)); return { numero: Number(d.numero) }; } },
    { ruta: 'GET /api/comprado', quien: 'c', f: ({ cli, pedido }) => { const activos = paises.todos().filter(p => p.activo), p = activos.find(x => x.codigo === pedido.pais) || activos[0]; return p ? estante.varios(p, pedidos.comprado(cli)) : []; } },
    { ruta: `GET /api/pedidos/${num}`, quien: 'c', f: mio(() => undefined) },
    { ruta: `POST /api/pedidos/${num}/cancelar`, quien: 'c', f: mio(({ n }) => pedidos.cancelar(n)) },
    { ruta: `POST /api/pedidos/${num}/devolver`, quien: 'c', f: mio(({ n, d }) => { pedidos.pedirDevolucion(n, d); }) },
    { ruta: `POST /api/pedidos/${num}/recibido`, quien: 'c', f: mio(({ n, d }) => { pedidos.recibi(n, paquete(d)); }) },
    { ruta: `POST /api/pedidos/${num}/problema`, quien: 'c', f: mio(({ n, d, cli, limite }) => { limite('reclamo:' + cli, 10, 3600); pedidos.reclamar(n, d); }) },
    { ruta: `POST /api/pedidos/${num}/resena`, quien: 'c', f: mio(({ n, d, cli }) => opiniones.resenar(n, cli, cuentas.datos(cli).nombre, d)) },
    { ruta: 'GET /api/avisos', quien: 'c', f: ({ cli }) => b.todos('SELECT a.pedido,a.tipo,a.asunto,a.cuerpo,a.cuando FROM avisos a JOIN pedidos p ON p.numero=a.pedido WHERE p.cliente_id=? ORDER BY a.cuando DESC, a.rowid DESC LIMIT 40', cli).map(x => ({ ...x })) },
    // Solo demostración: el dueño del pedido puede mover sus propios paquetes de prueba
    { ruta: `POST /api/demo/pedidos/${num}/avanzar`, quien: 'c', f: mio(async ({ n, d, cli, limite }) => { limite('demo:' + cli, 120, 600); await pedidos.demoAvanzar(n, paquete(d)); }) },
    { ruta: `POST /api/demo/pedidos/${num}/atraso`, quien: 'c', f: mio(({ n, d, cli, limite }) => { limite('demo:' + cli, 120, 600); pedidos.demoAtraso(n, paquete(d)); }) },
  ];
}
