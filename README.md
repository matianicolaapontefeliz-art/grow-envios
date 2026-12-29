# GROW Envíos

Compra fácil. Te llega a casa.

**Versión de prueba: no cobra, no compra a proveedores y no manda correos.**

## Abrir como programa (esta laptop)
Doble clic en **GROW Envios** (el icono verde de esta carpeta). Se abre en su propia ventana y al cerrarla se apaga. Funciona sin internet y usa los mismos datos de siempre. El acceso solo sirve en esta computadora; lo que hace está en `herramientas/abrir-app.js`. Puedes copiar el acceso al escritorio.

## Abrir
1. Doble clic en **Abrir GROW Envios.bat**.
2. La primera vez la ventana negra muestra tu **clave del panel** y la clave para Google Authenticator. Guárdalas: no se repiten.
3. Tienda: `http://localhost:4330` · Panel: `http://localhost:4330/panel`

Si pierdes la clave: cierra la ventana y abre **Crear clave nueva del panel.bat**.

## En internet (enlace fijo)
**https://grow-envios.whatsapp-servidor.workers.dev** · panel en `/panel`. Modo demo, plan gratis de Cloudflare. Funciona con la computadora apagada.

- Clave del panel: `%LOCALAPPDATA%\GROW-Envios-nube\CLAVE-DEL-PANEL.txt` (las claves están en `claves.env`, en la misma carpeta; no las borres ni las subas).
- Los datos de internet son aparte de los de tu computadora.
- Actualizar después de cambiar algo: `npx wrangler deploy`
- Probar antes en la computadora: `npx wrangler dev` (necesita un archivo `.dev.vars` con claves de prueba).
- Comprobar que todo sigue bien: `node herramientas/probar-web.js <dirección> [clave totp]` (crea datos de prueba).
- Cómo está hecho: `src/nube/worker.js`; las compras y pedidos usan el mismo código que la versión local. El seguimiento automático va cada hora.
- Límites del plan gratis: unas 2,300 visitas a la portada al día (calculado, no probado).

## Enlace público (temporal)
Doble clic en **Publicar GROW Envios.bat**: abre la tienda a internet con un enlace de Cloudflare (gratis, sin cuenta). Funciona mientras la ventana siga abierta y la computadora encendida; el enlace cambia cada vez. Usa datos aparte en `%LOCALAPPDATA%\GROW-Envios-publica`, donde también está `ENLACE.txt`. Sigue en modo demo.

## Probar fallos desde el panel
- **Proveedores**: ponlo "Caído" o "Cortar a mitad" y haz un pedido.
- **Hoy**: "Avanzar los envíos un paso" mueve los paquetes hasta entregados.

## Instalar en un celular Android sin publicar
No lo he probado en un teléfono real. Con cable USB y la depuración USB activada: en Chrome de la computadora abre `chrome://inspect/#devices`, entra en "Port forwarding", agrega `4330` → `localhost:4330`, y en el celular abre `http://localhost:4330` > menú > Instalar app.

## Comandos
- `npm run pruebas` — pruebas del sistema
- `npm run simular` — los 30 pedidos, con el resultado uno por uno
- `npm run respaldo` — copia cifrada ahora
- `node src/respaldos.js recuperar <copia> <archivo-nuevo>`
- `node pruebas/recorrido.js <carpeta de playwright-core>` — buscar, filtrar, comprar, seguir y devolver en 360, 390, 768 y 1440 px
- `node pruebas/dificil.js <carpeta de playwright-core>` — teclado, internet lento, señal cortada, doble toque y cambios en grupo
- `node pruebas/tareas.js <carpeta de playwright-core> <carpeta de la versión> <antes|ahora>` — cuenta toques, campos y tiempo de las 5 tareas de un cliente
- `node herramientas/diezmil.js` y `node herramientas/milpedidos.js` — velocidad con 10,000 productos y 3,000 pedidos simulados
- `node pruebas/navegador.js <carpeta de playwright-core>` — recorrido en celular simulado, con capturas en `capturas/navegador`
- `python herramientas/logo.py Poppins-Bold.ttf` — dibuja el logo y el icono en SVG · `python herramientas/logos.py` — saca los iconos PNG desde `herramientas/logo-original.png`
- `python herramientas/anuncios.py` — vuelve a preparar las fotos grandes de los anuncios (hasta 3840 px)
- `node herramientas/nitidez.js <carpeta de playwright-core>` — mide si cada foto tiene puntos de sobra en celular, laptop, 2K y 4K, y cuánto pesa cada página
- `python herramientas/fotos.py` — vuelve a preparar las 600 fotos según `datos/fotos.json` (origen de cada una en RECURSOS.md)
- `node herramientas/capturas.js <carpeta de playwright-core>` — capturas de todas las pantallas en `capturas/despues`
- `node herramientas/velocidad.js <carpeta de playwright-core>` — tiempo de la primera pantalla con internet de celular simulado

## Carpetas
`src/` sistema · `src/proveedores/` conexiones · `public/` app y panel · `datos/` catálogo · `docs/` investigación

Las claves están en `%LOCALAPPDATA%\GROW-Envios\.env`. Sin ese archivo no se pueden leer los datos ni las copias.

## Diseño
Todo el diseño está en un solo archivo: `public/estilos.css` (colores, letra, espacios, botones, tarjetas, campos y estados). Los iconos propios están en `public/comun.js`.

## Fotos
Las fotos son de muestra: colección Amazon Berkeley Objects, licencia CC BY 4.0, crédito Amazon.com (se ve en "Créditos de fotos"). Son productos de otras marcas: **antes de vender hay que cambiarlas por las fotos de tu proveedor.**

## Cambiar de logo
Reemplaza `public/logo.svg`, `public/icono.svg` y `herramientas/logo-original.png`, corre `python herramientas/logos.py`, revisa el resultado y reinicia. El programa está ajustado a la forma del logo actual: con otro dibujo puede necesitar cambios.

## Cómo está ordenado el código
- `src/catalogo` productos, categorías, buscador, filtros, ofertas y reseñas · `src/carrito` precios y entrega · `src/pagos` · `src/pedidos` · `src/proveedores` · `src/usuarios` cuentas, invitados y direcciones · `src/panel` · `src/web` servidor y páginas · `src/nube` Cloudflare
- `public/` pantallas de la tienda; `public/panel-js/` una pieza por sección del panel.
- Para cambiar categorías: `src/catalogo/categorias.js`. Para agregar sinónimos: `SINONIMOS` en `src/catalogo/buscador.js`.
