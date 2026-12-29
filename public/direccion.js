// Los campos de una dirección según el país. Los usan el pago y la libreta de direcciones.
import { h } from '/comun.js';
import { E, t } from '/base.js';

const AUTO = { nombre: 'name', telefono: 'tel-national', calle: 'address-line1', apto: 'address-line2', ciudad: 'address-level2', provincia: 'address-level1', estado: 'address-level1', postal: 'postal-code' };
const DE_QUIEN = ['nombre', 'telefono', 'documento'];
export function camposDireccion(previa = {}, antes = []) {
  const campo = ([nombre, tipo, lista]) => h('label.campo', t(nombre), tipo === 'lista'
    ? h('select', { name: nombre, required: true, autocomplete: AUTO[nombre] || 'off' }, h('option', { value: '' }, t('elige')), lista.map(x => h('option', { value: x, selected: previa[nombre] === x }, x)))
    : h('input', { name: nombre, type: tipo === 'tel' ? 'tel' : 'text', required: tipo !== 'opcional', value: previa[nombre] || '', autocomplete: AUTO[nombre] || 'off', maxlength: '120', ...(nombre === 'postal' ? { inputmode: 'numeric' } : {}) }));
  const campos = E.tienda.pais.campos;
  return [h('fieldset', h('legend', t('quienRecibe')), antes, campos.filter(c => DE_QUIEN.includes(c[0])).map(campo)),
    h('fieldset', h('legend', `${t('dondeVa')} · ${E.tienda.pais.nombre}`), campos.filter(c => !DE_QUIEN.includes(c[0])).map(campo))];
}
export const dirigida = d => h('address', h('strong', d.nombre), h('span', [d.calle, d.apto].filter(Boolean).join(', ')), h('span', [d.ciudad, d.provincia || d.estado, d.postal].filter(Boolean).join(', ')), h('span', d.telefono));
