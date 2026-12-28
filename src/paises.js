// Reglas por país. Cada dato dice de dónde sale y qué debe confirmar un profesional.
// verificado:false => no se puede encender desde el panel.
import { Fallo, texto } from './fallo.js';

const lista = t => t.split('|');
const ESTADOS_US = lista('AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY');
const PROV_ES = lista('Álava|Albacete|Alicante|Almería|Ávila|Badajoz|Illes Balears|Barcelona|Burgos|Cáceres|Cádiz|Castellón|Ciudad Real|Córdoba|A Coruña|Cuenca|Girona|Granada|Guadalajara|Gipuzkoa|Huelva|Huesca|Jaén|León|Lleida|La Rioja|Lugo|Madrid|Málaga|Murcia|Navarra|Ourense|Asturias|Palencia|Las Palmas|Pontevedra|Salamanca|Santa Cruz de Tenerife|Cantabria|Segovia|Sevilla|Soria|Tarragona|Teruel|Toledo|Valencia|Valladolid|Bizkaia|Zamora|Zaragoza|Ceuta|Melilla');
const PROV_DO = lista('Azua|Bahoruco|Barahona|Dajabón|Distrito Nacional|Duarte|El Seibo|Elías Piña|Espaillat|Hato Mayor|Hermanas Mirabal|Independencia|La Altagracia|La Romana|La Vega|María Trinidad Sánchez|Monseñor Nouel|Monte Cristi|Monte Plata|Pedernales|Peravia|Puerto Plata|Samaná|San Cristóbal|San José de Ocoa|San Juan|San Pedro de Macorís|Sánchez Ramírez|Santiago|Santiago Rodríguez|Santo Domingo|Valverde');
const SIEMPRE = ['armas', 'medicinas', 'falsificado', 'tabaco', 'alcohol', 'alimentos', 'plantas'];
const UE = ['ES'];
const mal = campo => { throw new Fallo(400, 'CAMPO', { campo }); };

// Cédula dominicana: 11 dígitos con dígito verificador. RNC: 9 dígitos. Pasaporte: letras y números.
export function documentoRD(v) {
  const t = String(v || '').toUpperCase().replace(/[\s-]/g, '');
  if (/^\d{11}$/.test(t)) { let s = 0; for (let i = 0; i < 10; i++) { const n = t[i] * (i % 2 ? 2 : 1); s += n > 9 ? n - 9 : n; } return (10 - s % 10) % 10 === +t[10] ? t : null; }
  return /^\d{9}$/.test(t) || /^[A-Z]{1,3}\d{6,9}$/.test(t) ? t : null;
}

