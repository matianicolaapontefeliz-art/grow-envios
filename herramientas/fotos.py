# Prepara las 600 fotos de producto (3 por producto) desde los originales libres (Amazon Berkeley Objects, CC BY 4.0).
# Todas quedan igual: cuadradas, fondo blanco, producto centrado ocupando lo mismo, sin deformar y SIN AGRANDAR.
# Cada una se guarda en varias medidas (400, 800, 1200 y 2000 px) en AVIF y WebP. Si el original no llega, la medida
# más grande es la suya propia: nunca se inventan puntos.
#
# Uso: python herramientas/fotos.py [producto ...]   (sin nombres: todas; solo rehace las que cambiaron)
# Lee datos/fotos.json. Los originales se guardan en %LOCALAPPDATA%\GROW-Envios-fotos-originales
#
# En datos/fotos.json cada foto puede llevar:
#   zona    [x0,y0,x1,y1] parte del original que se usa          suelo   quita el reflejo de abajo
#   lleno   esa zona ocupa todo el cuadro, sin margen
#   borrar / tapar        quita letras de marca                   foco    [x,y] centro al llenar el cuadro
#   cortes  lados por donde el producto sale de la foto ("lrtb"); sin él se detectan solos en la 2.ª y la 3.ª
import base64, hashlib, json, os, shutil, sys, urllib.request
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.join(AQUI, '..')
ORIGINALES = os.path.join(os.environ.get('LOCALAPPDATA') or os.path.expanduser('~'), 'GROW-Envios-fotos-originales')
SALIDA = os.path.join(ORIGINALES, 'listas')      # fuera de OneDrive, que frena con miles de archivos; al final se copian
FINAL = os.path.join(RAIZ, 'public', 'fotos')
BASE = 'https://amazon-berkeley-objects.s3.amazonaws.com/images/original/'
PARTE = 0.86               # cuánto del cuadro ocupa el producto
MEDIDAS = (400, 600, 800, 1200, 2000)
CALIDAD = {'avif': {400: 60, 600: 58, 800: 56, 1200: 54, 2000: 50}, 'webp': {400: 80, 600: 78, 800: 77, 1200: 75, 2000: 72}}
VERSION = 6                # se sube al cambiar este programa, para rehacerlas todas


def original(ruta):
    f = os.path.join(ORIGINALES, ruta.replace('/', '_'))
    if not os.path.exists(f):
        os.makedirs(ORIGINALES, exist_ok=True)
        with urllib.request.urlopen(BASE + ruta, timeout=60) as r:
            datos = r.read()
        with open(f + '.parte', 'wb') as s:
            s.write(datos)
        os.replace(f + '.parte', f)
    return Image.open(f).convert('RGB')


def lados_cortados(m):
    """Por qué lados sale el producto de la foto. Tocar el borde de pasada no cuenta: cortado es llegar igual de ancho."""
    alto, ancho = m.shape
    d = max(3, round(max(m.shape) * 0.02))
    lados = ''
    for lado, borde, adentro in (('l', m[:, 1], m[:, d]), ('r', m[:, -2], m[:, -1 - d]), ('t', m[1], m[d]), ('b', m[-2], m[-1 - d])):
        a, b = float(borde.mean()), float(adentro.mean())
        if a > 0.012 and a > 0.6 * b:
            lados += lado
    return lados


