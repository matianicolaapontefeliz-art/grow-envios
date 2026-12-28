export class Fallo extends Error { constructor(estado, codigo, datos) { super(codigo); Object.assign(this, { estado, codigo, datos }); } }
export const texto = (v, max, min = 1, nombre = '') => { const t = typeof v === 'string' ? v.trim().replace(/[\u0000-\u001f\u007f]+/g, ' ') : ''; if (t.length < min || t.length > max) throw new Fallo(400, 'CAMPO', { campo: nombre }); return t; };
export const entero = (v, min, max, nombre = '') => { if (!Number.isSafeInteger(v) || v < min || v > max) throw new Fallo(400, 'CAMPO', { campo: nombre }); return v; };
