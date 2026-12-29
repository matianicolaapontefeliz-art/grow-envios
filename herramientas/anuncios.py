# Prepara las 4 fotos grandes de los anuncios de la portada y los círculos de categoría.
# Originales CC0 (Unsplash por Wikimedia Commons), de 4096 a 6000 px: ver RECURSOS.md. Nada se agranda.
# Uso: python herramientas/anuncios.py [anuncios] [categorias]     (los círculos salen de las fotos ya hechas por fotos.py)
import os, sys, urllib.parse, urllib.request
from PIL import Image, ImageChops, ImageFilter
from fotos import ORIGINALES, FINAL, SALIDA

# archivo en Wikimedia Commons, recorte ancho (x0, y0, ancho) y recorte cuadrado (x0, y0, lado), de 0 a 1 del ancho
ANUNCIOS = {
    'ofertas': ('Shopping_freak_(Unsplash).jpg', (0.0, 0.303, 0.89), (0.075, 0.30, 0.36)),
    'novedades': ('Simple_Sneakers_(Unsplash).jpg', (0.0, 0.18, 1.0), (0.27, 0.235, 0.42)),
    'hogar': ('Cat_with_window_in_wooster_(Unsplash).jpg', (0.0, 0.19, 1.0), (0.12, 0.0, 0.666)),
    'tecnologia': ('Lee_Campbell_2017-01-17_(Unsplash).jpg', (0.0, 0.085, 1.0), (0.09, 0.06, 0.53)),
}
RAZON = 2.45
CATEGORIAS = {'ropa': 'ropa-4', 'calzado': 'calzado-1', 'hogar': 'hogar-2', 'cocina': 'cocina-2', 'tecnologia': 'tecnologia-1', 'mascotas': 'mascotas-1',
              'deportes': 'deportes-1', 'juguetes': 'juguetes-1', 'belleza': 'belleza-3', 'herramientas': 'herramientas-4'}  # de qué producto es cada círculo; que no toque el borde de la foto, o sale cortado


def guardar(im, nombre, medidas, calidad):
    for m in reversed(medidas):
        if m > im.width:
            raise SystemExit(f'{nombre}: el original no llega a {m} px')
        im = im.resize((m, round(im.height * m / im.width)), Image.LANCZOS)
        for tipo, extra in (('avif', {'quality': calidad[0], 'speed': 6}), ('webp', {'quality': calidad[1], 'method': 4})):
            f = os.path.join(FINAL, f'{nombre}-{m}.{tipo}')
            im.save(f, **extra)
            print(os.path.basename(f), im.size, os.path.getsize(f) // 1024, 'KB', flush=True)


def anuncio(nombre):
    archivo, ancho, alto = ANUNCIOS[nombre]
    f = os.path.join(ORIGINALES, 'anuncios', nombre + '.jpg')
    if not os.path.exists(f):
        os.makedirs(os.path.dirname(f), exist_ok=True)
        q = urllib.request.Request('https://commons.wikimedia.org/wiki/Special:FilePath/' + urllib.parse.quote(archivo), headers={'User-Agent': 'photo-download/1.0'})
        with urllib.request.urlopen(q, timeout=60) as r, open(f, 'wb') as s:
            s.write(r.read())
    im = Image.open(f).convert('RGB')
    W = im.width
    if nombre == 'tecnologia':                       # el grabado de la marca en la bisagra
        a, b, c, d = (round(v * W) for v in (0.2065, 0.3505, 0.2565, 0.4065))
        trozo = im.crop((a, b, c, d))
        limpio = trozo.resize((trozo.width // 4, trozo.height // 4), Image.LANCZOS).filter(ImageFilter.MedianFilter(25)).resize(trozo.size, Image.BICUBIC)
        limpio = Image.blend(limpio, ImageChops.add(limpio, Image.effect_noise(trozo.size, 26).convert('RGB'), 1, -128), 0.45)  # el mismo grano que tiene la foto
        letras = ImageChops.subtract(limpio.convert('L').filter(ImageFilter.GaussianBlur(2)), trozo.convert('L').filter(ImageFilter.GaussianBlur(2))).point(lambda v: 255 if v > 7 else 0)
        letras = letras.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(3))
        marco = Image.new('L', trozo.size, 0)
        marco.paste(255, (10, 10, trozo.width - 10, trozo.height - 10))
        im.paste(limpio, (a, b), ImageChops.multiply(letras, marco.filter(ImageFilter.GaussianBlur(4))))
    x, y, w = (round(v * W) for v in ancho)
    guardar(im.crop((x, y, x + w, y + round(w / RAZON))), f'anuncio-{nombre}-ancho', (800, 1200, 2000, 3840), (52, 74))
    x, y, w = (round(v * W) for v in alto)
    guardar(im.crop((x, y, x + w, y + w)), f'anuncio-{nombre}-alto', (400, 800, 1200), (52, 74))


def categorias():
    for c, p in CATEGORIAS.items():
        for tipo in ('avif', 'webp'):
            with open(os.path.join(SALIDA, f'{p}-400.{tipo}'), 'rb') as a, open(os.path.join(FINAL, f'cat-{c}-400.{tipo}'), 'wb') as b:
                b.write(a.read())
        with Image.open(os.path.join(SALIDA, f'{p}-800.webp')) as im:   # para los círculos del inicio en celular
            chica = im.convert('RGB').resize((240, 240), Image.LANCZOS)
        chica.save(os.path.join(FINAL, f'cat-{c}-240.avif'), quality=62, speed=6)
        chica.save(os.path.join(FINAL, f'cat-{c}-240.webp'), quality=82, method=4)


if __name__ == '__main__':
    pide = sys.argv[1:] or ['anuncios', 'categorias']
    for n in ANUNCIOS:
        if 'anuncios' in pide or n in pide:
            anuncio(n)
    if 'categorias' in pide:
        categorias()
