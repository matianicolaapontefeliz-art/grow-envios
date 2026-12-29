// GROW Envíos en Cloudflare. Los archivos públicos los sirve Cloudflare; la tienda (compras, pedidos,
// cuentas y panel) corre en un solo Durable Object con el mismo código que la versión local.
import { DurableObject } from 'cloudflare:workers';
import { Readable } from 'node:stream';
import { Buffer } from 'node:buffer';
import { ajustes } from '../ajustes.js';
import { crearApp } from '../app.js';
import { Fallo } from '../fallo.js';
import { baseNube } from './base.js';
import productos from '../../datos/productos.txt';
import ingles from '../../datos/ingles.txt';
import productos2 from '../../datos/productos2.txt';
import medidas from '../../datos/medidas.txt';

const DATOS = { 'productos.txt': productos, 'ingles.txt': ingles, 'productos2.txt': productos2, 'medidas.txt': medidas };
const PAGINAS = /^\/(|buscar|favoritos|carrito|pagar|pasarela\/demo_[\w-]+|entrar|pedidos|pedidos\/\d+|cuenta|avisos|ayuda|rastreo\/[A-Za-z0-9]+|legal\/(terminos|privacidad|devoluciones|creditos)|panel|p\/[a-z0-9-]+)$/;
const HORA = 36e5;

export class Tienda extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const plataforma = {
      abrirBase: baseNube(ctx.storage), leerDatos: f => DATOS[f], leerPublicos: () => [],
      // Cloudflare guarda el historial de la base: no hay archivos de copia que hacer
      crearRespaldos: () => ({ nube: true, listar: () => [], hacer() { throw new Fallo(409, 'COPIAS_EN_LA_NUBE'); } }),
    };
    this.app = ctx.storage.transactionSync(() => crearApp({ ...ajustes(env), plataforma }));
    if (!this.app.hayDueno() && env.PANEL_CLAVE && env.PANEL_TOTP) this.app.ponerClave(env.PANEL_CLAVE, env.PANEL_TOTP);
    this.catalogoVisto = 0;
  }

  async fetch(request) {
    const url = new URL(request.url), cuerpo = request.method === 'POST' ? Buffer.from(await request.arrayBuffer()) : null;
    // Lo que el servidor de Node espera de un pedido y de una respuesta
    const q = Readable.from(cuerpo?.length ? [cuerpo] : [], { objectMode: false });
    const cabeceras = Object.fromEntries(request.headers); delete cabeceras['accept-encoding']; // comprime Cloudflare
    Object.assign(q, { method: request.method, url: url.pathname + url.search, headers: { ...cabeceras, host: url.host }, socket: { remoteAddress: request.headers.get('cf-connecting-ip') || 'sin-ip' } });
    const salida = new Headers(); let estado = 200;
    const respuesta = await new Promise(listo => {
      const s = {
        headersSent: false,
        setHeader: (k, v) => salida.set(k, v),
        writeHead(e, h = {}) { estado = e; for (const [k, v] of Object.entries(h)) salida.set(k, v); },
        end(c) { this.headersSent = true; listo(new Response(estado === 304 ? null : c ?? null, { status: estado, headers: salida })); },
        destroy() { listo(new Response(null, { status: 500 })); },
      };
      this.app.manejar(q, s);
    });
    if (request.method === 'POST') await this.programar();
    return respuesta;
  }

  // En vez de relojes encendidos todo el tiempo: una alarma para el próximo reintento o, como mucho, en una hora.
  // El seguimiento va cada hora porque cada consulta gasta del cupo gratis y los proveedores de hoy son simulados.
  async programar() {
    const ahora = Date.now(), tarea = this.app.b.uno('SELECT MIN(proximo) p FROM tareas').p;
    const siguiente = Math.max(ahora + 2000, Math.min(tarea ?? Infinity, ahora + HORA));
    const puesta = await this.ctx.storage.getAlarm();
    if (puesta == null || puesta <= ahora || siguiente < puesta) await this.ctx.storage.setAlarm(siguiente);
  }

  async alarm() {
    const { pedidos, catalogo } = this.app;
    for (const [nombre, hacer] of [['tareas', () => pedidos.procesar()], ['seguimiento', () => pedidos.sincronizar()], ['tiempos', () => pedidos.revisarTiempos()],
      ['catalogo', async () => { if (Date.now() - this.catalogoVisto > HORA) { this.catalogoVisto = Date.now(); if ((await catalogo.sincronizar()).cambios) this.app.vitrina.invalidar(); } }]]) {
      try { await hacer(); } catch (e) { console.error(nombre, e.stack); }
    }
    await this.programar();
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      if (Number(request.headers.get('content-length')) > 32768) return Response.json({ error: 'MUY_GRANDE' }, { status: 413 });
      return env.TIENDA.getByName('principal').fetch(request);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return Response.json({ error: 'NO_PERMITIDO' }, { status: 405 });
    // Las direcciones de la app (no son archivos) devuelven la portada; las desconocidas, además, 404
    const pagina = await env.ASSETS.fetch(new URL(url.pathname === '/panel' ? '/panel' : '/', url));
    return PAGINAS.test(url.pathname) ? pagina : new Response(pagina.body, { status: 404, headers: pagina.headers });
  },
};
