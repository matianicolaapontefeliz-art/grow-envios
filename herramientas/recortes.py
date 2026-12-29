# Recorta los productos: quita el fondo blanco de la foto principal y deja transparencia de verdad (con su sombra suave).
# Salen de las fotos ya hechas por fotos.py. Los que no se pueden recortar bien (producto blanco sobre blanco, o cortado por
# el borde) no se guardan: la tienda los muestra enteros sobre blanco.
# Uso: python herramientas/recortes.py [producto ...] [--ver hoja.png] [--prueba]   (--prueba no guarda nada)
# Deja public/fotos/recorte/<producto>-<400|800>.<avif|webp> y la lista en datos/recortes.txt
import os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage as nd

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
FOTOS, SALIDA, LISTA = (os.path.join(RAIZ, *p) for p in (('public', 'fotos'), ('public', 'fotos', 'recorte'), ('datos', 'recortes.txt')))
MEDIDAS = (400, 800)
# Revisados a ojo: el programa los da por buenos, pero se ven mal sobre un color
MALOS = set('''calzado-2 calzado-10 hogar-17 cocina-5 cocina-6 cocina-7 cocina-9 tecnologia-12 tecnologia-20 mascotas-10 mascotas-20 juguetes-7 belleza-3 belleza-4
    belleza-7 belleza-9 belleza-12 belleza-13 belleza-15 belleza-16 belleza-20 herramientas-7 herramientas-14 herramientas-15
    belleza-18 belleza-8 cocina-14 cocina-4 deportes-13 deportes-8 herramientas-10 herramientas-12 herramientas-17 juguetes-13 juguetes-18 mascotas-16 tecnologia-6 tecnologia-13 calzado-7 calzado-13 calzado-14 calzado-15 calzado-17 ropa-14 ropa-19 ropa-6'''.split())
PRUEBA = '--prueba' in sys.argv or os.environ.get('RECORTES_PRUEBA')


def recortar(nombre):
    im = Image.open(os.path.join(FOTOS, nombre + '-800.webp')).convert('RGB')
    a = np.asarray(im, np.float32)
    mn, mx = a.min(2), a.max(2)
    borde = np.zeros(mn.shape, bool)
    borde[0], borde[-1], borde[:, 0], borde[:, -1] = True, True, True, True
    # ¿El producto llega al borde de la foto? Entonces está cortado
    if ((mn < 235) & borde).sum() > 26:
        return None, 'cortado'

    def unido(m, semilla):
        n, _ = nd.label(m)
        return np.isin(n, np.unique(n[semilla & m])[1:] if (semilla & ~m).any() else np.unique(n[semilla & m]))
    blanco = unido(mn >= 249, borde)
    # Huecos (asas, patas): blanco puro encerrado
    n, cuantos = nd.label(mn >= 253)
    if cuantos:
        area = nd.sum_labels(np.ones_like(mn), n, np.arange(1, cuantos + 1))
        blanco |= np.isin(n, np.where(area > 160)[0] + 1)
    # La sombra: gris sin color que cambia despacio y sale del blanco
    suave = nd.gaussian_filter(mn, 1)
    cambio = np.hypot(nd.sobel(suave, 0), nd.sobel(suave, 1)) / 8
    sombra = unido(((mx - mn) < 10) & (mn > 150) & (cambio < 3.2) | blanco, blanco)
    fondo = nd.binary_opening(sombra, iterations=2) | blanco

    dentro = ~fondo
    dentro = nd.binary_opening(dentro, iterations=1)
    n, cuantos = nd.label(dentro)
    if not cuantos:
        return None, 'vacio'
    area = nd.sum_labels(np.ones_like(mn), n, np.arange(1, cuantos + 1))
    dentro = np.isin(n, np.where(area > 90)[0] + 1)

    # Qué tan claro es el filo del producto: si es casi blanco no hay de dónde agarrarse
    filo = nd.binary_erosion(dentro, iterations=3) & ~nd.binary_erosion(dentro, iterations=6)
    claro = float((mn[filo] > 236).mean()) if filo.any() else 1.0

    alfa = np.where(dentro, 1.0, np.clip((255 - mn) / 255, 0, 1) * 0.9)
    color = np.where(dentro[..., None], a, 0.0)
    # El filo trae mezclado el blanco del fondo: se le quita
    orilla = dentro & ~nd.binary_erosion(dentro, iterations=2) | (~dentro & nd.binary_dilation(dentro, iterations=2))
    adentro = nd.minimum_filter(np.where(dentro, mn, 255), 7)
    al = np.clip((255 - mn) / np.maximum(255 - adentro, 1), 0, 1)
    al = np.where(al > 0.93, 1, al)
    usar = orilla & (al < 1)
    alfa = np.where(usar, np.maximum(al, 0), alfa)
    limpio = np.clip((a - (1 - al[..., None]) * 255) / np.maximum(al[..., None], 0.05), 0, 255)
    color = np.where(usar[..., None], limpio, color)
    alfa[alfa < 0.012] = 0

    # Se encoge con el color ya multiplicado, para que no aparezca un filo oscuro o claro
    pre = np.dstack([color * alfa[..., None], alfa * 255])
    return pre, claro


