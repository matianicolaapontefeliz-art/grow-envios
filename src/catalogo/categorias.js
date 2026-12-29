// CÓMO SE ORGANIZA LA TIENDA: categoría > subcategoría > producto. Nunca más de 3 niveles.
// Cada subcategoría: [español, inglés, productos que van ahí, palabras para clasificar los que lleguen nuevos].
import { raiz, palabras } from './texto.js';

export const CATEGORIAS = {
  ropa: { nombre: ['Ropa', 'Clothing'], subs: {
    vestir: [['Vestidos y leggings', 'Dresses & leggings'], '1 2', 'vestido legging camisa blusa pantalon falda camiseta'],
    gorras: [['Gorras y sombreros', 'Caps & hats'], '3 5 7 8', 'gorra sombrero'],
    bufandas: [['Bufandas y gorros', 'Scarves & beanies'], '4 9 10 11 12', 'bufanda gorro panuelo chal guantes'],
    correas: [['Correas', 'Belts'], '13 14 15 16 20', 'correa cinturon'],
    accesorios: [['Lentes y medias', 'Sunglasses & socks'], '6 18 19', 'lentes medias calcetines'] } },
  calzado: { nombre: ['Calzado y bolsos', 'Shoes & bags'], subs: {
    tenis: [['Tenis', 'Sneakers'], '1 2 7 10', 'tenis'],
    sandalias: [['Sandalias', 'Sandals'], '3 11 12', 'sandalia'],
    zapatos: [['Zapatos y botas', 'Shoes & boots'], '4 8 9 18 19', 'zapato bota mocasin flat pantufla alpargata'],
    bolsos: [['Bolsos y carteras', 'Handbags & wallets'], '5 13 14 15 17', 'bolso cartera tote'],
    viaje: [['Mochilas y maletas', 'Backpacks & luggage'], '6 16 20', 'mochila maleta'] } },
  hogar: { nombre: ['Hogar', 'Home'], subs: {
    muebles: [['Muebles', 'Furniture'], '6 14 15 17 19', 'mesa silla butaca taburete banqueta mueble carrito'],
    luz: [['Lámparas', 'Lamps'], '2 7 8', 'lampara'],
    cojines: [['Cojines', 'Cushions'], '1 9 10', 'cojin almohada'],
    deco: [['Decoración', 'Decor'], '3 4 5 11 12 13 20 belleza-6', 'jarron espejo maceta reloj lamina vela cuadro'],
    bano: [['Baño y limpieza', 'Bath & cleaning'], '16 18 ropa-17 belleza-11 belleza-18', 'toalla papelera bano'] } },
  cocina: { nombre: ['Cocina', 'Kitchen'], subs: {
    ollas: [['Ollas y sartenes', 'Pots & pans'], '1 2 13', 'sarten olla caldero'],
    mesa: [['Platos, vasos y cubiertos', 'Plates, glasses & cutlery'], '3 4 6 7 8 9 12', 'vajilla plato vaso taza cubierto'],
    utensilios: [['Utensilios', 'Utensils'], '11 15 17 18 19 20', 'cuchillo rallador espatula tabla molde utensilio'],
    orden: [['Envases y orden', 'Containers & storage'], '5 10', 'envase tapete'],
    electro: [['Electrodomésticos', 'Small appliances'], '14 16', 'licuadora arrocera tostadora cafetera'] } },
  tecnologia: { nombre: ['Tecnología', 'Tech'], subs: {
    audio: [['Audio y micrófonos', 'Audio & microphones'], '1 2 7 8 10 19', 'audifono bocina microfono'],
    carga: [['Cargadores', 'Chargers'], '3 12 20', 'cargador regleta bateria cable'],
    soportes: [['Soportes para celular y cámara', 'Phone & camera mounts'], '5 6 11', 'soporte tripode'],
    computadora: [['Para la computadora', 'For your computer'], '4 13 14 15', 'teclado mouse adaptador monitor'],
    fundas: [['Fundas y estuches', 'Cases & sleeves'], '9 16 17 18', 'funda estuche'] } },
  mascotas: { nombre: ['Mascotas', 'Pets'], subs: {
    camas: [['Camas', 'Beds'], '1 8 9 15 18', 'cama casita'],
    gatos: [['Rascadores y areneros', 'Scratchers & litter'], '2 6 13 14 19', 'rascador arenero torre'],
    paseo: [['Transporte y paseo', 'Carriers & walks'], '4 7 11 12 16 17', 'transportadora jaula collar rampa'],
    comida: [['Comida y agua', 'Food & water'], '3 20', 'plato dispensador bebedero'],
    jugar: [['Juguetes', 'Toys'], '5 10', 'juguete pelota'] } },
  deportes: { nombre: ['Deportes', 'Sports'], subs: {
    yoga: [['Yoga y estiramiento', 'Yoga & stretching'], '1 3 7 9', 'colchoneta yoga rodillo'],
    pesas: [['Pesas y fuerza', 'Weights & strength'], '2 10 13 14 16', 'mancuerna pesa barra'],
    cardio: [['Cardio y agilidad', 'Cardio & agility'], '4 6 12 20', 'cuerda step cono bicicleta'],
    camping: [['Camping', 'Camping'], '5 8 17 18', 'carpa toldo saco camping'],
    bici: [['Accesorios de bicicleta', 'Bike accessories'], '15 19', 'candado'] } },
  juguetes: { nombre: ['Juguetes', 'Toys'], subs: {
    peluches: [['Peluches y muñecas', 'Plush & dolls'], '1 2 3 7 8 9 10 11 12 13', 'peluche muneca titere oso'],
    juegos: [['Juegos y madera', 'Games & wooden toys'], '4 5 6 14 15 deportes-11', 'juego rompecabezas camion instrumento'],
    arte: [['Arte y pizarras', 'Art & boards'], '18 19 20', 'pizarra crayon caballete'],
    cuarto: [['Cuarto de los niños', "Kids' room"], '16 17', 'librero organizador'] } },
  belleza: { nombre: ['Belleza', 'Beauty'], subs: {
    maquillaje: [['Maquillaje', 'Makeup'], '1 2', 'brocha maquillaje'],
    cabello: [['Cabello', 'Hair'], '3 16 17', 'peine plancha secador cepillo'],
    joyeros: [['Joyeros', 'Jewelry boxes'], '5 8 12 13 14 15 19', 'joyero joya'],
    orden: [['Organizadores', 'Organizers'], '4 9 10', 'organizador bandeja'],
    cuidado: [['Cuidado personal', 'Personal care'], '7 20', 'manicura masajeador'] } },
  herramientas: { nombre: ['Herramientas', 'Tools'], subs: {
    brocas: [['Destornilladores y brocas', 'Screwdrivers & bits'], '1 2 5', 'broca destornillador punta'],
    llaves: [['Llaves y conectores', 'Wrenches & fittings'], '7 8 11 15', 'llave conector'],
    mano: [['Herramientas de mano', 'Hand tools'], '3 4 9 10', 'martillo pinza mazo'],
    escaleras: [['Escaleras y soportes', 'Ladders & stands'], '6 12 13', 'escalera banquito'],
    taller: [['Jardín y taller', 'Garden & workshop'], '14 16 17 18 19 20', 'manguera tijera'] } },
};

const LUGAR = new Map(), CLAVES = new Map();
for (const [cat, { subs }] of Object.entries(CATEGORIAS)) for (const [sub, [, ids, claves]] of Object.entries(subs)) {
  for (const x of ids.split(' ')) LUGAR.set(/^\d/.test(x) ? `${cat}-${x}` : x, [cat, sub]);
  for (const p of claves.split(' ')) CLAVES.set(`${cat}:${raiz(p)}`, sub);
}
// Los conocidos tienen su lugar puesto a mano; los nuevos se colocan por la palabra que más dice: la primera que coincida
export function clasificar(id, cat, nombre) {
  if (LUGAR.has(id)) return LUGAR.get(id);
  const c = CATEGORIAS[cat] ? cat : 'hogar', p = palabras(nombre).find(x => CLAVES.has(`${c}:${x}`));
  return [c, p ? CLAVES.get(`${c}:${p}`) : Object.keys(CATEGORIAS[c].subs)[0]];
}
export const nombreCat = (cat, i) => CATEGORIAS[cat]?.nombre[i] || cat;
export const nombreSub = (cat, sub, i) => CATEGORIAS[cat]?.subs[sub]?.[0][i] || sub;
