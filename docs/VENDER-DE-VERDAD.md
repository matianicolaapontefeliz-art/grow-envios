# Lo que falta para vender de verdad

Nada de esto se hace sin permiso de Marco; varias cosas cuestan dinero.

1. **Negocio y legal:** registro, contador (ver IMPUESTOS-Y-ADUANAS.md), abogado para términos, privacidad y devoluciones (son borradores).
2. **Marca:** confirmar que "GROW Envíos" se puede usar; logos definitivos.
3. **Proveedor real:** cuenta, productos, fotos con permiso, precios y pruebas en su modo de prueba.
4. **Cobro real:** contrato con una pasarela que opere en tu país. La tarjeta se escribe en la página de ellos. Cambiar `src/pagos/`.
5. **Devoluciones de dinero:** con pasarela real, ponerlas en la cola de tareas (hoy se hacen en el mismo paso porque son simuladas).
6. **Correos:** servicio de envío y dominio; hoy solo quedan en el panel.
7. **Publicar:** servidor con https, `ORIGEN` en `.env`, quitar los botones y rutas de la demo (`/api/demo/pagar`, pasarela, fallos simulados) y el candado de modo demo en `config.js`.
8. **Seguridad:** revisión por otra persona; correo verificado y recuperar contraseña para clientes; captcha contra cuentas falsas.
9. **Copias:** hoy quedan en la misma computadora. Guardar otra fuera, y la clave aparte.
10. **Cambio de moneda y comisiones** actualizados (hoy son de ejemplo).
11. **Probar** en celulares reales (Android e iPhone) y hacer compras pequeñas reales antes de abrir.
