# GROW Envíos: avance

Última actualización: 29 de diciembre de 2026. **Modo demo (no cobra ni envía).**
Lo publicado es la rama `mercado` (29/12, commit 68f390d, versión b6bc42fb, con permiso de Marco), subida también a GitHub. Antes estuvo publicada `nitidez` (commit 811b8e4, versión 5120d34f). Las mejoras de más abajo se publicaron antes (29/12, commit 4fd0b8b de la rama `mejoras`). La rama `mejoras` está subida a GitHub y es la principal del repositorio; `nube` queda con la versión anterior.

## Rediseño «Un mercado que se mueve» (rama `mercado`, publicada en modo demo el 29/12)
- [x] Publicado con permiso de Marco: commit 68f390d, versión b6bc42fb. Para volver al diseño anterior: `npx wrangler rollback 5120d34f-674f-4dee-8561-d38bcc94cc9a`. En la tienda publicada: 599 de 599 archivos iguales, y vista rápida, agregar, quitar, deshacer y abrir el pago probados en 390 y 1440 px.
- [x] Copia de antes: carpeta `GROW-Envios-copia-antes-de-mercado` y etiqueta `antes-de-mercado`.
- [x] Estilos nuevos en `public/mercado.css`; formas y colores de cada categoría en `public/formas.js`; vista rápida en `public/vista.js`. El panel no cambia.
- [x] 144 productos recortados con `herramientas/recortes.py` (lista en `datos/recortes.txt`). Los que no salieron limpios van sobre una hoja blanca.
- [x] Catálogo, carrito, inicio, producto, pago, pedidos y cuenta. Capturas en `capturas/mercado`.
- [x] Frase nueva: «Se te antoja, te llega.» (también en los avisos y al instalar la app).
- [ ] No hay barra de envío gratis: esa oferta no existe en la tienda.
- [ ] 56 productos no tienen recorte y casi todos los productos tienen un solo color anotado: se arregla con las fotos y datos del proveedor.
- [ ] Falta probar en un celular real.

Pruebas del 29/12: `recorrido.js` completo en 360, 390, 768, 1440, 2560 y 3840 px; `dificil.js` 20 de 20; `navegador.js` 28 de 28; motor de Safari 25 de 25; sistema y tienda 17 de 17; `simular30.js` 24 de 24; nube simulada completa.

## Nitidez en todas las pantallas (rama `nitidez`, publicada en modo demo el 29/12)
- [x] Las 4784 fotos nuevas responden bien en la página publicada, revisadas una por una.
- [x] Ajuste guardado, publicado y en GitHub el 29/12 con permiso de Marco. Los 1225 archivos nuevos responden bien en la tienda publicada:
  - Medidas de 600 px (tarjetas en celular) y 240 px (círculos): el celular baja menos.
  - Las fotos de 240 y 600 px también se guardan para verse sin señal (`public/sw.js`): 20 de 20 en la portada con la señal cortada.
  - Círculos de Ropa y Belleza: el producto salía cortado; ahora usan ropa-4 y belleza-3.
  - `pruebas/navegador.js` ya no da falsas alarmas en Safari. Para correrlo hace falta el motor webkit que pida la versión de playwright-core.
