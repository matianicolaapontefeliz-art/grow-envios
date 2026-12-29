// Datos de cada producto que sirven de filtro. Se sacan de su nombre, su descripción y sus opciones.
import { palabras, raiz } from './texto.js';

// clave: [español, inglés, otras formas de escribirlo]
const COLOR = {
  negro: ['Negro', 'Black', 'negra'], blanco: ['Blanco', 'White', 'blanca crema marfil'], gris: ['Gris', 'Gray', 'grey topo'], azul: ['Azul', 'Blue', 'celeste turquesa marino'],
  verde: ['Verde', 'Green', 'oliva lima'], rojo: ['Rojo', 'Red', 'roja vinotinto'], rosado: ['Rosado', 'Pink', 'rosada rosa fucsia'], amarillo: ['Amarillo', 'Yellow', 'amarilla'],
  naranja: ['Naranja', 'Orange', ''], morado: ['Morado', 'Purple', 'morada'], marron: ['Marrón', 'Brown', 'chocolate cobre miel conac carey cerezo'], beige: ['Beige', 'Beige', 'arena lino'],
  plata: ['Plateado', 'Silver', 'plateado plateada plata'], dorado: ['Dorado', 'Gold', 'dorada'], transparente: ['Transparente', 'Clear', ''],
};
const MATERIAL = {
  madera: ['Madera', 'Wood', 'bambu'], acero: ['Acero', 'Steel', 'acero'], vidrio: ['Vidrio', 'Glass', 'cristal'], algodon: ['Algodón', 'Cotton', ''], tela: ['Tela', 'Fabric', 'lona terciopelo lana fieltro viscosa'],
  cuero: ['Cuero', 'Leather', ''], silicona: ['Silicona', 'Silicone', ''], ceramica: ['Cerámica', 'Ceramic', ''], aluminio: ['Aluminio', 'Aluminum', ''], hierro: ['Hierro', 'Iron', ''],
};
const PARA = { gatos: ['Gatos', 'Cats', 'gato gatito'], perros: ['Perros', 'Dogs', 'perro cachorro'] };
export const ATRIBUTOS = { color: COLOR, material: MATERIAL, para: PARA };
const FORMAS = Object.fromEntries(Object.entries(ATRIBUTOS).map(([k, tabla]) => [k, new Map(Object.entries(tabla).flatMap(([v, [, , mas]]) => [v, ...mas.split(' ')].filter(Boolean).map(p => [raiz(p), v])))]));

// Qué filtros tienen sentido en cada categoría (además de precio, oferta y entrega)
export const FILTROS = {
  ropa: ['talla', 'color'], calzado: ['talla', 'color'], hogar: ['color', 'material'], cocina: ['material', 'color'], tecnologia: ['color'],
  mascotas: ['para', 'color'], deportes: ['color'], juguetes: ['material', 'color'], belleza: ['color', 'material'], herramientas: ['material'], '': ['color', 'material'],
};
const TALLA = /^(XS|S|M|L|XL|XXL|\d{2}(\.5)?)$/;

export function atributosDe(x, variantes) {
  const nombre = palabras(x.nombre), opciones = variantes.flatMap(v => palabras(v.nombre)), texto = palabras(x.texto), r = {};
  const sacar = (k, ps) => [...new Set(ps.map(p => FORMAS[k].get(p)).filter(Boolean))];
  r.color = sacar('color', [...nombre, ...opciones]);
  r.material = sacar('material', [...nombre, ...opciones, ...texto]);
  r.para = sacar('para', [...nombre, ...texto]);
  r.talla = x.eje === 'Talla' ? variantes.map(v => v.nombre).filter(n => TALLA.test(n)) : [];
  return r;
}
// Los colores que nombra una opción: «Negro», «Plateado con gris»
export const tonosDe = nombre => [...new Set(palabras(nombre).map(p => FORMAS.color.get(p)).filter(Boolean))];
export const nombreValor = (k, v, i) => ATRIBUTOS[k]?.[v]?.[i] || v;
const LETRAS = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
export const ordenTallas = (a, b) => { const x = LETRAS.indexOf(a), y = LETRAS.indexOf(b); return x < 0 && y < 0 ? a - b : x < 0 ? 1 : y < 0 ? -1 : x - y; };
