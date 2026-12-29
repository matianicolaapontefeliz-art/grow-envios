# Dibuja el logo y el icono de GROW Envíos en SVG, con las medidas exactas del logo original de Marco
# (herramientas/logo-original.png). La letra es Poppins Bold (licencia SIL OFL), convertida en trazos.
# Uso: python herramientas/logo.py Poppins-Bold.ttf   (necesita: pip install fonttools)
import os, sys
from fontTools.misc.transform import Transform
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
f = TTFont(sys.argv[1]); g, letras = f.getGlyphSet(), f.getBestCmap()


def texto(t, tam, x, y, separa):
    pluma = SVGPathPen(g, ntos=lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'))
    for c in t:
        n = letras[ord(c)]; k = tam / f['head'].unitsPerEm
        g[n].draw(TransformPen(pluma, Transform(k, 0, 0, -k, x, y)))
        x += g[n].width * k + separa
    return pluma.getCommands()


NEGRO, VERDE = '#0B0B0B', '#12A150'
marca = (f'<path fill="{NEGRO}" d="M72 268h38a12 12 0 0 1 12 12v66a12 12 0 0 1-12 12H72a12 12 0 0 1-12-12v-66a12 12 0 0 1 12-12z'
         'M156 208h38a12 12 0 0 1 12 12v126a12 12 0 0 1-12 12h-38a12 12 0 0 1-12-12V220a12 12 0 0 1 12-12z'
         'M240 148h38a12 12 0 0 1 12 12v186a12 12 0 0 1-12 12h-38a12 12 0 0 1-12-12V160a12 12 0 0 1 12-12z"/>'
         f'<path fill="none" stroke="{VERDE}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round" d="M66 212 194 84M118 84h76v76"/>')
letra = f'<path fill="{NEGRO}" d="{texto("GROW", 210, 345, 250, -6)}"/><path fill="{VERDE}" d="{texto("ENVÍOS", 78, 354, 343, 26)}"/>'


def svg(nombre, caja, dentro):
    with open(os.path.join(P, nombre), 'w', encoding='utf8', newline='\n') as s:
        s.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{caja}" role="img" aria-label="GROW Envíos"><title>GROW Envíos</title>{dentro}</svg>\n')


svg('logo.svg', '54 72 951 286', marca + letra)
# El icono: la marca (236×286) centrada en un cuadrado blanco, ocupando el 72 %, igual que antes
lado = round(286 / 0.72, 2)
svg('icono.svg', f'{172 - lado / 2:.2f} {215 - lado / 2:.2f} {lado} {lado}', f'<path fill="#fff" d="M-60-20h500v500H-60z"/>{marca}')