- [x] Copia de antes: `OneDrive\Documentos\Grow envios - copia antes de nitidez` (idéntica a lo publicado).
- [x] 600 fotos de producto rehechas desde el original en 400, 600, 800, 1200 y 2000 px (AVIF y WebP). Ninguna se agranda. 490 llegan a 2000 px y 32 quedan entre 1900 y 1999.
- [x] 4 anuncios nuevos con fotos CC0 de hasta 3840 px. Logo e iconos en SVG. Zoom en la página de producto.
- [x] Columnas: 2 en celular, 3 en tableta, 5 en laptop, 6 en 2K y 8 en 4K. Letra de 16 a 26 px según la pantalla. Líneas de 78 letras como mucho.
- [x] Las fotos fuera de la primera pantalla esperan su turno; cada una reserva su espacio y muestra una vista previa suave.
- [x] El texto de 6 productos cambió porque su foto es de un modelo parecido (tecnologia-19, mascotas-1, 4, 8 y 9, juguetes-20). La base se corrige sola una vez al abrir.
- [ ] 78 fotos quedan por debajo de 1900 px: su original libre no da más. La lista sale al final de `python herramientas/fotos.py`. Las 7 más chicas (menos de 800 px): deportes-4-3, juguetes-5-2, juguetes-5-3, mascotas-5-3, ropa-6-2, ropa-6-3 y belleza-16-3.
- [ ] En los crayones (juguetes-19) y en letras muy pequeñas de otras fotos todavía se ve la marca. Se resuelve con las fotos del proveedor.

| Medida (celular 3x) | Antes | Ahora |
|---|---|---|
| Fotos borrosas en 4 páginas | 138 | 0 |
| Primera pantalla, internet de celular: inicio / producto (3 medidas de cada una; «antes» en la computadora, «ahora» en la tienda publicada) | 1.67 a 2.09 s / 1.82 a 2.08 s | 2.10 a 2.20 s / 2.03 a 2.14 s |
| Peso al abrir: inicio / lista / producto | 209 / 175 / 141 KB | 248 / 272 / 184 KB |

Los tiempos de `herramientas/velocidad.js` anteriores a esta tabla salían más altos: también esperaban fotos de más abajo, que aún no se ven. Corregido el 29/12; no comparar con los viejos. Medir con la computadora desocupada: con el procesador al 100 % llegó a dar 5.8 s.

Pruebas: `recorrido.js` 494 de 494 (360, 390, 768, 1440, 2560 y 3840 px), `dificil.js` 20 de 20, `navegador.js` 28 de 28, sistema y tienda 17 de 17, `simular30.js` 24 de 24, nube simulada 50 de 50. Motor de Safari en tamaño de iPhone 25 de 25. Repetidas el 29/12 con el ajuste puesto. Capturas en `capturas/nitidez`.

## Estructura nueva (rama `estructura`, publicada en modo demo)
- [x] Copia de antes: `OneDrive\Documentos\Grow envios - copia antes de estructura` y `%LOCALAPPDATA%\GROW-Envios-copia-antes-de-estructura`.
- [x] Análisis con los 15 problemas principales en `ANALISIS.md`. Los 15 están atendidos.
- [x] Organización: 10 categorías con subcategorías, ruta para volver, buscador y el mismo menú en todas las pantallas. Toda pantalla importante queda a 2 toques o menos.
- [x] Búsqueda con sugerencias, sinónimos, plurales y errores de escritura. Filtros según la categoría. Sin resultados, ofrece parecidos.
- [x] Producto en el orden pedido, comparar hasta 3, preguntas, y reseñas solo de compras recibidas («Nuevo» mientras no haya; las de prueba nunca se publican).
- [x] Carrito: guardar para después, cantidades, envío, aduana e impuestos a la vista. Comprar sin cuenta en 3 pasos. No repite pedidos aunque se corte la señal.
- [x] Cuenta: pedidos, comprar otra vez, direcciones cifradas, devoluciones, avisos y ayuda. Páginas de contacto y de envíos y costos.
- [x] Panel: Hoy (lo que necesita atención), Ventas, Pedidos, Productos, Ofertas, Clientes, Proveedores y Ajustes. Búsqueda rápida y cambios en grupo.
- [x] Código separado en catálogo, carrito, pagos, pedidos, proveedores, usuarios y panel. Índices en la base.

