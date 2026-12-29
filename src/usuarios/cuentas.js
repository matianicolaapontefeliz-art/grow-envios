// USUARIOS: cuentas, compras sin cuenta (invitados), sesiones, direcciones y guardados.
// Un invitado es un cliente sin contraseña: entra con la sesión de su navegador o con el número y el código de su pedido.
import { azar, huella, hashClave, claveCorrecta, igual } from '../cripto.js';
import { Fallo, texto } from '../fallo.js';
import { limpiarDireccion } from '../paises.js';

const DIAS_SESION = 30, MAX_DIRECCIONES = 10, LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function crearCuentas({ cfg, b, cripto }) {
  const ahora = () => cfg.ahora();
  let falsaGuardada; const falsa = () => falsaGuardada ||= hashClave(azar()); // para que tarde igual exista o no la cuenta
  const correo = v => { const c = texto(v, 120, 5, 'correo').toLowerCase(); if (!/^[^\s@"'<>]+@[^\s@"'<>]+\.[a-z]{2,}$/.test(c)) throw new Fallo(400, 'CAMPO', { campo: 'correo' }); return c; };
  const claveNueva = v => { if (typeof v !== 'string' || v.length < 8 || v.length > 100) throw new Fallo(400, 'CAMPO', { campo: 'clave' }); return v; };
  const esInvitado = id => !!id && !!b.uno('SELECT 1 x FROM invitados WHERE cliente_id=?', id);
  const datos = id => cripto.abrir(b.uno('SELECT datos FROM clientes WHERE id=?', id).datos);
  const favoritos = id => b.todos('SELECT producto_id p FROM favoritos WHERE cliente_id=?', id).map(x => x.p);
  const insertar = (indice, d, clave) => Number(b.hacer('INSERT INTO clientes(correo_idx,datos,clave,creado) VALUES(?,?,?,?)', indice, cripto.cifrar(d), clave, ahora()).lastInsertRowid);

  // Lo que un invitado compró pasa a su cuenta
  function unir(invitado, id) {
    b.trato(() => {
      for (const t of ['pedidos', 'direcciones', 'preguntas', 'resenas', 'mensajes']) b.hacer(`UPDATE ${t} SET cliente_id=? WHERE cliente_id=?`, id, invitado);
      b.hacer('INSERT OR IGNORE INTO favoritos SELECT ?,producto_id FROM favoritos WHERE cliente_id=?', id, invitado);
      b.hacer('DELETE FROM clientes WHERE id=?', invitado);
    });
  }

  return {
    correo, esInvitado, datos,
    yo: id => ({ ...datos(id), invitado: esInvitado(id), favoritos: favoritos(id) }),
    /* Sesiones: en la base solo queda la huella del código que tiene el navegador */
    abrirSesion(tipo, cli, seg = DIAS_SESION * 86400) { const t = azar(); b.hacer('DELETE FROM sesiones WHERE vence<?', ahora()); b.hacer('INSERT INTO sesiones VALUES(?,?,?,?)', huella(t), tipo, cli, ahora() + seg * 1e3); return { token: t, seg }; },
    sesion: (tipo, token) => token ? b.uno('SELECT * FROM sesiones WHERE hash=? AND tipo=? AND vence>?', huella(token), tipo, ahora()) : undefined,
    cerrarSesion: token => b.hacer('DELETE FROM sesiones WHERE hash=?', huella(token)),

    // Crea la cuenta. Si ya compró como invitado en este navegador, esa compra queda en la cuenta.
    registrar(d, actual) {
      const c = correo(d.correo), nombre = texto(d.nombre, 80, 2, 'nombre'), clave = claveNueva(d.clave), i = cripto.indice(c);
      if (b.uno('SELECT 1 x FROM clientes WHERE correo_idx=?', i)) throw new Fallo(409, 'CORREO_USADO');
      const h = hashClave(clave);
      if (!esInvitado(actual)) return insertar(i, { nombre, correo: c }, h);
      b.trato(() => { b.hacer('UPDATE clientes SET correo_idx=?, datos=?, clave=? WHERE id=?', i, cripto.cifrar({ nombre, correo: c }), h, actual); b.hacer('DELETE FROM invitados WHERE cliente_id=?', actual); b.hacer('DELETE FROM accesos WHERE pedido IN (SELECT numero FROM pedidos WHERE cliente_id=?)', actual); b.hacer('DELETE FROM sesiones WHERE cliente_id=?', actual); });
      return actual;
    },
    indiceDe: v => cripto.indice(correo(v)),
    entrar(d, actual) {
      const x = b.uno('SELECT id,clave FROM clientes WHERE correo_idx=?', cripto.indice(correo(d.correo))), ok = claveCorrecta(String(d.clave || '').slice(0, 100), x?.clave || falsa());
      if (!x || !ok) throw new Fallo(401, 'DATOS_INCORRECTOS');
      if (esInvitado(actual)) unir(actual, x.id);
      return x.id;
    },

    /* Compra sin cuenta */
    invitado(v, nombre) { const c = correo(v), id = insertar(cripto.indice('invitado:' + azar()), { nombre: String(nombre || '').trim().slice(0, 80) || 'Cliente', correo: c }, ''); b.hacer('INSERT INTO invitados VALUES(?,?)', id, ahora()); return id; },
    actualizarInvitado(id, v, nombre) { b.hacer('UPDATE clientes SET datos=? WHERE id=?', cripto.cifrar({ nombre: String(nombre || '').trim().slice(0, 80) || datos(id).nombre, correo: correo(v) }), id); },
    // Código de 8 letras para volver a encontrar un pedido desde otro aparato. Solo existe en compras sin cuenta.
    codigo(pedido, cli) {
      if (!esInvitado(cli)) return null;
      const ya = b.uno('SELECT codigo FROM accesos WHERE pedido=?', pedido); if (ya) return cripto.abrir(ya.codigo);
      const c = [...Buffer.from(azar(24), 'base64url')].filter(x => x < 248).slice(0, 8).map(x => LETRAS[x % 31]).join(''); b.hacer('INSERT INTO accesos VALUES(?,?)', pedido, cripto.cifrar(c)); return c;
    },
    porCodigo(numero, codigo) {
      const x = b.uno('SELECT a.codigo, p.cliente_id c FROM accesos a JOIN pedidos p ON p.numero=a.pedido WHERE a.pedido=?', Number(numero) || 0), dado = String(codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!igual(x ? cripto.abrir(x.codigo) : 'NOHAYNADA', dado) || !esInvitado(x?.c)) throw new Fallo(404, 'PEDIDO_NO_ENCONTRADO');
      return x.c;
    },

    /* Libreta de direcciones, cifrada */
    direcciones: cli => b.todos('SELECT id,pais,datos FROM direcciones WHERE cliente_id=? ORDER BY usada DESC', cli).map(x => ({ id: x.id, pais: x.pais, ...cripto.abrir(x.datos) })),
    guardarDireccion(cli, pais, d, id) {
      const limpia = limpiarDireccion(pais, d), c = cripto.cifrar(limpia);
      if (id) { if (!b.hacer('UPDATE direcciones SET pais=?, datos=?, usada=? WHERE id=? AND cliente_id=?', pais, c, ahora(), id, cli).changes) throw new Fallo(404, 'NO_EXISTE'); return id; }
      const llave = x => `${pais}|${x.nombre}|${x.calle}|${x.ciudad}`.toLowerCase(), igualita = this.direcciones(cli).find(x => x.pais === pais && llave(x) === llave(limpia));
      if (igualita) { b.hacer('UPDATE direcciones SET datos=?, usada=? WHERE id=?', c, ahora(), igualita.id); return igualita.id; }
      if (b.uno('SELECT COUNT(*) n FROM direcciones WHERE cliente_id=?', cli).n >= MAX_DIRECCIONES) b.hacer('DELETE FROM direcciones WHERE id=(SELECT id FROM direcciones WHERE cliente_id=? ORDER BY usada LIMIT 1)', cli);
      return Number(b.hacer('INSERT INTO direcciones(cliente_id,pais,datos,usada) VALUES(?,?,?,?)', cli, pais, c, ahora()).lastInsertRowid);
    },
    quitarDireccion(cli, id) { b.hacer('DELETE FROM direcciones WHERE id=? AND cliente_id=?', id, cli); },

    favorito(cli, p, si) { if (si) { if (!b.uno('SELECT 1 x FROM productos WHERE id=?', p)) throw new Fallo(404, 'NO_EXISTE'); b.hacer('INSERT OR IGNORE INTO favoritos VALUES(?,?)', cli, p); } else b.hacer('DELETE FROM favoritos WHERE cliente_id=? AND producto_id=?', cli, p); return favoritos(cli); },
    escribir(cli, d) { b.hacer('INSERT INTO mensajes(cliente_id,correo,texto,creado) VALUES(?,?,?,?)', cli || null, cripto.cifrar(correo(d.correo)), cripto.cifrar(texto(d.texto, 1000, 10, 'mensaje')), ahora()); return {}; },
  };
}
