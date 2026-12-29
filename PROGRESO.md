# GROW Envíos: avance

Última actualización: 29 de diciembre de 2026. **Modo demo (no cobra ni envía).**
Las mejoras de abajo están **publicadas** (29/12, commit 4fd0b8b de la rama `mejoras`). La rama `mejoras` está subida a GitHub; la rama que GitHub muestra al entrar sigue siendo `nube` (versión anterior).

## Mejoras para calidad profesional (rama `mejoras`)
- [x] Copia de antes: `OneDrive\Documentos\Grow envios - copia antes de mejoras` y `%LOCALAPPDATA%\GROW-Envios-copia-antes-de-mejoras`.
- [x] Inicio: buscador fijo con sugerencias e historial, 4 anuncios, categorías con foto, Ofertas de hoy, Menos de US$10, Novedades y Para ti. 2 columnas en celular, 3 en tableta y 5 en laptop, cargando al bajar.
- [x] Ofertas: historial de precios, porcentaje calculado en el servidor, contador solo si hay final, precio normal al vencer. Se crean en el panel, con aviso de pérdida.
- [x] Catálogo de 200 productos (20 por categoría) con 3 fotos, variantes, medidas, costo, existencias y entrega. Filtros y orden. Origen de las fotos en RECURSOS.md.
- [x] Seguimiento: pestañas, fecha estimada grande, línea de tiempo, mapa de ciudades, número para copiar, varios paquetes, atrasos, avisos, «Lo recibí», «Tengo un problema» y Ayuda. En la demo se simula y se dice.
- [x] Probado en 360, 390, 768 y 1440 px (`pruebas/recorrido.js`) y en la nube simulada en la computadora (`wrangler dev`), incluida la actualización sobre datos de la versión anterior.
- [x] Capturas en `capturas/antes-mejoras` y `capturas/despues-mejoras`; comparación en `capturas/mejoras-antes-y-despues-celular.png` y `-laptop.png`.
- [x] Velocidad de la primera pantalla en celular simulado (8 medidas): mediana 1.98 s; 7 por debajo de 2.2 s y 1 de 2.68 s. La versión anterior: mediana 1.75 s y una de 2.59 s.
- [x] Últimas pruebas (29/12): recorrido 212 de 212, sistema 8 de 8, 30 pedidos 24 de 24, prueba web, navegador 25 de 25 y la nube simulada.

### Límites que conviene saber
- En la República Dominicana salen 198 de 200: el altavoz de radio no se vende allí por sus reglas y un producto de hogar queda fuera como antes. En España salen 197.
- El «precio anterior» sale del historial que empieza al cargar el catálogo. Antes de vender de verdad conviene exigir un tiempo mínimo de historial.
- Los pedidos hechos antes de la actualización marcan su avance, pero sin fecha en los pasos ya pasados (no se inventa).
- En 12 productos la 2.ª o 3.ª foto es un acercamiento de la principal, y en 22 se borró una marca con retoque.
- La compra demo no tiene transportista real: ver docs/PROVEEDORES.md.

## Versión anterior (publicada)

### Hecho
- [x] Recorrido: compra > pago confirmado > proveedor > pedido > seguimiento > aviso > entrega o devolución.
- [x] Países: RD, Estados Unidos y España encendidos. MX, CO, PR, CL, CA, GB, FR, IT y DE apagados y bloqueados.
- [x] 2 proveedores simulados, con respaldo. Investigación en docs/PROVEEDORES.md.
- [x] Precio final desglosado; bloquea la venta sin ganancia.
- [x] Sin pedidos dobles, reintentos, paquetes separados, atraso, perdido, cancelación y reembolso.
- [x] Panel: problemas primero, ganancia real, países, proveedores, productos, avisos, registro.
- [x] Segundo paso con el teléfono, datos cifrados, reglas de fraude, registro encadenado, copia diaria.
- [x] Marca GROW Envíos (nombre, colores, lema, instalación). Separada de GROW Gestión de Ventas.
- [x] 30 pedidos simulados y 8 pruebas del sistema; recorrido en Chrome con tamaño de celular.
- [x] Rediseño de la tienda y del panel.
- [x] Logo de Marco puesto en la app y en los iconos.
- [x] 60 fotos nuevas con licencia libre (CC BY 4.0, con crédito).
- [x] Primera pantalla por debajo de 2.5 s en celular simulado (el servidor ahora comprime lo público).
- [x] Publicada en modo demo: https://grow-envios.whatsapp-servidor.workers.dev (Cloudflare gratis, rama `nube`).

## Pendiente
- [ ] Decidir si GitHub muestra `mejoras` al entrar (hoy muestra `nube`).
- [ ] Acelerar más el inicio: en la tienda publicada, en celular simulado, dio 2.08, 2.72 y 3.03 s (la meta es menos de 2.5 s).
- [ ] Cambiar las fotos de muestra por las del proveedor real antes de vender.
- [ ] Probar en un celular de verdad y en iPhone (diseño, velocidad e instalación).
- [ ] Todo lo de docs/VENDER-DE-VERDAD.md.

## Decisiones
- Proyecto en `OneDrive\Documentos\Grow envios`. La versión anterior al rediseño está en la rama `demo` (etiqueta `antes-del-rediseno`).
- Claves, base de datos y copias en `%LOCALAPPDATA%\GROW-Envios` (fuera de OneDrive).