export const PAISES = {
  DO: {
    nombre: 'República Dominicana', nombre_en: 'Dominican Republic', idioma: 'es', moneda: 'DOP', local: 'es-DO', prefijo: '+1', verificado: true, redondeo: 500,
    cambio: 60, // EJEMPLO
    impuesto: { nombre: 'ITBIS', tasa: 0.18, incluido: true },
    tope: { usd: 20000, porque: 'Arriba de US$200 FOB Aduanas cobra según el tipo de producto y esa tabla no está cargada.' },
    // US$0.25 por kilo o fracción
    aduana: ({ origen, gramos }) => origen === 'DO' ? 0 : Math.ceil(gramos / 1000) * 25,
    aduanaTexto: 'Tasa de Aduanas de US$0.25 por kilo en paquetes de hasta US$200.',
    prohibidos: [...SIEMPRE, 'radio'], permiso: [],
    devolucion: 15,
    campos: [['nombre'], ['telefono', 'tel'], ['documento'], ['calle'], ['ciudad'], ['provincia', 'lista', PROV_DO], ['referencia', 'opcional']],
    telefono: t => { const n = t.replace(/^1(?=\d{10}$)/, ''); return /^8[024]9\d{7}$/.test(n) && '+1' + n; },
    direccion(d) { return { documento: documentoRD(d.documento) || mal('documento'), provincia: PROV_DO.includes(d.provincia) ? d.provincia : mal('provincia') }; },
    revisar: [
      'Si el ITBIS del 18% se cobra también en paquetes de menos de US$200: Aduanas habla de exención en compras personales y DGII respondió que esa exención no quita el ITBIS. Por prudencia la demo lo cobra.',
      'Si una venta por dropshipping cuenta como "compra personal" del cliente. Ninguna página oficial lo dice.',
      'Compras repetidas del mismo cliente en 30 días: Aduanas puede verlas como una sola compra dividida.',
      'El cliente debe estar en el Registro Único Aduanero (RUA) o el paquete queda retenido.',
    ],
    fuentes: [['Aduanas: preguntas frecuentes', 'https://www.aduanas.gob.do/preguntas-frecuentes/'], ['DGII: ITBIS', 'https://dgii.gov.do/cicloContribuyente/obligacionesTributarias/principalesImpuestos/Paginas/itbis.aspx'], ['DGII: compras por internet', 'https://ayuda.dgii.gov.do/conversations/discusiones/compras-por-internet/5f3c17c08cd858ce87a835f0']],
  },
  US: {
    nombre: 'Estados Unidos', nombre_en: 'United States', idioma: 'en', moneda: 'USD', local: 'en-US', prefijo: '+1', verificado: true, redondeo: 5,
    cambio: 1,
    impuesto: { nombre: 'Sales tax', tasa: 0, incluido: false },
    tope: { usd: 250000, porque: 'Arriba de US$2,500 hace falta una entrada formal de aduana.' },
    // Ya no hay exención de US$800. 45% es un estimado mío, NO una tasa oficial.
    aduana: ({ origen, valorUsd }) => origen === 'US' ? 0 : Math.ceil(valorUsd * 0.45),
    aduanaTexto: 'La exención de US$800 está suspendida: todo paquete de fuera paga. Se aparta un 45% estimado, que puede quedarse corto en algunos productos.',
    prohibidos: SIEMPRE, permiso: ['juguete'],
    devolucion: 15,
    campos: [['nombre'], ['telefono', 'tel'], ['calle'], ['apto', 'opcional'], ['ciudad'], ['estado', 'lista', ESTADOS_US], ['postal']],
    telefono: t => { const n = t.replace(/^1(?=\d{10}$)/, ''); return /^[2-9]\d{2}[2-9]\d{6}$/.test(n) && '+1' + n; },
    direccion(d) { return { estado: ESTADOS_US.includes(d.estado) ? d.estado : mal('estado'), postal: /^\d{5}(-\d{4})?$/.test(d.postal || '') ? d.postal : mal('postal') }; },
    revisar: [
      'El arancel real de cada producto por su código HTS y país de origen. El 45% de la demo es un estimado mío, no oficial, y para algunos productos de China puede ser mayor.',
      'En qué estados debes cobrar sales tax. Depende de cuánto vendes en cada uno; la demo cobra 0%.',
      'Juguetes y artículos para niños: certificados de seguridad antes de vender.',
    ],
    fuentes: [['CBP: preguntas sobre compras en línea', 'https://www.cbp.gov/trade/basic-import-export/e-commerce/faqs'], ['Streamlined Sales Tax: vendedores remotos', 'https://www.streamlinedsalestax.org/for-businesses/remote-seller-faqs/remote-seller-state-guidance']],
  },
  ES: {
    nombre: 'España', nombre_en: 'Spain', idioma: 'es', moneda: 'EUR', local: 'es-ES', prefijo: '+34', verificado: true, redondeo: 5,
    cambio: 0.87, // EJEMPLO
    impuesto: { nombre: 'IVA', tasa: 0.21, incluido: true },
    tope: { local: 15000, porque: 'Arriba de €150 el arancel depende del tipo de producto y esa tabla no está cargada.' },
    // €3 por tipo de producto, sin importar la cantidad
    aduana: ({ origen, tipos, cambio }) => UE.includes(origen) ? 0 : Math.ceil(tipos * 300 / cambio),
    aduanaTexto: '€3 por cada tipo de producto que venga de fuera de la Unión Europea, hasta €150.',
    prohibidos: SIEMPRE, permiso: ['juguete', 'electrico'],
    devolucion: 15,
    campos: [['nombre'], ['telefono', 'tel'], ['calle'], ['apto', 'opcional'], ['postal'], ['ciudad']],
    telefono: t => { const n = t.replace(/^(00)?34(?=\d{9}$)/, ''); return /^[6789]\d{8}$/.test(n) && '+34' + n; },
    direccion(d) {
      const p = String(d.postal || ''), i = /^\d{5}$/.test(p) ? +p.slice(0, 2) : 0;
      if (i < 1 || i > 52) mal('postal');
      if ([35, 38, 51, 52].includes(i)) throw new Fallo(400, 'ZONA_NO_CUBIERTA'); // Canarias, Ceuta y Melilla: otro impuesto
      return { postal: p, provincia: PROV_ES[i - 1] };
    },
    revisar: [
      'Registro IVA de importación (IOSS): si no tienes empresa en la Unión Europea necesitas un intermediario.',
      'Si los €3 entran en la base del IVA y cómo se cuentan los tipos de producto.',
      'La posible tasa de gestión de €2 por artículo: solo la encontré en fuentes no oficiales, no se cobra en la demo.',
      'Juguetes y eléctricos: marcado CE y responsable dentro de la Unión Europea.',
      'Canarias, Ceuta y Melilla quedan apagadas porque usan otro impuesto.',
      'Derecho de arrepentimiento de la Unión Europea (14 días): revisar plazos, reembolso del envío y el texto de devoluciones.',
    ],
    fuentes: [['Comisión Europea: €3 por paquete', 'https://commission.europa.eu/news-and-media/news/ensuring-fairness-and-safety-eur3-customs-duty-low-value-parcels-2026-06-29_en'], ['Agencia Tributaria: tipos de IVA', 'https://sede.agenciatributaria.gob.es/Sede/iva/calculo-iva-repercutido-clientes/tipos-impositivos-iva.html'], ['Comisión Europea: guía de ventanilla única', 'https://vat-one-stop-shop.ec.europa.eu/document/download/55f4ec9d-83e6-4942-9e8d-11d44c243087_en?filename=OSS+Guidelines_revised_1Jan2027_0.pdf']],
  },
  ...Object.fromEntries([['MX', 'México', 'Mexico', 'es', 'MXN'], ['CO', 'Colombia', 'Colombia', 'es', 'COP'], ['PR', 'Puerto Rico', 'Puerto Rico', 'es', 'USD'], ['CL', 'Chile', 'Chile', 'es', 'CLP'], ['CA', 'Canadá', 'Canada', 'en', 'CAD'], ['GB', 'Reino Unido', 'United Kingdom', 'en', 'GBP'], ['FR', 'Francia', 'France', 'fr', 'EUR'], ['IT', 'Italia', 'Italy', 'it', 'EUR'], ['DE', 'Alemania', 'Germany', 'de', 'EUR']]
    .map(([c, nombre, nombre_en, idioma, moneda]) => [c, { nombre, nombre_en, idioma, moneda, verificado: false, cambio: 1, revisar: ['Impuestos, aduana, productos prohibidos y formato de dirección sin verificar.'], fuentes: [] }])),
};