def desde_original(dato, principal):
    """Devuelve la foto cuadrada en su tamaño natural (sin agrandar nada)."""
    im = original(dato['ruta'])
    if 'zona' in dato:
        x0, y0, x1, y1 = dato['zona']
        im = im.crop((round(x0 * im.width), round(y0 * im.height), round(x1 * im.width), round(y1 * im.height)))
    a = np.array(im)
    lejos = 255 - np.minimum(np.minimum(a[..., 0], a[..., 1]), a[..., 2])  # cuánto se aleja del blanco
    m = lejos > 8
    # El paso a blanco es suave: un corte de golpe deja dientes y halos en las sombras
    filo = lejos < 14
    peso = np.clip((lejos[filo].astype(np.float32) - 3) / 11, 0, 1)[:, None]
    a[filo] = np.rint(255 - (255 - a[filo]) * peso)
    im = Image.fromarray(a)
    if dato.get('lleno'):                            # acercamiento: esa parte ocupa todo el cuadro
        t = min(im.size)
        return im.crop((0, 0, t, t))
    caja = Image.fromarray(np.uint8(m) * 255).getbbox()
    if 'suelo' in dato:                              # quita el reflejo de abajo, para que se vea igual que las demás
        y1 = caja[1] + round((caja[3] - caja[1]) * dato['suelo'])
        b2 = Image.fromarray(np.uint8(m[:y1]) * 255).getbbox()
        im, m, caja = im.crop((0, 0, im.width, y1)), m[:y1], b2
    cortes = dato.get('cortes', '' if principal else None)
    if cortes is None:
        x0, y0, x1, y1 = caja
        cortes = lados_cortados(m[y0:y1, x0:x1]) if (x1 - x0) > 20 and (y1 - y0) > 20 else ''
        # solo es corte si llega al borde del archivo; una escena con bandas blancas arriba y abajo llega a los otros dos
        llega = {'l': x0 <= 3, 't': y0 <= 3, 'r': x1 >= im.width - 3, 'b': y1 >= im.height - 3}
        escena = len(cortes) == 4 and (llega['l'] and llega['r'] or llega['t'] and llega['b'])
        cortes = cortes if escena else ''.join(c for c in cortes if llega[c])
    im = im.crop(caja)
    w, h = im.size

    if len(cortes) >= 3:                             # una escena o una textura: llena todo el cuadro
        q = 3                                        # se quita el filo, que suele venir mezclado con blanco
        im = im.crop((q, q, w - q, h - q))
        lado = min(im.size)
        fx, fy = dato.get('foco', (0.5, 0.5))
        x, y = round((im.width - lado) * fx), round((im.height - lado) * fy)
        return im.crop((x, y, x + lado, y + lado))

    margen = (1 - PARTE) / 2
    if cortes:                                       # el lado cortado va pegado al borde, no flotando en el blanco
        im = im.crop((2 if 'l' in cortes else 0, 2 if 't' in cortes else 0, w - (2 if 'r' in cortes else 0), h - (2 if 'b' in cortes else 0)))
        w, h = im.size
    libre_x = 1 - margen * (2 - ('l' in cortes) - ('r' in cortes))
    libre_y = 1 - margen * (2 - ('t' in cortes) - ('b' in cortes))
    lado = round(max(w / libre_x, h / libre_y))
    if 'l' in cortes and 'r' in cortes:
        lado = w
    if 't' in cortes and 'b' in cortes:
        lado = h
    x = 0 if 'l' in cortes else lado - w if 'r' in cortes else (lado - w) // 2
    y = 0 if 't' in cortes else lado - h if 'b' in cortes else (lado - h) // 2
    lienzo = Image.new('RGB', (lado, lado), 'white')
    lienzo.paste(im, (x, y))
    return lienzo


def tapar(im, zonas):
    """Tapa letras de marca: repite hacia abajo la fila de justo encima (x0, y0, x1, y1, fila; de 0 a 1)."""
    for zona in zonas:
        a, b, c, d, y = (round(v * im.width) for v in zona)
        im.paste(im.crop((a, y, c, y + 1)).resize((c - a, d - b), Image.NEAREST), (a, b))
    return im


def borroso(x, r):
    k = np.exp(-np.arange(-3 * r, 3 * r + 1, dtype=np.float32) ** 2 / (2 * r * r))
    k /= k.sum()
    for _ in range(2):  # primero de arriba abajo y luego de lado a lado
        x = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3 * r), k, 'valid'), 0, x).T
    return x


def rellenar(chico, n, umbral, trozo):
    """Para letras gruesas: quita sus puntos y los rellena solo con el color de alrededor, con el mismo grano de la foto."""
    fondo = chico.filter(ImageFilter.MedianFilter(n))
    letra = ImageChops.difference(chico, fondo).convert('L').point(lambda v: 255 if v > umbral else 0).filter(ImageFilter.MaxFilter(5))
    libre = 1 - np.asarray(letra, np.float32) / 255
    a = np.asarray(chico, np.float32)
    suma, peso = np.zeros_like(a), np.full(libre.shape, 1e-6, np.float32)
    for r, fuerza in ((3, 1), (8, 1e-2), (20, 1e-4)):  # primero lo más cercano
        suma += fuerza * np.dstack([borroso(a[..., c] * libre, r) for c in range(3)])
        peso += fuerza * borroso(libre, r)
    limpio = np.asarray(Image.fromarray(np.uint8(np.clip(suma / peso[..., None], 0, 255))).resize(trozo.size, Image.BICUBIC), np.float32)
    real = np.asarray(trozo, np.float32)
    fino = real - np.asarray(trozo.filter(ImageFilter.GaussianBlur(2)), np.float32)
    sin_letra = np.asarray(letra.resize(trozo.size)) == 0
    grano = np.random.default_rng(7).normal(0, min(6, float(np.median(np.abs(fino[sin_letra])) * 1.48) if sin_letra.any() else 0), limpio.shape[:2])
    return Image.fromarray(np.uint8(np.clip(limpio + grano[..., None], 0, 255)))


