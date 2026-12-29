// Arma todas las piezas. La app web, las pruebas y la simulación usan exactamente esto.
import { crearCripto } from './cripto.js';
import { crearRegistro } from './registro.js';
import { crearPaises } from './paises.js';
import { crearProveedores } from './proveedores/index.js';
import { pagosSimulados } from './pagos/simulado.js';
import { crearCatalogo } from './catalogo/catalogo.js';
import { crearOfertas } from './catalogo/ofertas.js';
import { crearVitrina } from './catalogo/vitrina.js';
import { crearBuscador } from './catalogo/buscador.js';
import { crearOpiniones } from './catalogo/opiniones.js';
import { crearEstante } from './catalogo/estante.js';
import { crearPrecios } from './carrito/precio.js';
import { crearCuentas } from './usuarios/cuentas.js';
import { crearAvisos } from './pedidos/avisos.js';
import { crearPedidos } from './pedidos/pedidos.js';
import { crearPanel } from './panel/panel.js';

export function crearNucleo(cfg) {
  const n = { cfg };
  // Cada pieza recibe las que ya están listas; el orden importa
  const poner = (nombre, pieza) => { n[nombre] = pieza; };
  poner('cripto', crearCripto(cfg));
  poner('b', cfg.plataforma.abrirBase(cfg.base));
  poner('registro', crearRegistro(n.b, n.cripto, cfg));
  poner('registrar', n.registro.anotar);
  poner('paises', crearPaises(n.b, n.registrar));
  poner('prov', crearProveedores(n.b, cfg));
  poner('pagos', pagosSimulados(n.b, cfg));
  poner('catalogo', crearCatalogo(n.b, n.prov, cfg));
  poner('ofertas', crearOfertas(n));
  poner('precios', crearPrecios(n));
  poner('vitrina', crearVitrina(n));
  poner('buscador', crearBuscador(n));
  poner('opiniones', crearOpiniones(n));
  poner('estante', crearEstante(n));
  poner('cuentas', crearCuentas(n));
  poner('avisar', crearAvisos(n));
  poner('pedidos', crearPedidos(n));
  poner('respaldos', cfg.plataforma.crearRespaldos(n.b, n.cripto, cfg));
  poner('panel', crearPanel(n));
  return n;
}
