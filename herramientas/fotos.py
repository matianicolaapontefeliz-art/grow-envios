# Prepara las 60 fotos de producto desde los originales libres (Amazon Berkeley Objects, CC BY 4.0).
# Todas quedan igual: cuadradas, fondo blanco, producto centrado ocupando lo mismo, sin deformar.
# Uso: python herramientas/fotos.py   (lee datos/fotos.json y descarga de internet)
import io, json, os, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageChops

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.join(AQUI, '..')
BASE = 'https://amazon-berkeley-objects.s3.amazonaws.com/images/original/'
LADO, PARTE = 900, 0.86


def preparar(par):
    producto, dato = par
    with urllib.request.urlopen(BASE + dato['ruta'], timeout=60) as r:
        im = Image.open(io.BytesIO(r.read())).convert('RGB')
    blanco = Image.new('RGB', im.size, 'white')
    # casi blanco = blanco, para que todos los fondos se vean iguales
    oscuro = ImageChops.difference(im, blanco).convert('L').point(lambda a: 255 if a > 8 else 0)
    im = Image.composite(im, blanco, oscuro)
    caja = oscuro.getbbox()
    if caja:
        im = im.crop(caja)
    if 'suelo' in dato:  # quita el reflejo de abajo, para que se vea igual que las demás
        im = im.crop((0, 0, im.width, round(im.height * dato['suelo'])))
        im = im.crop(ImageChops.difference(im, Image.new('RGB', im.size, 'white')).convert('L').point(lambda a: 255 if a > 8 else 0).getbbox())
    k = min(LADO * PARTE / max(im.size), 1.6)  # nunca se agranda tanto que se vea borrosa
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    lienzo = Image.new('RGB', (LADO, LADO), 'white')
    lienzo.paste(im, ((LADO - im.width) // 2, (LADO - im.height) // 2))
    lienzo.save(os.path.join(RAIZ, 'public', 'fotos', producto + '.webp'), quality=80, method=6)
    lienzo.resize((400, 400), Image.LANCZOS).save(os.path.join(RAIZ, 'public', 'fotos', producto + '-c.webp'), quality=76, method=6)
    return producto, round(k, 2)


with open(os.path.join(RAIZ, 'datos', 'fotos.json'), encoding='utf8') as f:
    mapa = json.load(f)
with ThreadPoolExecutor(8) as ex:
    hechas = list(ex.map(preparar, mapa.items()))
print(len(hechas), 'fotos listas · agrandadas:', {p: k for p, k in hechas if k > 1})
