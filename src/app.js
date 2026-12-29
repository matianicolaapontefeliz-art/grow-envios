// La app web: junta el núcleo, las rutas de cada módulo y el trabajo en segundo plano.
import { crearNucleo } from './nucleo.js';
import { hashClave, secretoTotp } from './cripto.js';
import { crearLimites, crearWeb } from './web/http.js';
import { rutasCatalogo } from './catalogo/rutas.js';
import { rutasCarrito } from './carrito/rutas.js';
import { rutasPedidos } from './pedidos/rutas.js';
import { rutasPagos } from './pagos/rutas.js';
import { rutasUsuarios } from './usuarios/rutas.js';
import { rutasProveedores } from './proveedores/rutas.js';
import { rutasPanel } from './panel/rutas.js';
import { sembrarOfertas } from './demo.js';

export function crearApp(cfg) {
  const n = crearNucleo(cfg), { b, cripto, pedidos, catalogo, vitrina, registrar, cuentas, respaldos, buscador } = n;
  sembrarOfertas(n);
  const { cuenta, limite } = crearLimites();
  const rutas = [rutasCatalogo, rutasCarrito, rutasPedidos, rutasPagos, rutasUsuarios, rutasProveedores, rutasPanel].flatMap(f => f(n));
  const { srv, manejar } = crearWeb({ cfg, cuentas, limite, rutas, archivos: cfg.plataforma.leerPublicos(), despues: () => pedidos.procesar() });

  // Trabajo en segundo plano: reintentos, seguimiento, atrasos, existencias y copia diaria
  let relojes = [];
  const seguro = f => async () => { try { await f(); } catch (e) { console.error(new Date().toISOString(), e.stack); } };
  const existencias = async () => vitrina.actualizar((await catalogo.sincronizar()).cambiados);
  return {
    ...n, srv, cuenta, manejar, existencias,
    arrancar() {
      relojes = [setInterval(seguro(pedidos.procesar), 2000), setInterval(seguro(pedidos.sincronizar), 30000), setInterval(seguro(async () => { pedidos.revisarTiempos(); await existencias(); respaldos.diaria(); }), 60000)];
      seguro(() => respaldos.diaria())(); setTimeout(seguro(() => buscador.buscar('listo')), 500); // deja listo el buscador antes de que alguien lo use
    },
    parar() { relojes.forEach(clearInterval); },
    ponerClave(clave, secreto = secretoTotp()) {
      b.hacer('INSERT INTO dueno VALUES(1,?,?,0) ON CONFLICT(id) DO UPDATE SET clave=excluded.clave, secreto=excluded.secreto, ultimo=0', hashClave(clave), cripto.cifrar(secreto));
      b.hacer("DELETE FROM sesiones WHERE tipo='d'"); registrar('sistema', 'clave', 'Clave nueva del panel'); return secreto;
    },
    hayDueno: () => !!b.uno('SELECT 1 x FROM dueno'),
  };
}
