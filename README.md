# GROW Envíos

Compra fácil. Te llega a casa.

**Versión de prueba: no cobra, no compra a proveedores y no manda correos.**

## Abrir
1. Doble clic en **Abrir GROW Envios.bat**.
2. La primera vez la ventana negra muestra tu **clave del panel** y la clave para Google Authenticator. Guárdalas: no se repiten.
3. Tienda: `http://localhost:4330` · Panel: `http://localhost:4330/panel`

Si pierdes la clave: cierra la ventana y abre **Crear clave nueva del panel.bat**.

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
- `node pruebas/navegador.js <carpeta de playwright-core>` — recorrido en celular simulado y capturas
- `python herramientas/logos.py --solo-tamanos` — después de poner tus logos en `public/`

## Carpetas
`src/` sistema · `src/proveedores/` conexiones · `public/` app y panel · `datos/` catálogo · `docs/` investigación

Las claves están en `%LOCALAPPDATA%\GROW-Envios\.env`. Sin ese archivo no se pueden leer los datos ni las copias.

## Cambiar de logo
Reemplaza `public/grow-envios-logo.png` y `public/grow-envios-icono.png` (cuadrado, 1024×1024), corre el comando de arriba y reinicia.
