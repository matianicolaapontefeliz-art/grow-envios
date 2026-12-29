# Proveedores con conexión oficial

Revisado el 28/12/2026. No he abierto ninguna cuenta ni contratado nada.

## CJdropshipping — el primero que probaría
Documentación oficial leída: [pedidos](https://developers.cjdropshipping.com/en/api/api2/api/shopping.html) · [límites](https://developers.cjdropshipping.com/en/api/api2/standard/points.html) · [avisos](https://developers.cjdropshipping.com/en/api/api2/api/webhook.html)
- Repetir el mismo `orderNumber` devuelve el pedido existente (protege contra duplicados).
- Tiene modo de prueba (`isSandbox=1`).
- Avisa el seguimiento a una dirección pública https, firmado. **No reintenta** los avisos fallidos: hay que seguir consultando.
- Límite por "puntos": 50,000 al día más 100 por cada US$1 comprado.
- **Suspende la conexión tras 30 días sin compras.**

## BigBuy — interesante para España
[Guía de su API](https://www.bigbuy.eu/public/doc/Guia_API_BigBuy_EN.pdf). Sus páginas no me dejaron leerlas, así que **esto está sin confirmar**:
- Se valida el pedido antes de crearlo y admite tu referencia propia.
- Fuentes de terceros dicen que pide un paquete de pago (una reseña habla de 120 € al mes).
- La prueba (sandbox) no traería catálogo.

## AliExpress
Tiene plataforma oficial, pero la de pedidos requiere aprobación. No pude leer las condiciones ([portal](https://openservice.aliexpress.com/)).

## Cómo conectar uno
1. Crear `src/proveedores/<nombre>.js` con: `atiende`, `ofertas`, `crear`, `consultar`, `cancelar` (contrato explicado en `index.js`).
2. Sumarlo a `CONEXIONES` y enlazar tus productos con sus códigos (tabla `enlaces`).
3. `crear` con la misma referencia debe devolver el mismo pedido. Si el proveedor no lo garantiza, primero hay que consultar antes de repetir.
4. Errores: `sin_conexion` solo si es seguro que no salió; ante la duda, `sin_respuesta`.

## Seguimiento con un transportista real
La app ya sabe mostrarlo; falta quién le mande los datos. `consultar(ref)` debe devolver:

| Campo | Qué es |
|---|---|
| `estado` | `recibido`, `enviado`, `en_pais`, `aduana`, `reparto`, `entregado` o `cancelado` |
| `guia`, `transportista` | Número de seguimiento y nombre de la empresa |
| `url` (opcional) | Página `https` del transportista para esa guía. Sin ella, se abre la página de prueba |
| `eventos` (opcional) | Lista `{ paso, cuando, lugar }` para la línea de tiempo. No se inventan fechas ni lugares |
| `motivo` y `nuevaFecha` (opcionales) | Solo si va atrasado: el cliente ve el motivo, la fecha nueva y qué puede hacer |

- El mapa usa la lista de ciudades (`ruta`) que declara `atiende(pais)`. No es una ubicación en vivo.
- La forma de traducir los estados del transportista a los de arriba va en el archivo de ese proveedor.
- Los botones de «Simular» solo aparecen con proveedores de prueba.

## Cobros
- **Stripe no incluye a República Dominicana** en [su lista de países](https://stripe.com/global) (España y EE. UU. sí).
- PayPal aparece para RD en sus [códigos de país](https://developer.paypal.com/api/rest/reference/country-codes/); falta confirmar la cuenta de negocio.
- AZUL (Banco Popular) tiene [conexión para comercios](https://www.azul.com.do/Pages/en); no revisé sus condiciones.
