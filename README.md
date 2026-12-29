# GROW Envíos

Compra fácil. Te llega a casa.

**Versión de prueba: no cobra, no compra a proveedores y no manda correos.**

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
- **Resumen**: "Avanzar los envíos un paso" mueve los paquetes hasta entregados.

## Instalar en un celular Android sin publicar
No lo he probado en un teléfono real. Con cable USB y la depuración USB activada: en Chrome de la computadora abre `chrome://inspect/#devices`, entra en "Port forwarding", agrega `4330` → `localhost:4330`, y en el celular abre `http://localhost:4330` > menú > Instalar app.

## Comandos
- `npm run pruebas` — pruebas del sistema
- `npm run simular` — los 30 pedidos, con el resultado uno por uno
- `npm run respaldo` — copia cifrada ahora
- `node src/respaldos.js recuperar <copia> <archivo-nuevo>`
- `node pruebas/recorrido.js <carpeta de playwright-core>` — buscar, filtrar, comprar, seguir y devolver en 360, 390, 768 y 1440 px
- `node pruebas/navegador.js <carpeta de playwright-core>` — recorrido en celular simulado, con capturas en `capturas/navegador`
- `python herramientas/logos.py` — vuelve a sacar los logos e iconos desde `herramientas/logo-original.png`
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
Reemplaza `herramientas/logo-original.png`, corre `python herramientas/logos.py`, revisa el resultado y reinicia. El programa está ajustado a la forma del logo actual: con otro dibujo puede necesitar cambios.