def achicar(pre, m):
    capas = [np.asarray(Image.fromarray(pre[..., k].astype(np.float32), 'F').resize((m, m), Image.LANCZOS)) for k in range(4)]
    al = np.clip(capas[3], 0, 255)
    rgb = [np.clip(c / np.maximum(al / 255, 1e-3), 0, 255) for c in capas[:3]]
    return Image.fromarray(np.uint8(np.rint(np.dstack([*rgb, al]))), 'RGBA')


def hacer(nombre):
    pre, claro = recortar(nombre)
    if pre is None or claro > 0.3 or nombre in MALOS:
        return nombre, False, claro, None
    ims = {m: achicar(pre, m) for m in MEDIDAS}
    for m, im in ({} if PRUEBA else ims).items():
        im.save(os.path.join(SALIDA, f'{nombre}-{m}.avif'), quality=58, speed=6)
        im.save(os.path.join(SALIDA, f'{nombre}-{m}.webp'), quality=80, method=4)
    return nombre, True, claro, ims[400].resize((170, 170))


if __name__ == '__main__':
    args = sys.argv[1:]
    hoja = args.pop(args.index('--ver') + 1) if '--ver' in args else None
    pedidos = [a for a in args if not a.startswith('--')]
    os.makedirs(SALIDA, exist_ok=True)
    cats = 'ropa calzado hogar cocina tecnologia mascotas deportes juguetes belleza herramientas'.split()
    todos = pedidos or [f'{c}-{n}' for c in cats for n in range(1, 21)]
    with ProcessPoolExecutor(4) as ex:
        r = list(ex.map(hacer, todos, chunksize=5))
    buenos = [n for n, bien, _, _ in r if bien and n not in MALOS]
    print(len(buenos), 'recortes de', len(todos), '| sin recorte:', ' '.join(n for n, b, *_ in r if not b))
    if not pedidos and not PRUEBA:
        for f in os.listdir(SALIDA):                 # los que ya no están en la lista no se dejan sueltos
            if f.rsplit('-', 1)[0] not in buenos:
                os.remove(os.path.join(SALIDA, f))
        open(LISTA, 'w', encoding='utf8', newline='\n').write('\n'.join(buenos) + '\n')
    if hoja:
        fondos = ['#FF6B57', '#FFB52E', '#22B8B0', '#0B0B0B', '#BFE06A']
        c = Image.new('RGB', (20 * 92, -(-len(r) // 20) * 92), 'white')
        for k, (n, bien, _, mini) in enumerate(r):
            t = Image.new('RGB', (90, 90), fondos[(k // 20) % 5] if bien else 'white')
            if mini: t.paste(mini.resize((90, 90)), (0, 0), mini.resize((90, 90)))
            c.paste(t, (k % 20 * 92, k // 20 * 92))
        c.save(hoja)
