# Logos PROVISIONALES (diseño propio). Si reemplazas grow-envios-logo.png y grow-envios-icono.png
# por los tuyos, corre: python herramientas/logos.py --solo-tamanos
import os, sys
from PIL import Image, ImageDraw, ImageFont
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
N, V, B = (11, 11, 11, 255), (18, 161, 80, 255), (255, 255, 255, 255)

def marca(lado, fondo=B):
    S = 4096
    im = Image.new('RGBA', (S, S), fondo); d = ImageDraw.Draw(im)
    u = S / 100
    def p(*pts): return [(x * u, y * u) for x, y in pts]
    # caja de envío con una flecha verde que sube: paquete + crecer
    d.polygon(p((50, 7), (72, 31), (58, 31), (58, 50), (42, 50), (42, 31), (28, 31)), fill=V)
    d.rounded_rectangle(p((16, 56), (84, 90)), radius=6 * u, fill=N)
    d.polygon(p((16, 58), (27, 40), (36, 40), (27, 58)), fill=N)
    d.polygon(p((84, 58), (73, 40), (64, 40), (73, 58)), fill=N)
    d.rounded_rectangle(p((40, 68), (60, 75)), radius=3 * u, fill=B)
    return im.resize((lado, lado), Image.LANCZOS)

def letra(tam):
    for f in ('C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, tam)
    return ImageFont.load_default(tam)

if '--solo-tamanos' not in sys.argv:
    marca(1024).save(os.path.join(P, 'grow-envios-icono.png'))
    im = Image.new('RGBA', (2400, 420), B); im.alpha_composite(marca(380), (20, 20)); d = ImageDraw.Draw(im); f = letra(200)
    d.text((440, 90), 'GROW', font=f, fill=N)
    d.text((440 + d.textlength('GROW ', font=f), 90), 'Envíos', font=f, fill=V)
    ancho = int(440 + d.textlength('GROW Envíos', font=f) + 50)
    im.crop((0, 0, ancho, 420)).save(os.path.join(P, 'grow-envios-logo.png'))

ic = Image.open(os.path.join(P, 'grow-envios-icono.png')).convert('RGBA')
for t in (64, 180, 192, 512): ic.resize((t, t), Image.LANCZOS).save(os.path.join(P, 'iconos', f'icono-{t}.png'))
m = Image.new('RGBA', (512, 512), B); m.alpha_composite(ic.resize((400, 400), Image.LANCZOS), (56, 56)); m.save(os.path.join(P, 'iconos', 'icono-recortable.png'))
