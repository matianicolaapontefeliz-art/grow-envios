// EL BUSCADOR. Entiende plurales, sinónimos y errores de escritura, y ordena por lo que mejor coincide.
// Guarda en memoria una lista "palabra → productos"; con 10,000 productos responde en milésimas.
import { palabras, sueltas, raiz, distancia } from './texto.js';
import { nombreCat, nombreSub } from './categorias.js';

// Palabras que en la tienda significan lo mismo
const SINONIMOS = `tenis zapatillas deportivas sneakers championes running
audifonos auriculares cascos headphones earphones headset
bocina altavoz parlante corneta speaker
correa cinturon cinto belt
bolso cartera bolsa handbag bag purse
mochila bulto morral backpack
lentes gafas espejuelos anteojos sunglasses
bufanda panuelo chal pashmina scarf
gorra cachucha cap
medias calcetines calcetas socks
sarten paila satren pan
olla caldero cacerola cazuela pot
taza tazon mug
vaso termo cup
plato vajilla plate dinnerware
licuadora batidora blender
cojin almohada almohadon pillow cushion
colchoneta esterilla mat
mancuerna pesa dumbbell weights
carpa tienda campana tent
peluche teddy plush
pantuflas chinelas chancletas slippers
sandalias chancletas sandals
maleta valija equipaje suitcase luggage
celular telefono movil phone
computadora laptop portatil ordenador notebook
destornillador desarmador screwdriver
papelera zafacon basura basurero
butaca silla sillon asiento chair
taburete banqueta banco stool
maceta matero tiesto planter
lampara luz lampareta lamp light
espejo mirror
reloj clock
toalla towel
juguete toy
perro dog
gato cat
cama bed
rascador scratcher
jaula transportadora crate carrier
cuchillo knife
cubiertos tenedor cuchara cutlery
envase tupper recipiente container
cargador charger
funda estuche forro case sleeve
soporte base holder stand
martillo hammer
escalera ladder
manguera hose
joyero alhajero jewelry
peine cepillo comb
plancha alisador
organizador organizer
negro negra black
blanco blanca white
azul blue
rojo roja red
verde green
amarillo amarilla yellow
rosado rosada rosa pink
gris grey gray
morado morada purple violeta`.split('\n').map(l => l.split(' '));

export function crearBuscador({ catalogo }) {
  let indice = null, version = -1;
  const grupo = new Map(); // palabra → palabras hermanas
  const dicho = new Map(); // forma común → cómo se escribe de verdad (para decir «Mostrando resultados de…»)
  for (const l of SINONIMOS) { const rs = l.map(raiz); l.forEach((p, k) => { if (!dicho.has(rs[k])) dicho.set(rs[k], p); grupo.set(rs[k], [...new Set([...(grupo.get(rs[k]) || []), ...rs])]); }); }

  function armar() {
    const palabra = new Map();
    const sumar = (p, k, peso) => { let m = palabra.get(p); if (!m) palabra.set(p, m = new Map()); if ((m.get(k) || 0) < peso) m.set(k, peso); };
    for (const [id, { x, variantes }] of catalogo.todo()) {
      for (const nombre of [x.nombre, x.nombre_en]) {
        for (const s of sueltas(nombre)) { const r = raiz(s); if (r && !dicho.has(r)) dicho.set(r, s); }
        palabras(nombre).forEach((p, j) => sumar(p, id, j ? 10 : 14)); // la primera palabra dice qué es
      }
      for (const i of [0, 1]) { for (const p of palabras(nombreSub(x.cat, x.sub, i))) sumar(p, id, 5); for (const p of palabras(nombreCat(x.cat, i))) sumar(p, id, 3); }
      for (const v of variantes) for (const p of palabras(v.nombre)) sumar(p, id, 4);
      for (const p of palabras(x.texto)) sumar(p, id, 1);
    }
    version = catalogo.version(); indice = { palabra, lista: [...palabra.keys()], conocidas: [...new Set([...palabra.keys(), ...grupo.keys()])] };
  }

  // Todas las formas en que una palabra buscada puede aparecer, con cuánto vale cada una
  function formas(p, ultima) {
    const { palabra, lista, conocidas } = indice, m = new Map(), poner = (x, v) => { if (palabra.has(x) && (m.get(x) || 0) < v) m.set(x, v); };
    const familia = (x, v) => { poner(x, v); for (const y of grupo.get(x) || []) if (y !== x) poner(y, v * 0.8); };
    familia(p, 1);
    if (p.length >= 3 && (ultima || !m.size)) for (const x of lista) if (x !== p && x.startsWith(p)) poner(x, 0.6);
    if (m.size) return { m };
    if (p.length >= 3) for (const x of grupo.keys()) if (x.startsWith(p)) familia(x, 0.6);
    if (m.size || p.length < 4) return { m };
    // Nada coincide: se busca la palabra conocida más parecida
    const tope = p.length >= 7 ? 2 : 1; let mejor = tope + 1, cerca = [];
    for (const x of conocidas) { if (x[0] !== p[0] && p.length < 5) continue; const d = distancia(p, x, Math.min(tope, mejor)); if (d < mejor) { mejor = d; cerca = [x]; } else if (d === mejor && d <= tope) cerca.push(x); }
    for (const x of cerca) familia(x, 0.5);
    return { m, corregida: m.size ? dicho.get(cerca[0]) || cerca[0] : null };
  }

  return {
    // Devuelve { puntos: Map(id → puntos), corregida: texto o null, todas: si aparecen todas las palabras }
    buscar(q, alguna = false) {
      if (!indice || version !== catalogo.version()) armar();
      const ps = [...new Set(palabras(q))]; if (!ps.length) return { puntos: new Map(), corregida: null };
      const dichas = []; let corregida = false, puntos = null; const suma = new Map();
      ps.forEach((p, j) => {
        const f = formas(p, j === ps.length - 1), aqui = new Map();
        if (f.corregida) { corregida = true; dichas.push(f.corregida); } else dichas.push(sueltas(q).find(s => raiz(s) === p) || p);
        for (const [x, v] of f.m) for (const [id, peso] of indice.palabra.get(x)) if ((aqui.get(id) || 0) < peso * v) aqui.set(id, peso * v);
        // Si hay productos que se llaman así, no cuentan los que solo lo mencionan de pasada
        const mejor = Math.max(0, ...aqui.values()); for (const [id, v] of aqui) if (v < mejor * 0.25) aqui.delete(id);
        for (const [id, v] of aqui) suma.set(id, (suma.get(id) || 0) + v);
        puntos = puntos ? new Map([...puntos].filter(([id]) => aqui.has(id)).map(([id, v]) => [id, v + aqui.get(id)])) : aqui;
      });
      if (alguna) puntos = suma;
      // Lo que solo se menciona de pasada en la descripción no compite con lo que sí es lo buscado
      const tope = Math.max(0, ...puntos.values()); for (const [id, v] of puntos) if (v < tope * 0.25) puntos.delete(id);
      return { puntos, corregida: corregida && puntos.size ? dichas.join(' ') : null };
    },
  };
}
