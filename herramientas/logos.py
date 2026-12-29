# Prepara los iconos en PNG (iPhone y Android los exigen así) a partir del logo original de Marco.
# El logo y el icono que usa la app son SVG y los dibuja herramientas/logo.py
# Uso: python herramientas/logos.py   (lee herramientas/logo-original.png)
import os
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(AQUI, '..', 'public')
B = (255, 255, 255, 255)

im = Image.open(os.path.join(AQUI, 'logo-original.png')).convert('RGBA')
# El archivo trae una línea de código suelta arriba (no es parte del logo): se borra esa franja
im.paste((0, 0, 0, 0), (0, 0, im.width, 40))
logo = im.crop(im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox())

# El icono son las barras y la flecha: todo lo que está antes del primer hueco ancho
alfa = logo.getchannel('A')
llenas = [alfa.crop((x, 0, x + 1, logo.height)).getextrema()[1] > 8 for x in range(logo.width)]
corte, hueco = logo.width, 0
for x, llena in enumerate(llenas):
    hueco = 0 if llena else hueco + 1
    if hueco == 30 and x > logo.width * 0.1:
        corte = x - 29
        break
marca = logo.crop((0, 0, corte, logo.height))
marca = marca.crop(marca.getbbox())

def cuadro(lado, parte):  # marca centrada en un cuadrado blanco; 'parte' = cuánto ocupa
    S = 1024
    k = S * parte / max(marca.size)
    m = marca.resize((round(marca.width * k), round(marca.height * k)), Image.LANCZOS)
    c = Image.new('RGBA', (S, S), B)
    c.alpha_composite(m, ((S - m.width) // 2, (S - m.height) // 2))
    return c.resize((lado, lado), Image.LANCZOS)

for t in (64, 180, 192, 512):
    cuadro(t, 0.72).save(os.path.join(P, 'iconos', f'icono-{t}.png'), optimize=True)
cuadro(512, 0.56).save(os.path.join(P, 'iconos', 'icono-recortable.png'), optimize=True)
print('logo', logo.size, 'marca', marca.size)
