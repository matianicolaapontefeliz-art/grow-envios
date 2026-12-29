// El buscador con sugerencias. Está en todas las pantallas.
import { h, icono } from '/comun.js';
import { E, t, ir, leer, guardar, traer, dinero } from '/base.js';

export function buscador() {
  const actual = location.pathname === '/buscar' ? new URLSearchParams(location.search).get('q') || '' : '';
  const caja = h('div.sugerencias', { id: 'sugerencias', hidden: true });
  const campo = h('input', { type: 'search', value: actual, placeholder: t('buscarPon'), 'aria-label': t('buscarPon'), 'aria-controls': 'sugerencias', autocomplete: 'off', enterkeyhint: 'search', maxlength: '60' });
  const cerrar = () => { caja.hidden = true; clearTimeout(reloj); turno++; };
  let reloj, turno = 0;
  const buscarYa = q => {
    q = q.trim(); if (!q) return campo.focus();
    guardar('busquedas', [q, ...leer('busquedas', []).filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 6));
    cerrar(); campo.blur(); ir('/buscar?q=' + encodeURIComponent(q));
  };
  const opcion = (dibujo, texto, accion, extra) => h('button.sugerencia', { type: 'button', onclick: accion }, typeof dibujo === 'string' ? icono(dibujo, 20) : dibujo, h('span', texto), extra && h('small', extra));
  const ver = (...hijos) => { caja.replaceChildren(...hijos.flat(2).filter(Boolean)); caja.hidden = false; };
  const abrir = ruta => { cerrar(); ir(ruta); };
  const mostrar = () => {
    const q = campo.value.trim(), mio = ++turno; clearTimeout(reloj);
    if (q.length < 2) {
      const antes = leer('busquedas', []);
      return ver(antes.length ? [h('p.gris', t('recientes')), antes.map(x => opcion('reloj', x, () => buscarYa(x))), h('button.sugerencia.borrar', { type: 'button', onclick: () => { guardar('busquedas', []); mostrar(); } }, t('borrarHist'))]
        : [h('p.gris', t('categorias')), E.tienda.categorias.slice(0, 6).map(c => opcion('todo', c.nombre, () => abrir('/c/' + c.id)))]);
    }
    const siempre = opcion('buscar', t('buscarEsto', { q: q.slice(0, 30) }), () => buscarYa(q));
    if (caja.hidden) ver(siempre);
    reloj = setTimeout(async () => { // se espera a que deje de escribir
      try {
        const r = await traer('sugerir', { q }); if (mio !== turno || caja.contains(document.activeElement)) return; // si ya está eligiendo, la lista no cambia debajo
        ver(r.corregida && opcion('buscar', r.corregida, () => buscarYa(r.corregida)), r.lugares.map(l => opcion('todo', l.nombre, () => abrir(`/c/${l.cat}/${l.sub}`))),
          r.productos.map(p => opcion(h('img', { src: p.foto + '-c.webp', alt: '', width: 40, height: 40 }), p.nombre, () => abrir('/p/' + p.id), dinero(p.desde))), siempre);
      } catch { if (mio === turno) ver(siempre); }
    }, 180);
  };
  const forma = h('form.busca', { role: 'search', onsubmit: e => { e.preventDefault(); buscarYa(campo.value); } }, h('label.buscador', icono('buscar'), campo), caja);
  campo.addEventListener('focus', mostrar); campo.addEventListener('input', mostrar);
  caja.addEventListener('mousedown', e => e.preventDefault()); // así el toque no quita el foco antes de tiempo
  forma.addEventListener('focusout', e => { if (!forma.contains(e.relatedTarget)) cerrar(); });
  forma.addEventListener('keydown', e => { // flechas para recorrer las sugerencias
    if (e.key === 'Escape') { cerrar(); campo.focus(); caja.hidden = true; return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' || caja.hidden) return;
    const l = [campo, ...caja.querySelectorAll('button')], k = l.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1);
    e.preventDefault(); const quien = l[(k + l.length) % l.length]; if (quien !== campo) quien.focus(); else { campo.focus(); }
  });
  return forma;
}
