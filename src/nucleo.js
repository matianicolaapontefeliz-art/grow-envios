// Arma todas las piezas. La app web, las pruebas y la simulación usan exactamente esto.
import { crearCripto } from './cripto.js';
import { abrirBase } from './base.js';
import { crearRegistro } from './registro.js';
import { crearPaises } from './paises.js';
import { crearProveedores } from './proveedores/index.js';
import { pagosSimulados } from './pagos/simulado.js';
import { crearCatalogo } from './catalogo.js';
import { crearPrecios } from './precio.js';
import { crearAvisos } from './avisos.js';
import { crearPedidos } from './pedidos.js';
import { crearRespaldos } from './respaldos.js';
import { crearPanel } from './panel.js';

export function crearNucleo(cfg) {
  const cripto = crearCripto(cfg), b = abrirBase(cfg.base), registro = crearRegistro(b, cripto, cfg), registrar = registro.anotar;
  const paises = crearPaises(b, registrar), prov = crearProveedores(b, cfg), catalogo = crearCatalogo(b, prov), pagos = pagosSimulados(b, cfg);
  const precios = crearPrecios({ cfg, b, catalogo, prov, paises }), avisar = crearAvisos({ cfg, b, cripto });
  const pedidos = crearPedidos({ cfg, b, cripto, prov, pagos, paises, precios, avisar, registrar });
  const respaldos = crearRespaldos(b, cripto, cfg), panel = crearPanel({ b, prov, paises, precios, pedidos, catalogo, registro, respaldos, cripto });
  return { cfg, cripto, b, registro, registrar, paises, prov, catalogo, pagos, precios, pedidos, respaldos, panel };
}
