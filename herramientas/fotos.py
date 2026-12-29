# Prepara las 600 fotos (3 por producto) de producto desde los originales libres (Amazon Berkeley Objects, CC BY 4.0).
# Todas quedan igual: cuadradas, fondo blanco, producto centrado ocupando lo mismo, sin deformar.
# Uso: python herramientas/fotos.py   (lee datos/fotos.json y descarga de internet)
import io, json, os, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageChops, ImageFilter

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.join(AQUI, '..')
BASE = 'https://amazon-berkeley-objects.s3.amazonaws.com/images/original/'
LADO, PARTE = 900, 0.86


def componer(dato, lado):
    """Foto cuadrada de fondo blanco con el producto centrado. Devuelve el lienzo y cuánto se agrandó."""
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
    k = min(lado * PARTE / max(im.size), 1.6)  # nunca se agranda tanto que se vea borrosa
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    lienzo = Image.new('RGB', (lado, lado), 'white')
    lienzo.paste(im, ((lado - im.width) // 2, (lado - im.height) // 2))
    # tapa letras de marca: repite hacia abajo la fila de justo encima (x0, y0, x1, y1, fila; de 0 a 1)
    for x0, y0, x1, y1, fila in dato.get('tapar', []):
        a, b, c, d, y = (round(v * lado) for v in (x0, y0, x1, y1, fila))
        lienzo.paste(lienzo.crop((a, y, c, y + 1)).resize((c - a, d - b), Image.NEAREST), (a, b))
    return lienzo, round(k, 2)


def guardar(im, nombre, calidad=80):
    im.save(os.path.join(RAIZ, 'public', 'fotos', nombre + '.webp'), quality=calidad, method=6)


def borrar(im, zonas):
    """Quita letras de marca: en cada zona (x0, y0, x1, y1 de 0 a 1) se reemplaza cada punto por la mediana de su alrededor."""
    for x0, y0, x1, y1, *grosor in zonas:
        n = grosor[0] if grosor else 13
        a, b, c, d = (round(v * im.width) for v in (x0, y0, x1, y1))
        ancha = im.crop((a - n, b - n, c + n, d + n)).filter(ImageFilter.MedianFilter(n)).filter(ImageFilter.MedianFilter(n))
        im.paste(ancha.crop((n, n, n + c - a, n + d - b)), (a, b))
    return im


def preparar(par):
    producto, dato = par
    zonas = dato.get('borrar', {})
    principal, k = componer(dato, LADO)
    borrar(principal, zonas.get('', []))
    guardar(principal, producto)
    guardar(principal.resize((400, 400), Image.LANCZOS), producto + '-c', 76)
    grande = None
    for n, otra in enumerate(dato['otras'], 2):
        if 'detalle' in otra:  # acercamiento de la foto principal: centro x, centro y, tamaño (de 0 a 1)
            if grande is None:
                grande = borrar(componer(dato, LADO * 2)[0], [[*z[:4], (z[4] if len(z) > 4 else 13) * 2 + 1] for z in zonas.get('', [])])
            cx, cy, t = otra['detalle']
            t = round(t * grande.width)
            x, y = (min(max(round(c * grande.width - t / 2), 0), grande.width - t) for c in (cx, cy))
            im = grande.crop((x, y, x + t, y + t)).resize((LADO, LADO), Image.LANCZOS)
        else:
            im = componer(otra, LADO)[0]
        guardar(borrar(im, zonas.get(f'-{n}', [])), f'{producto}-{n}', 76)
    return producto, k


with open(os.path.join(RAIZ, 'datos', 'fotos.json'), encoding='utf8') as f:
    mapa = json.load(f)
with ThreadPoolExecutor(8) as ex:
    hechas = list(ex.map(preparar, mapa.items()))
print(len(hechas), 'fotos listas · agrandadas:', {p: k for p, k in hechas if k > 1})