export function limpiarDireccion(codigo, d) {
  if (!d || typeof d !== 'object') mal('nombre');
  const p = PAISES[codigo], telefono = p.telefono(String(d.telefono || '').replace(/\D/g, '')) || mal('telefono');
  return { nombre: texto(d.nombre, 80, 3, 'nombre'), telefono, calle: texto(d.calle, 120, 5, 'calle'), apto: d.apto ? texto(d.apto, 40, 0, 'apto') : '', ciudad: texto(d.ciudad, 60, 2, 'ciudad'), referencia: d.referencia ? texto(d.referencia, 120, 0, 'referencia') : '', ...p.direccion(d) };
}

export function crearPaises(b, registrar) {
  for (const [c, p] of Object.entries(PAISES)) b.hacer('INSERT OR IGNORE INTO paises VALUES(?,?,?,?)', c, p.verificado ? 1 : 0, p.cambio, 60);
  const leer = c => { const f = Object.hasOwn(PAISES, c) && b.uno('SELECT * FROM paises WHERE codigo=?', c); return f && { ...PAISES[c], codigo: c, activo: !!f.activo, cambio: f.cambio, ganancia: f.ganancia }; };
  return {
    leer,
    activo(c) { const p = leer(String(c)); if (!p || !p.activo) throw new Fallo(409, 'PAIS_APAGADO'); return p; },
    todos: () => Object.keys(PAISES).map(leer),
    cambiar(c, d, quien) {
      const p = leer(c); if (!p) throw new Fallo(404, 'NO_EXISTE');
      const activo = d.activo ?? p.activo, cambio = d.cambio ?? p.cambio, ganancia = d.ganancia ?? p.ganancia;
      if (typeof activo !== 'boolean' || !(cambio > 0 && cambio < 1e6) || !Number.isInteger(ganancia) || ganancia < 0 || ganancia > 500) throw new Fallo(400, 'CAMPO', { campo: 'pais' });
      if (activo && !p.verificado) throw new Fallo(409, 'PAIS_SIN_VERIFICAR');
      b.hacer('UPDATE paises SET activo=?,cambio=?,ganancia=? WHERE codigo=?', activo ? 1 : 0, cambio, ganancia, c);
      registrar(quien, 'pais', `${c}: ${p.activo ? 'encendido' : 'apagado'}→${activo ? 'encendido' : 'apagado'}, cambio ${p.cambio}→${cambio}, ganancia ${p.ganancia}%→${ganancia}%`);
    },
  };
}
