export const rutasCarrito = ({ precios }) => [
  { ruta: 'POST /api/cotizar', f: ({ d }) => ({ ...precios.cotizar(d.pais, d.lineas, { rapida: d.entrega === 'rapida' }).publico, ...(d.entregas ? { entregas: precios.entregas(d.pais, d.lineas) } : {}) }) },
];
