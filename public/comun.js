export function h(sel, props, ...hijos) {
  const [etiqueta, ...clases] = sel.split('.'), e = document.createElement(etiqueta || 'div');
  if (clases.length) e.className = clases.join(' ');
  if (props && (props.constructor !== Object)) { hijos.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...hijos.flat(Infinity).filter(x => x != null && x !== false));
  return e;
}
export async function api(ruta, cuerpo) {
  const r = await fetch('/api/' + ruta, cuerpo === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json', 'x-grow-envios': '1' }, body: JSON.stringify(cuerpo) });
  const d = await r.json().catch(() => ({ error: 'FALLO_INTERNO' }));
  if (!r.ok) throw Object.assign(new Error(d.error), { codigo: d.error, datos: d.datos });
  return d;
}
let reloj;
export function nota(t, mal) { const n = document.getElementById('nota'); n.textContent = t; n.className = 'ver' + (mal ? ' mal' : ''); clearTimeout(reloj); reloj = setTimeout(() => { n.className = ''; }, 4000); }
export const fecha = (t, idioma) => new Date(t).toLocaleDateString(idioma === 'en' ? 'en-US' : 'es-DO', { day: 'numeric', month: 'short' });