def etiqueta(im, esquinas):
    """Quita unas letras inclinadas o puestas en una etiqueta. 'esquinas' = 4 puntas alrededor de las letras, sin tocar otros bordes."""
    p = [(esquinas[i] * im.width, esquinas[i + 1] * im.height) for i in range(0, 8, 2)]
    x0, y0 = int(min(x for x, _ in p)), int(min(y for _, y in p))
    x1, y1 = int(max(x for x, _ in p)) + 1, int(max(y for _, y in p)) + 1
    trozo = im.crop((x0, y0, x1, y1))
    dentro = Image.new('L', trozo.size)
    ImageDraw.Draw(dentro).polygon([(x - x0, y - y0) for x, y in p], fill=255)
    a, d, gris = np.asarray(trozo, np.float32), np.asarray(dentro) > 0, np.asarray(trozo.convert('L'), np.float32)
    letra = Image.fromarray(np.uint8((np.abs(gris - np.median(gris[d])) > 14) & d) * 255).filter(ImageFilter.MaxFilter(9))
    libre = (d & (np.asarray(letra) == 0)).astype(np.float32)
    suma, peso = np.zeros_like(a), np.full(libre.shape, 1e-9, np.float32)
    for r, fuerza in ((5, 1), (15, 1e-2), (45, 1e-4)):  # primero lo más cercano
        suma += fuerza * np.dstack([borroso(a[..., c] * libre, r) for c in range(3)])
        peso += fuerza * borroso(libre, r)
    grano = np.random.default_rng(7).normal(0, 2, gris.shape)[..., None]
    liso = Image.fromarray(np.uint8(np.clip(suma / peso[..., None] + grano, 0, 255)))
    im.paste(liso, (x0, y0), ImageChops.multiply(letra, dentro).filter(ImageFilter.GaussianBlur(1)))


def borrar(im, zonas):
    """Quita letras de marca: cada punto se cambia por la mediana de su alrededor. Los grosores están pensados para 900 px."""
    for z in zonas:
        if len(z) == 8:
            etiqueta(im, z)
    for x0, y0, x1, y1, *resto in (z for z in zonas if len(z) != 8):             # y, si hace falta: grosor de la letra y desde qué diferencia se borra
        a, b, c, d = (round(v * im.width) for v in (x0, y0, x1, y1))
        n, umbral = [*resto, *(13, 14)[len(resto):]]
        # la mediana se calcula a 900 px (rápida) y solo se pega donde había letras: el resto conserva su nitidez
        k = 900 / im.width
        g = 2 * n
        trozo = im.crop((a - g, b - g, c + g, d + g))
        chico = trozo.resize((max(n + 1, round(trozo.width * k)), max(n + 1, round(trozo.height * k))), Image.LANCZOS)
        if n > 20:
            limpio = rellenar(chico, n, umbral, trozo)
        else:
            limpio = chico.filter(ImageFilter.MedianFilter(n)).filter(ImageFilter.MedianFilter(n)).resize(trozo.size, Image.BICUBIC)
        dif = ImageChops.difference(trozo, limpio).convert('L').point(lambda v: 255 if v > umbral else 0)
        dif = dif.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(2.5))
        marco = Image.new('L', trozo.size, 0)
        marco.paste(255, (g, g, trozo.width - g, trozo.height - g))
        im.paste(limpio, (a - g, b - g), ImageChops.multiply(dif, marco.filter(ImageFilter.GaussianBlur(1.5))))
    return im


def previa(im):
    """Vista previa de 6×6 puntos y 4096 colores, en 72 letras: se ve mientras llega la foto."""
    p = np.asarray(im.resize((6, 6), Image.BOX)).reshape(-1)
    n = [min(15, int(v / 17 + 0.5)) for v in p]
    return base64.b64encode(bytes(n[i] << 4 | n[i + 1] for i in range(0, len(n), 2))).decode()


def guardar(im, nombre, fijas=MEDIDAS):
    """Todas las medidas que el original permite, más la suya propia si no llega a la mayor."""
    lado = im.width
    medidas = [t for t in fijas if t <= lado]
    if lado < fijas[-1] and lado > medidas[-1] * 1.04:
        medidas.append(lado)
    for t in reversed(medidas):                      # de mayor a menor: cada una sale de la anterior
        if t < im.width:
            im = im.resize((t, t), Image.LANCZOS)
        clave = min((x for x in fijas if x >= t), default=fijas[-1])
        im.save(os.path.join(SALIDA, f'{nombre}-{t}.avif'), quality=CALIDAD['avif'][clave], speed=8 if t > 800 else 7, max_threads=1)
        im.save(os.path.join(SALIDA, f'{nombre}-{t}.webp'), quality=CALIDAD['webp'][clave], method=2 if t > 800 else 4)
    return medidas[-1]


