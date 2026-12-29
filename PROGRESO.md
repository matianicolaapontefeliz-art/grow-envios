# GROW Envíos: avance

Última actualización: 28 de diciembre de 2026. **Modo demo. Publicada en internet (no cobra ni envía).**

## Hecho
- [x] Recorrido: compra > pago confirmado > proveedor > pedido > seguimiento > aviso > entrega o devolución.
- [x] Países: RD, Estados Unidos y España encendidos. MX, CO, PR, CL, CA, GB, FR, IT y DE apagados y bloqueados.
- [x] 2 proveedores simulados, con respaldo. Investigación en docs/PROVEEDORES.md.
- [x] Precio final desglosado; bloquea la venta sin ganancia.
- [x] Sin pedidos dobles, reintentos, paquetes separados, atraso, perdido, cancelación y reembolso.
- [x] Panel: problemas primero, ganancia real, países, proveedores, productos, avisos, registro.
- [x] Segundo paso con el teléfono, datos cifrados, reglas de fraude, registro encadenado, copia diaria.
- [x] Marca GROW Envíos (nombre, colores, lema, instalación). Separada de GROW Gestión de Ventas.
- [x] 30 pedidos simulados y 8 pruebas del sistema; recorrido en Chrome con tamaño de celular.
- [x] Rediseño de la tienda y del panel (rama `rediseno`, sin guardar en commit, sin publicar).
- [x] Logo de Marco puesto en la app y en los iconos.
- [x] 60 fotos nuevas con licencia libre (CC BY 4.0, con crédito).
- [x] Primera pantalla por debajo de 2.5 s en celular simulado (el servidor ahora comprime lo público).
- [x] Publicada en modo demo: https://grow-envios.whatsapp-servidor.workers.dev (Cloudflare gratis, rama `nube`).

## Pendiente
- [ ] Cambiar las fotos de muestra por las del proveedor real antes de vender.
- [ ] Probar en un celular de verdad y en iPhone (diseño, velocidad e instalación).
- [ ] Todo lo de docs/VENDER-DE-VERDAD.md.

## Decisiones
- Proyecto en `OneDrive\Documentos\Grow envios`. La versión anterior al rediseño está en la rama `demo` (etiqueta `antes-del-rediseno`).
- Claves, base de datos y copias en `%LOCALAPPDATA%\GROW-Envios` (fuera de OneDrive).
