# GROW Envíos: análisis antes de cambiar nada

Fecha: 29 de diciembre de 2026. Se revisó la versión que estaba en la carpeta (rama `app-laptop`), sin tocarla.

## Cómo se midió
- `pruebas/tareas.js` hace las 5 tareas de un cliente nuevo en un celular de 390 px y cuenta toques, campos y tropiezos.
- `herramientas/diezmil.js` carga 10,000 productos simulados en una base temporal.
- `herramientas/milpedidos.js` carga 3,000 pedidos simulados.
- Los segundos son de una prueba automática en esta computadora: sirven para comparar, no son lo que tarda una persona.

## Las tareas de un cliente nuevo

| Tarea | Toques | Campos | Dónde se confunde o se va |
|---|---|---|---|
| Buscar unos tenis | 7 | 3 | «zapatillas» y «tennis» dan 0 resultados |
| Comparar 3 parecidos | 11 | 1 | No se pueden ver juntos; hay que recordar los datos |
| Comprar por primera vez | 10 | 10 | Lo obliga a crear una cuenta con contraseña |
| Seguir el pedido | 2 | 0 | Bien |
| Devolver | 4 | 1 | El botón está al final del pedido, debajo de todo |
| **Total** | **34** | **15** | **4 tropiezos** |

## Velocidad con muchos datos

| Medida | Antes |
|---|---|
| Encender la tienda con 10,000 productos | 22.9 s |
| Lo que baja el celular para ver la portada | 2,569 KB |
| Sincronizar existencias | No terminó en 6 minutos (se detuvo la prueba) |
| Abrir el panel con 3,000 pedidos | 1.0 a 1.2 s y 431 KB |

## Los 15 problemas principales

Gravedad: **alta** = se pierden ventas o datos; **media** = estorba o será grave al crecer; **baja** = molesta.

| # | Qué pasa | A quién afecta | Gravedad | Solución |
|---|---|---|---|---|
| 1 | No se puede comprar sin crear una cuenta y una contraseña. | Todo cliente nuevo | Alta | Comprar con solo el correo. Crear la cuenta después, si quiere. |
| 2 | La búsqueda solo encuentra la palabra exacta: «zapatillas», «tennis» o «cinturón» no dan nada. | Quien busca | Alta | Sinónimos, plurales, errores de escritura y opciones parecidas. |
| 3 | Si el pedido pasa el límite de aduana, el carrito solo ofrece un botón que lo **vacía entero**. | Quien compra varias cosas | Alta | Mostrar el carrito completo, explicar el límite y dejar quitar un producto. |
| 4 | La cédula o pasaporte queda guardada sin cifrar en el navegador, junto con la dirección. | Quien compra en una computadora compartida | Alta | Direcciones cifradas en el servidor. En el navegador, solo mientras la ventana está abierta. |
| 5 | Al sincronizar existencias la base revisa toda la tabla por cada producto. Con 10,000 productos la tienda se congela. | Todos, al crecer | Alta | Índice en la base y escribir solo lo que cambió. |
| 6 | El celular baja el catálogo completo para ver la portada (2.5 MB con 10,000 productos). | Quien tiene internet lento | Alta | Pedir por páginas; la búsqueda y los filtros se hacen en el servidor. |
| 7 | Cualquier cambio en el panel recalcula todos los precios de todos los países. | Tú y los clientes que estén comprando | Media | Recalcular solo el producto que cambió. |
| 8 | Las categorías no tienen subcategorías y hay productos fuera de lugar: velas en Belleza, un espejo de baño en Belleza, un juego de mesa en Deportes. | Quien explora | Media | Categoría, subcategoría y producto. Cada artículo en su sitio. |
| 9 | No se pueden comparar productos ni ver parecidos. | Quien duda | Media | Comparar hasta 3 lado a lado y sugerir parecidos. |
| 10 | La dirección se escribe de nuevo si se cierra la ventana antes de pagar, y no hay lista de direcciones. | Clientes que repiten | Media | Guardar el borrador y una libreta de direcciones. |
| 11 | El buscador desaparece fuera del inicio y no hay ruta visible para volver a la categoría. | Quien navega | Media | Buscador en todas las pantallas y ruta «Inicio › Cocina › Ollas». |
| 12 | No hay datos de contacto, ni página de envíos y costos, ni forma de preguntar por un producto. | Quien desconfía | Media | Página de contacto, de envíos y costos, y preguntas en cada producto. |
| 13 | El panel carga todo junto (300 pedidos, registro, avisos), no tiene búsqueda y cambia los productos de uno en uno. | Tú | Media | Secciones que cargan aparte, búsqueda rápida y cambios en grupo. |
| 14 | Todo el servidor web está en un solo archivo con líneas muy largas; la lista de páginas está repetida en dos archivos. | Quien arregle la app | Media | Separar catálogo, carrito, pagos, pedidos, proveedores y usuarios. |
| 15 | No hay «comprar otra vez» ni reseñas; las devoluciones están escondidas al final del pedido. | Clientes que vuelven | Baja | Reunirlo en Cuenta. Reseñas solo de compras reales; mientras no haya, «Nuevo». |

## Otras cosas que conviene saber
- Las fotos actuales son de la colección **Amazon Berkeley Objects**: tienen licencia libre (CC BY 4.0) y crédito puesto, pero son fotos de Amazon. Hay que cambiarlas por las del proveedor real antes de vender.
- No se puede recuperar la contraseña porque todavía no hay servicio de correo.
- Los textos legales son borradores y necesitan un abogado.