def componer(dato, principal):                       # los acercamientos se recortan de la principal ya compuesta
    if 'detalle' not in dato:
        return desde_original(dato, principal)
    im = tapar(desde_original(dato['de'], True), dato['de'].get('tapar', []))
    cx, cy, t = dato['detalle']
    t = round(t * im.width)
    x, y = (min(max(round(c * im.width - t / 2), 0), im.width - t) for c in (cx, cy))
    return im.crop((x, y, x + t, y + t))


def una(tarea):
    nombre, dato, principal, za, ta = tarea
    im = borrar(tapar(componer(dato, principal), ta), za)
    if im.width > 2000:
        im = im.resize((2000, 2000), Image.LANCZOS)
    mini = previa(im)
    for f in os.listdir(SALIDA):                     # medidas viejas de esta misma foto
        base, _, resto = f.rpartition('-')
        if base == nombre and resto.split('.')[0].isdigit() and int(resto.split('.')[0]) > 99:
            os.remove(os.path.join(SALIDA, f))
    return nombre, guardar(im, nombre), mini


def tareas(mapa):
    for p, v in mapa.items():
        zonas = v.get('borrar', {})
        for k, o in [('', v)] + [(f'-{n}', o) for n, o in enumerate(v['otras'], 2)]:
            if 'detalle' in o:                       # acercamiento de la principal: solo si no hay otra foto del producto
                cx, cy, t = o['detalle']
                yield p + k, {'detalle': o['detalle'], 'de': {x: y for x, y in v.items() if x not in ('otras', 'borrar')}}, False, [], []
            else:
                yield p + k, {x: y for x, y in o.items() if x not in ('otras', 'borrar', 'anuncio', 'tapar')}, k == '', zonas.get(k, []), o.get('tapar', [])


def copiar(nombres):
    """Pasa a public/fotos solo lo que cambió y quita las medidas que ya no existen."""
    os.makedirs(FINAL, exist_ok=True)
    de_foto = lambda f: f.rpartition('-')[0]
    hay = {f: os.stat(os.path.join(SALIDA, f)) for f in os.listdir(SALIDA) if de_foto(f) in nombres}
    for f in os.listdir(FINAL):
        if de_foto(f) in nombres and f.rpartition('-')[2].split('.')[0].isdigit() and int(f.rpartition('-')[2].split('.')[0]) > 99 and f not in hay:
            os.remove(os.path.join(FINAL, f))
    for f, e in hay.items():
        d = os.path.join(FINAL, f)
        if not os.path.exists(d) or os.stat(d).st_size != e.st_size or os.stat(d).st_mtime < e.st_mtime:
            shutil.copyfile(os.path.join(SALIDA, f), d)


def todo():
    os.makedirs(SALIDA, exist_ok=True)
    quiere = sys.argv[1:]
    with open(os.path.join(RAIZ, 'datos', 'fotos.json'), encoding='utf8') as f:
        todas = list(tareas(json.load(f)))
    lista, sello = os.path.join(RAIZ, 'datos', 'fotos-listas.txt'), os.path.join(ORIGINALES, 'hechas.json')
    hechas = json.load(open(sello, encoding='utf8')) if os.path.exists(sello) else {}
    datos = {}
    if os.path.exists(lista):
        datos = {x[0]: x[1:] for x in (l.rstrip('\n').split('|') for l in open(lista, encoding='utf8'))}
    huella = lambda t: hashlib.sha1(json.dumps([VERSION, MEDIDAS, CALIDAD, t[1:]], sort_keys=True).encode()).hexdigest()
    faltan = [t for t in todas if (not quiere or t[0].rsplit('-', 1)[0] in quiere or t[0] in quiere) and (hechas.get(t[0]) != huella(t) or t[0] not in datos or not os.path.exists(os.path.join(SALIDA, f'{t[0]}-400.avif')))]
    print(len(faltan), 'fotos por hacer', flush=True)
    por_nombre = {t[0]: t for t in todas}
    def anotar():
        with open(lista, 'w', encoding='utf8', newline='\n') as f:
            f.writelines(f'{t[0]}|{datos[t[0]][0]}|{datos[t[0]][1]}\n' for t in todas if t[0] in datos)
        json.dump(hechas, open(sello, 'w', encoding='utf8'))
    with ProcessPoolExecutor(3) as ex:               # deja un núcleo libre para la computadora
        for n, (nombre, mayor, mini) in enumerate(ex.map(una, faltan), 1):
            datos[nombre], hechas[nombre] = (str(mayor), mini), huella(por_nombre[nombre])
            if n % 60 == 0:
                anotar(); print(n, flush=True)
    anotar()
    copiar({t[0] for t in todas if t[0] in datos})
    chicas = {t[0]: int(datos[t[0]][0]) for t in todas if t[0] in datos and int(datos[t[0]][0]) < 1900}
    print(len(todas), 'fotos ·', len(chicas), 'por debajo de 1900 px:', chicas)


if __name__ == '__main__':
    todo()
