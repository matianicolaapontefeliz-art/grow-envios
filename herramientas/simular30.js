import { escenario } from './escenario.js';
const { n, casos, numeros, estados } = await escenario();
for (const c of casos) console.log(`${c.bien ? 'BIEN ' : 'FALLA'}  ${c.nombre}${c.detalle ? `  [${c.detalle}]` : ''}`);
console.log('\nPedidos por estado:', estados.map(e => `${e.estado} ${e.c}`).join(', '));
for (const x of numeros.porPais) console.log(`${x.pais}: cobrado US$${(x.cobrado / 100).toFixed(2)}, ganancia real US$${(x.ganancia / 100).toFixed(2)}`);
console.log(`\n${casos.filter(c => c.bien).length} de ${casos.length} comprobaciones pasaron.`);
n.limpiar(); process.exit(casos.every(c => c.bien) ? 0 : 1);
