// Lleva las palabras a una forma común para poder compararlas: sin acentos, sin plural y escritas "como suenan".
// Así «tennis» y «tenis», «lámparas» y «lampara», o «sapatos» y «zapatos» son lo mismo.
export const llano = t => String(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const VACIAS = new Set('de del la las el los un una unos unas para con sin y o en a al por que the for with and of to in an'.split(' '));

export function raiz(palabra) {
  let x = llano(palabra).replace(/[^a-z0-9]/g, '');
  if (/\d/.test(x)) return x; // medidas y modelos: tal cual
  const entera = x;
  x = x.replace(/ch/g, '1').replace(/qu(?=[ei])/g, 'k').replace(/c(?=[ei])/g, 's').replace(/[cq]/g, 'k').replace(/z/g, 's').replace(/v/g, 'b').replace(/h/g, '').replace(/1/g, 'ch').replace(/(.)\1+/g, '$1');
  if (x.length > 3) x = x.replace(/s$/, '');
  if (x.length > 3) x = x.replace(/e$/, '');
  return x.length > 1 ? x : entera; // «zzzz» no se convierte en una «s»
}
export const sueltas = t => llano(t).split(/[^a-z0-9]+/).filter(Boolean);
export const palabras = t => sueltas(t).filter(x => !VACIAS.has(x)).map(raiz).filter(Boolean);

// Cuántas letras hay que cambiar para ir de una palabra a otra (cambiar dos vecinas de lugar cuenta como una)
export function distancia(a, b, tope) {
  if (Math.abs(a.length - b.length) > tope) return tope + 1;
  let antes2 = null, antes = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const fila = [i]; let menor = i;
    for (let j = 1; j <= b.length; j++) {
      const igual = a[i - 1] === b[j - 1] ? 0 : 1; let v = Math.min(antes[j] + 1, fila[j - 1] + 1, antes[j - 1] + igual);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, antes2[j - 2] + 1);
      fila.push(v); if (v < menor) menor = v;
    }
    if (menor > tope) return tope + 1;
    antes2 = antes; antes = fila;
  }
  return antes[b.length];
}
