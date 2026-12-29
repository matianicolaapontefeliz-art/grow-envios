// Arma todas las piezas. La app web, las pruebas y la simulación usan exactamente esto.
import { crearCripto } from './cripto.js';
import { crearRegistro } from './registro.js';
import { crearPaises } from './paises.js';
import { crearProveedores } from './proveedores/index.js';
import { pagosSimulados } from './pagos/simulado.js';
import { crearCatalogo } from './catalogo.js';
import { crearPrecios } from './precio.js';
import { crearAvisos } from './avisos.js';
import { crearPedidos } from './pedidos.js';
import { crearPanel } from './panel.js';
import { crearOfertas } from './ofertas.js';
import { crearVitrina } from './vitrina.js';

export function crearNucleo(cfg) {
  const cripto = crearCripto(cfg), b = cfg.plataforma.abrirBase(cfg.base), registro = crearRegistro(b, cripto, cfg), registrar = registro.anotar;
  const paises = crearPaises(b, registrar), prov = crearProveedores(b, cfg), catalogo = crearCatalogo(b, prov, cfg), pagos = pagosSimulados(b, cfg);
  const ofertas = crearOfertas({ cfg, b });
  const precios = crearPrecios({ cfg, b, catalogo, prov, paises, ofertas }), avisar = crearAvisos({ cfg, b, cripto });
  const pedidos = crearPedidos({ cfg, b, cripto, prov, pagos, paises, precios, avisar, registrar, ofertas });
  const vitrina = crearVitrina({ cfg, b, catalogo, paises, precios, ofertas });
  const respaldos = cfg.plataforma.crearRespaldos(b, cripto, cfg), panel = crearPanel({ b, prov, paises, precios, pedidos, catalogo, registro, respaldos, cripto, ofertas, vitrina });
  return { cfg, cripto, b, registro, registrar, paises, prov, catalogo, pagos, precios, pedidos, respaldos, panel, ofertas, vitrina };
}
