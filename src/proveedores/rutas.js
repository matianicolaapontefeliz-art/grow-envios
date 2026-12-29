import { Fallo } from '../fallo.js';

export const rutasProveedores = ({ b, prov, catalogo, vitrina, pedidos, panel, registrar }) => [
  { ruta: 'GET /api/panel/proveedores', quien: 'd', f: () => panel.proveedores() },
  { ruta: 'POST /api/panel/proveedores/([a-z]+)', quien: 'd', f: async ({ d, k }) => {
    const c = prov.dar(k); if (!c) throw new Fallo(404, 'NO_EXISTE');
    if (typeof d.activo === 'boolean') { b.hacer('UPDATE proveedores SET activo=? WHERE id=?', d.activo ? 1 : 0, k); registrar('dueño', 'proveedor', `${c.nombre}: ${d.activo ? 'activado' : 'pausado'}`); }
    if (['bien', 'caido', 'corte'].includes(d.modo) && c.simular) { c.simular.modo(d.modo); registrar('dueño', 'demo', `${c.nombre}: modo ${d.modo}`); }
    await catalogo.sincronizar(); vitrina.refrescar(); return {};
  } },
  { ruta: 'POST /api/panel/demo/avanzar', quien: 'd', f: async () => { for (const q of b.todos("SELECT * FROM paquetes WHERE estado IN ('confirmado','enviado','en_pais','aduana','reparto')")) prov.dar(q.proveedor).simular?.avanzar(`GE-${q.pedido}-${q.id}`); await pedidos.sincronizar(); return {}; } },
];