### Antes y después
| Medida | Antes | Ahora |
|---|---|---|
| Buscar unos tenis (toques / campos) | 7 / 3 | 3 / 1 |
| Comparar 3 parecidos | 11 / 1 | 6 / 1 |
| Comprar por primera vez | 10 / 10 | 9 / 8 |
| Seguir el pedido | 2 / 0 | 2 / 0 |
| Devolver | 4 / 1 | 4 / 1 |
| **Total de las 5 tareas** | **34 toques, 15 campos, 4 tropiezos** | **24 toques, 11 campos, 0 tropiezos** |
| Tiempo de la prueba automática | 17.1 s | 12.0 s |
| Lo mismo con internet lento | 50.8 s | 39.1 s |
| Primera pantalla, celular simulado (inicio / producto) | 2.30 / 2.19 s | 1.57 / 1.97 s |
| Datos de la portada con 10,000 productos | 2,569 KB | 9 KB |
| Encender con 10,000 productos (primera vez / después) | 22.9 s / sin medir | 8.4 s / 1.5 s |
| Sincronizar existencias de 10,000 productos | no terminó en 6 min | 4.0 s |
| Abrir el panel con 3,000 pedidos | 957 a 1,198 ms, 431 KB | 62 a 64 ms, 1 KB |

Los segundos son de pruebas automáticas en esta computadora: sirven para comparar, no son lo que tarda una persona. Cada velocidad se midió una o dos veces.

### Pruebas (29/12)
- Tienda completa en 360, 390, 768 y 1440 px: 328 de 328 (`pruebas/recorrido.js`).
- Teclado, internet lento, señal cortada al confirmar, doble toque y cambios en grupo: 20 de 20 (`pruebas/dificil.js`).
- Servidor: 17 de 17 (`npm run pruebas`). 30 pedidos simulados: 24 de 24. Celular simulado: todo bien.
- Versión de nube encendida solo en la computadora: todo bien.
- Una copia de los datos reales abre bien, sin cambiar nada de lo que había, y la versión anterior la puede volver a abrir.

### Falta o no se pudo probar
- [ ] Celulares reales, iPhone y lector de pantalla.
- [ ] Cobro, proveedores, transportista y correos reales: siguen simulados. Sin correo no se recupera una contraseña.
- [ ] Poner el correo o WhatsApp de contacto en Panel > Ajustes.
- [ ] Con 10,000 productos solo se midió la versión de la computadora, no la de Cloudflare.
- [x] Tienda publicada probada como cliente: buscar, comprar sin cuenta, cancelar y borrar los datos de prueba. 17 de 17.
- [x] Antes de publicar se probó en local que una base de la versión anterior conserva su cuenta, pedido y favoritos.
- [ ] Entrar al panel en la tienda publicada: solo se comprobó que está cerrado sin clave.
- [ ] Velocidad de la tienda publicada en celular simulado: el inicio dio 3.06, 1.76 y 2.42 s, y el producto 2.52, 2.31 y 2.40 s. La meta es menos de 2.5 s siempre.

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

## App para la laptop (rama `app-laptop`, sin guardar en GitHub)
- [x] Acceso **GROW Envios** en la carpeta: ventana propia con Edge, sin ventana negra, se apaga al cerrar.
- [x] Probado: doble clic, segundo doble clic, cerrar, aviso si hay una versión vieja abierta y un duplicado de los datos reales.

## Pendiente
- [x] (Resuelto el 29/12, ver la tabla de nitidez.) Acelerar más el inicio: en la tienda publicada, en celular simulado, dio 2.08, 2.72 y 3.03 s (la meta es menos de 2.5 s).
- [ ] Cambiar las fotos de muestra por las del proveedor real antes de vender.
- [ ] Probar en un celular de verdad y en iPhone (diseño, velocidad e instalación).
- [ ] Todo lo de docs/VENDER-DE-VERDAD.md.

## Decisiones
- Proyecto en `OneDrive\Documentos\Grow envios`. La versión anterior al rediseño está en la rama `demo` (etiqueta `antes-del-rediseno`).
- Claves, base de datos y copias en `%LOCALAPPDATA%\GROW-Envios` (fuera de OneDrive).
