import { Fallo, texto, entero } from '../fallo.js';
import { limpiarDireccion } from '../paises.js';

const ABIERTOS = "('pagado','preparando','enviado','en_pais','aduana','reparto','revision')";

export const rutasUsuarios = ({ b, cuentas, pedidos, paises }) => [
  { ruta: 'POST /api/registro', quien: 'c?', f: ({ d, ip, cli, abrir, limite }) => { limite('reg:' + ip, 10, 3600); const id = cuentas.registrar(d, cli); abrir('c', id); return cuentas.yo(id); } },
  { ruta: 'POST /api/entrar', quien: 'c?', f: ({ d, ip, cli, abrir, limite }) => { limite('ent:' + ip, 20, 900); limite('ent:' + cuentas.indiceDe(d.correo), 8, 900); const id = cuentas.entrar(d, cli); abrir('c', id); return cuentas.yo(id); } },
  { ruta: 'POST /api/salir', f: ({ cerrar }) => cerrar('c') },
  { ruta: 'GET /api/yo', quien: 'c', f: ({ cli }) => cuentas.yo(cli) },
  { ruta: 'POST /api/favoritos', quien: 'c', f: ({ cli, d }) => cuentas.favorito(cli, texto(d.p, 40, 1, 'p'), d.si) },
  { ruta: 'GET /api/direcciones', quien: 'c', f: ({ cli }) => cuentas.direcciones(cli) },
  { ruta: 'POST /api/direcciones', quien: 'c', f: ({ cli, d }) => { const p = paises.activo(d.pais); cuentas.guardarDireccion(cli, p.codigo, d.direccion, d.id ? entero(d.id, 1, 1e12, 'id') : null); return cuentas.direcciones(cli); } },
  // Revisa correo y dirección en el paso 1 del pago, no al final. No guarda nada.
  { ruta: 'POST /api/direcciones/revisar', f: ({ d }) => { if (d.correo !== undefined) cuentas.correo(d.correo); limpiarDireccion(paises.activo(d.pais).codigo, d.direccion); return {}; } },
  { ruta: 'POST /api/direcciones/(\\d{1,12})/quitar', quien: 'c', f: ({ cli, k }) => { cuentas.quitarDireccion(cli, +k); return cuentas.direcciones(cli); } },
  { ruta: 'POST /api/contacto', quien: 'c?', f: ({ cli, d, ip, limite }) => { limite('contacto:' + ip, 5, 3600); return cuentas.escribir(cli, d); } },
  { ruta: 'POST /api/borrar-cuenta', quien: 'c', f: ({ cli, d, cerrar }) => {
    if (d.confirmo !== true) throw new Fallo(400, 'CAMPO', { campo: 'confirmo' });
    if (b.uno(`SELECT 1 x FROM pedidos WHERE cliente_id=? AND estado IN ${ABIERTOS}`, cli)) throw new Fallo(409, 'PEDIDOS_ABIERTOS');
    pedidos.olvidar(cli); return cerrar('c');
  } },
];
