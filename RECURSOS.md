# Recursos de GROW Envíos

## Fotos de productos

- **Colección:** Amazon Berkeley Objects (ABO) — https://amazon-berkeley-objects.s3.amazonaws.com/index.html
- **Licencia:** Creative Commons Atribución 4.0 (CC BY 4.0) — https://creativecommons.org/licenses/by/4.0/
- **Crédito:** Amazon.com. La licencia permite usarlas, también para vender, **si se da este crédito** y se dice que se cambiaron. El crédito está en la app, en «Créditos de fotos».
- **Cambios hechos:** recorte, fondo blanco, producto centrado y ocupando lo mismo, en 400, 600, 800, 1200 y 2000 px (AVIF y WebP). **Ninguna se agranda:** si el original no llega a 2000 px, la más grande es la suya propia. Donde se indica, se borró una marca, se quitó el reflejo o se hizo un acercamiento de la foto principal.
- **Cómo rehacerlas:** `python herramientas/fotos.py` (lee `datos/fotos.json`; guarda los originales en `%LOCALAPPDATA%\GROW-Envios-fotos-originales`). La medida más grande de cada una queda en `datos/fotos-listas.txt`.
- Las 10 imágenes de categoría (`public/fotos/cat-*`) salen de estas mismas fotos.

200 productos, 600 fotos. En 13 productos la 2.ª o 3.ª foto es una parte recortada de otra; en 30 se borró una marca.

**Antes de vender de verdad:** estas fotos son de muestra. No son del producto exacto que mandará tu proveedor; hay que cambiarlas por las suyas. Borrar una marca de una foto no cambia de quién es el producto: en la venta real no se puede ofrecer un producto de marca como si no lo fuera.

## Fotos de los anuncios de la portada

Dominio público (CC0 1.0): se pueden usar para vender, sin pagar y sin dar crédito. Vienen de Unsplash, guardadas en Wikimedia Commons cuando esa página las daba con CC0. Se preparan con `python herramientas/anuncios.py`.

| Anuncio | Autor | Página | Original | Cambios |
|---|---|---|---|---|
| Ofertas de la semana | freestocks.org | https://commons.wikimedia.org/wiki/File:Shopping_freak_(Unsplash).jpg | 5185 × 3457 | recorte (sin la cara) |
| Novedades | Manki Kim | https://commons.wikimedia.org/wiki/File:Simple_Sneakers_(Unsplash).jpg | 5337 × 3558 | recorte |
| Hogar | Nathan Fertig | https://commons.wikimedia.org/wiki/File:Cat_with_window_in_wooster_(Unsplash).jpg | 6000 × 4000 | recorte |
| Tecnología | Lee Campbell | https://commons.wikimedia.org/wiki/File:Lee_Campbell_2017-01-17_(Unsplash).jpg | 4096 × 2732 | recorte y marca borrada |

## Otros recursos

- **Letra Figtree:** licencia SIL Open Font License 1.1.
- **Letra Sansita (títulos):** The Sansita Project Authors, Omnibus-Type, SIL Open Font License 1.1 (`public/fuentes/OFL-sansita.txt`). Recortada a las letras del español y el inglés.
- **Productos recortados (`public/fotos/recorte`):** son las mismas fotos de ABO de la lista de abajo, con el fondo quitado.
- **Formas de cada categoría y canasta del carrito vacío:** dibujos hechos para GROW Envíos, en SVG.
- **Iconos y dibujo del recorrido:** hechos para GROW Envíos, en SVG.
- **Logo:** el de GROW Envíos, puesto por Marco. Está redibujado en SVG (`public/logo.svg`, `public/icono.svg`) con las medidas del original; sus letras son Poppins Bold (SIL Open Font License 1.1) convertidas en trazos.

## Origen de cada foto

Para ver una foto original: en la lista de imágenes de ABO se busca el identificador; la ruta exacta está en `datos/fotos.json`.

| Producto | Nombre | Anuncio en ABO | Imágenes (1.ª, 2.ª, 3.ª) | Cambios extra |
|---|---|---|---|---|
| ropa-1 | Vestido camisero de hojas | B07L5C7P4V | 9169Julq8JL, A1IQy7hODwL, 91SWjT2iQ8L |  |
| ropa-2 | Leggings de tiro alto | B07GS1HV99 | 61D65e6ElHL, 61Am7B4JT6L, 61wZwqLkWjL |  |
| ropa-3 | Gorra lisa azul marino | B07YGJZSY6 | 81gzzYrxZaL, 81cQVHtpCsL, 81VhRfSr0BL |  |
| ropa-4 | Bufanda larga con flecos | B07RC6TMQ6 | 81yE9fQQe4L, 91jXM+sY17L, 71sgXLNJc1L |  |
| ropa-5 | Sombrero tejido con lazo | B08DKWTN5V | 71sOFRLwGYL, recorte de la principal, recorte de la principal | 2.ª o 3.ª foto recortada |
| ropa-6 | Medias de lana jaspeadas | B08GFD4JFH | 71uwVpjrX2L, recorte de la principal, recorte de la principal | 2.ª o 3.ª foto recortada |
| ropa-7 | Sombrero de playa de ala ancha | B07VS465TL | 81SKE5CBwPL, 81kMs0ZhcuL, A10PLZihE4L |  |
| ropa-8 | Gorra de algodón color arena | B07YGK5G9D | 81SZNw0BbLL, 815rzSY4apL, 81wAZUCGC3L |  |
| ropa-9 | Pañuelo manta negro con flecos | B07RB63HP2 | 71xR0xPS9yL, 71zwiCRDCaL, 81AKHbM0H0L |  |
| ropa-10 | Set gorro con pompón y bufanda | B07DJ2M9YR | 71WHjfWcOQL, 71q95-dT89L, 71fpot-V4XL |  |
| ropa-11 | Set gorro y bufanda de trenzas | B07DJ26XFD | 71MDxsS+mvL, 712+giJaODL, 61HFQ7OU-cL |  |
| ropa-12 | Bufanda ancha tejida | B07QKCKMVR | 81Cg3QuJIgL, 714CTd+KayL, A1PL83PleUL |  |
| ropa-13 | Correa de vestir negra | B07FZ3JLWR | 717IONK7V9L, 81KgTyicgEL, 71wnDSwkkFL |  |
| ropa-14 | Correa reversible negra y marrón | B07FZBTKHC | 81FWX9yfoJL, 71u6ygJcwNL, 81ZjDUYQWXL |  |
| ropa-15 | Correa tejida elástica azul | B07FZSFBL4 | 81tR5Wf4CgL, 81LDwMjyV+L, 81-39WJlmVL |  |
| ropa-16 | Correa de mujer con hebilla redonda | B07VGB9GMS | 71mpE3wdJXL, 81MEKIIy0xL, 91VfPElf5ML |  |
| ropa-17 | Poncho toalla con capucha | B088W8DVVT | 61aMEj6AitL, 51N4pwH8u-L, 61sCcgfcW7L |  |
| ropa-18 | Lentes de sol estilo aviador | B076W134MV | 61ihjfpQmLL, 61hSYNdAOCL, 61w6ZgGqhcL |  |
| ropa-19 | Lentes de sol grandes carey | B0764B2VFF | 61drW+JzaHL, 61Jz1BqtAXL, 61+4yK6VjaL |  |
| ropa-20 | Correa efecto cuero | B071W6RGYR | 81fhLkGXJJL, 81chKHbbX-L, 81xBx5EzGgL |  |
| calzado-1 | Tenis tejidos sin cordones | B07QH15Z3G | 61BJ9V+Z5aL, 61LrHNUMf2L, 815DLjHxpjL |  |
| calzado-2 | Tenis de lona rosados | B07YV75B7R | 715yofttkEL, 915YnvY0pbL, 81K+I0N5ZbL | reflejo quitado |
| calzado-3 | Sandalias de tiras finas | B07856RTF2 | 71+pNj-C1iL, 81Zi-b-MXtL, 81VGTC6TSIL | reflejo quitado |
| calzado-4 | Botas marrones con cordones | B07TJ1DKHF | 71oODJCTTnL, 91q9vGeBQHL, 91A3AuFTG9L | reflejo quitado |
| calzado-5 | Bolso grande de pajaritos | B07YXBSP79 | 81DBi9GQGHL, 81OYQw60seL, 71sgcCNAhFL |  |
| calzado-6 | Mochila de tres bolsillos | B07PGMSL4D | 81ctXTw6aDL, 81j4CjhlsAL, 91-J8SbZudL |  |
| calzado-7 | Tenis de lona beige | B07VS293PD | 813b0dqvK2L, 814gKr+xFAL, 8108gb39CML |  |
| calzado-8 | Flats negros tejidos | B082QKM62R | 516eCtuZjLL, 51ajng8x64L, 61vAiHeSkVL |  |
| calzado-9 | Mocasines formales color miel | B07WDYN5H6 | 81+MYBeScXL, 81mycb6G-zL, 71S6evzTQ+L |  |
| calzado-10 | Tenis altos blancos con tachuelas | B07H5YXS5R | 71mc8EvXe0L, 71WvhtihV9L, 71shYYaG+TL |  |
| calzado-11 | Sandalias de terciopelo con tacón | B076RJJHZB | 71-fXlJgO6L, 71RS5BAmn9L, 81V5iLkwgFL |  |
| calzado-12 | Sandalias planas negras | B07NQ419XX | 61LIBBbkxFL, 61dqdjXi8ML, 61mWjrN-ufL |  |
| calzado-13 | Bolso tote plateado | B078TC331S | 91dDZ-j9apL, 91y9KTiQ6FL, 91mDklM9fML |  |
| calzado-14 | Bolso cruzado amarillo | B07YXC6G6V | 91QvGd+oIDL, 91172-WPwhL, 81ZA9iNu7oL |  |
| calzado-15 | Bolso redondo naranja | B078M6S331 | 91gQ4KHyCdL, 91z4LOKoK6L, 81ntzO0Z0BL |  |
| calzado-16 | Juego de 2 maletas rígidas | B07CWQQPTG | 81wu5Vbrr1L, 91-s9ZAGAXL, 71RGMHFlHsL | marca borrada |
| calzado-17 | Cartera para pasaporte marrón | B01GGNW7QY | 91YHh0DRHVL, 81QQEDyRrBL, 813J24Wqj1L |  |
| calzado-18 | Pantuflas forradas chocolate | B0748R5KMH | 71rr52i9BXL, 71P8+Mby59L, 81G5O7EcmZL |  |
| calzado-19 | Alpargatas destalonadas lima | B06XPWHVWJ | 81mq49hHoAL, 81McvdOVZ1L, 81tTzaZtQEL |  |
| calzado-20 | Bolso deportivo azul | B07CTTQFBB | 91qGQePUmmL, 91RPrwKWLfL, 91UuZdjgpML | marca borrada |
| hogar-1 | Cojín de terciopelo azul | B07JKJP7Q9 | 91FSyFS3olL, 91cqk390w9L, 91H2BRRUcqL |  |
| hogar-2 | Lámpara de mesa celeste | B07GNNPB38 | 81PLth8cEkL, 71TTt1uAM6L, 81OEQlXLaeL |  |
| hogar-3 | Jarrón pintado a rombos | B07JM6GHC8 | 81QuV7Vk-9L, 91-jAGT9sUL, A1RdryTvHQL |  |
| hogar-4 | Espejo redondo con correa | B07B8NW6GG | 71RnsaI7V4L, 714Yxv9o-nL, 81z1c9fms9L |  |
| hogar-5 | Maceta con patas de madera | B07QB8L7ZC | 71uzDnDtBTL, 71uTBwBVcnL, 91pKsvzW0+L |  |
| hogar-6 | Butaca naranja de madera | B073GCWSX8 | A1lAxsxCuTL, A1RHdDA9NEL, A156WOJt1uL |  |
| hogar-7 | Lámpara de escritorio negra | B082XLC9B4 | 716xCZTUFDL, 713mg99iPpL, 71lV8sY0p4L |  |
| hogar-8 | Lámpara de pared con brazo | B07B4YBVMP | 71yz4-b0gJL, 71t4q+cm+rL, 816MVK3ql5L |  |
| hogar-9 | Cojín alargado con tiras | B07JKJKDLD | 91Et8gpzswL, 91rR9M2iSCL, 91w1pjs7RnL |  |
| hogar-10 | Cojín gris con costura roja | B079V6QH9L | A1qluKhoN3L, A1ST0vhdwOL, A125eIOT5cL |  |
| hogar-11 | Espejo redondo de madera | B084KCSRNR | 9150MqbnCbL, 91B10o14enL, 81EsODmsOML |  |
| hogar-12 | Reloj de pared tipo madera | B082DST13D | 81jxQYS+GjL, 71W2fb4nMYL, 81N02zjUcRL |  |
| hogar-13 | Reloj de acero color cobre | B07B8TGC99 | 914TKkPd-GL, 919wJdlXI6L, 91+K7OujcNL |  |
| hogar-14 | Banqueta otomana gris | B07B4MH5Q1 | 81fI48M0GyL, 916xH+Q19OL, 81siOj3WWKL |  |
| hogar-15 | Taburete alto azul grisáceo | B07B79GMHH | 71nuCpCq5zL, 71-U6Xiu4nL, 71pcBZ3icWL |  |
| hogar-16 | Juego de 3 toallas blancas | B0752VVBW6 | 81V6Oy2tqCL, 91NyXMdBgoL, 91pq7PGbU+L |  |
| hogar-17 | Carrito de cocina con ruedas | B07L9F9H29 | 81qr6igB3nL, 810iipDJMJL, 81C8i+EhZoL |  |
| hogar-18 | Papelera gris rectangular | B07FNKF6HJ | 71+3xH+nHXL, 81cE4ubXRPL, 711H7Eaun+L |  |
| hogar-19 | Mesa de centro color cerezo | B07DBFQFGS | 718q3nYCI2L, 61mLkaRFtmL, 712XjU8vELL |  |
| hogar-20 | Lámina decorativa con colgador | B073P6DSBK | A16LhpbVagL, 91+39grHv-L, 91evKsjzAYL |  |
| cocina-1 | Sartén antiadherente | B07Y58P4YC | 717aADFL2CL, 61r6dtNmUTL, 81pjNuGu2xL |  |
| cocina-2 | Olla de hierro rosada | B0813ZQMMY | 71kdkeZDHzL, 7156UxOYmFL, 61BI6OZacxL |  |
| cocina-3 | Vajilla gris de cerámica | B07QB79FTP | 81A8YPeQlRL, 71jYO47zClL, 81kVz9GCOzL |  |
| cocina-4 | Cubiertos de acero | B06XZX9DXS | 81aQLos9JeL, parte de 81aQLos9JeL, A1mPPAe9HbL | 2.ª o 3.ª foto recortada |
| cocina-5 | Envases de vidrio con tapa | B07H2GBNK5 | 81OnmCqXW7L, 71cJvhWuGrL, 71S2auHenGL |  |
| cocina-6 | Tazas de vidrio | B07JVND32N | 71nPTSV70iL, 81LQSKQWVrL, 71FHV3DDeWL |  |
| cocina-7 | Vasos altos de vidrio | B086K699FF | 71Sn70s8UDL, 517XqGqHheL, parte de 71Sn70s8UDL | 2.ª o 3.ª foto recortada |
| cocina-8 | Vaso térmico de acero | B075D9TBDL | 71VY5KzzYFL, 81iwFvKtb4L, 711FwG39KRL |  |
| cocina-9 | Platos base blancos (4) | B000G0IHMC | 71uqR17mXDS, 71SwRYYPfhS, 71T-rF1Cz3S |  |
| cocina-10 | Tapetes para escurrir (3) | B07QKNYMV4 | 81fpl5DlBbL, 81QvHw6HfEL, 81ZGN5jDsgL |  |
| cocina-11 | Rallador de mano de acero | B085NLBFF5 | 81YJROzi03L, 71Sbg3-KqgL, 71DMV4VJRdL |  |
| cocina-12 | Vajilla de melamina amarilla | B0898C2TFQ | 91jmLnjk9BL, 61MGEp6raJL, 91T2-8fIw5L |  |
| cocina-13 | Juego de ollas antiadherentes | B081TFNPG5 | 81vJqi8AwYL, 81h1whZviUL, 71vqAd5AGIL |  |
| cocina-14 | Arrocera eléctrica roja | B082FL5GQM | 61qFmRIsfAL, 71J8r30EW7L, 61SFDg+OAuL | marca borrada |
| cocina-15 | Juego de 3 cuchillos celestes | B07P6XKV3B | 71jj-o10m-L, 61393OVjZBL, 71ZHdv3JluL |  |
| cocina-16 | Licuadora personal negra | B07FLLCKJJ | 71xtTNSJ54L, 71Y0QlsNvML, 81wcyHAuVML | marca borrada |
| cocina-17 | Espátulas de silicona (4) | B087MVH63Z | 71W70yBBihL, 71lzjIkDPhL, 61xu7qPTwfL |  |
| cocina-18 | Tablas de bambú (3) | B01FGT3PRO | 91fpVsCu+OL, 91C0ZcPmkFL, 916gsBZzB3L | marca borrada |
| cocina-19 | Moldes para hornear (6) | B00XBC3O8Y | 81HBCeu7q2L, 91zIXKIQPDL, parte de 81HBCeu7q2L | 2.ª o 3.ª foto recortada |
| cocina-20 | Utensilios de silicona negros | B087MS59ZD | 81QCksbHWTL, 71pSPmDWcQL, 71Oio7nystL |  |
| tecnologia-1 | Audífonos plegables celestes | B07FDCDQMM | 71PHMCTs2eL, 71Avkk9mDyL, 7135GHR2DwL |  |
| tecnologia-2 | Bocina redonda para la ducha | B07RT6B1GN | 71obE6ROaLL, 81VJrk0K5BL, 718qObm6kLL | marca borrada |
| tecnologia-3 | Cargador inalámbrico plano | B07PWYBT27 | 71GWP0fImhL, 71ORZRs4ukL, 71dvIlaMXCL |  |
| tecnologia-4 | Adaptador USB con red | B07V5K6LSF | 71PxCX9IlJL, 71qtt7z6iSL, 717Y6-KGhhL | marca borrada |
| tecnologia-5 | Soporte de teléfono para carro | B07DQYSM3P | 61GeUkB5FRL, 61pas9FAQEL, 71egz+K7cdL |  |
| tecnologia-6 | Trípode de bolsillo | B07GXKPRTC | 71A9Od4XGUL, 71rTcbYNwKL, 81w3AP9EZHL |  |
| tecnologia-7 | Audífonos USB con micrófono | B07QH5MDV6 | 71T-vTQ8UrL, 71fHM1trKuL, 71BRAv4aOsL |  |
| tecnologia-8 | Audífonos de cable rojos | B07V2TJQ4M | 51bor4fQZNL, 71X4glNGwXL, 71MYDTpFMaL |  |
| tecnologia-9 | Estuche rígido para consola | B0768VCP76 | 71DS9NnvP0L, 61YkglLDjSL, 918hsQ2SIeL |  |
| tecnologia-10 | Par de bocinas de estante | B07W7M7464 | 91rA-EHjV5L, 815QiVZD4yL, 91utBT7jLNL |  |
| tecnologia-11 | Soporte de tableta para pedestal | B07RD8B8ZB | 71M1nfKlVuL, 71xaPaTmDCL, 71NwDNxknDL |  |
| tecnologia-12 | Cargador USB-C de 2 puertos | B087MDRFWW | 51OaHW5cErL, 51bpPHQ9MPL, 51Q4PD8L1mL | marca borrada |
| tecnologia-13 | Base de laptop para brazo | B07DWMMB24 | 71OutmgSzrL, 71jnK8R+JjL, 716ziLHYESL |  |
| tecnologia-14 | Combo de teclado y mouse | B07L5RFVMG | 81Z882NR-ZL, 61jxig3JSAL, 81dUSzYy6cL | marca borrada |
| tecnologia-15 | Base de malla para laptop | B0711ZK1L8 | 916VFako0yL, 915MM3UJkIL, 91pzK3H+5UL | marca borrada |
| tecnologia-16 | Mochila para cámara gris | B084CFV42P | 91eDiJuNG+L, 91xqM6rBsCL, A1UONRAa2hL | marca borrada |
| tecnologia-17 | Funda para laptop vinotinto | B07R1XD8YM | 91HQoXgJIhL, 81F3Y1odVPL, 81UC6tCmU0L |  |
| tecnologia-18 | Funda de fieltro gris | B013TGFGWS | 91oWNg5GSML, 71-NaIh-s5L, 91EHmygM6CL | marca borrada |
| tecnologia-19 | Micrófono USB de estudio | B076ZXYG17 | 81WKb9KdC+L, 81wKPohUw7L, 91lnUhpRAzL |  |
| tecnologia-20 | Regleta de 6 tomas con USB | B07NSJMSK3 | 714b1IzJcQL, 61eUP4y-KEL, 61HnN02hInL |  |
| mascotas-1 | Casita acolchada para gatos | B07HJC2KZ7 | 81wxeWNIuFL, 81RdntOr85L, 81prx50zDvL |  |
| mascotas-2 | Rascador con camita | B019GBLAPC | 91DgDgnuTFL, A1dWbdk7ORL, A1Hi60rlPOL |  |
| mascotas-3 | Plato para comer despacio | B01KNM0O0U | 71neiE25sXL, 91y5kK7tVtL, 61vlmFZ0ZkL |  |
| mascotas-4 | Transportadora con ruedas | B07YB1PS1Q | 91BWalSs9tL, 91nObQBiwDL, 91PO8T7YGUL | marca borrada |
| mascotas-5 | Juguetes para morder | B0897CZ1MS | 51TptjBFWQL, 51BwPmw-NpL, recorte de la principal | 2.ª o 3.ª foto recortada |
| mascotas-6 | Torre para gatos | B07FW5MQSW | 71XkQDXey7L, 71+pmEeuBhL, 71eILMqJFSL |  |
| mascotas-7 | Bolso transportador morado | B07PN3C8L7 | A1UZ-UZIIyL, 918TYx1mf-L, 91zUQymYYkL | marca borrada |
| mascotas-8 | Cama cueva a rayas | B07FVXZ4C5 | 81MVk2m9sXL, 71qAyUihkTL, 81MOAVvAIbL |  |
| mascotas-9 | Cama ovalada para perro pequeño | B078CK5ZDK | 91LU-Gom1jL, 91t1Ptkd8kL, 913-rjOGC5L | marca borrada |
| mascotas-10 | Cubo plegable para gatos | B07CWG4Q2J | 61I2S8vMzVL, 712hOnGfJfL, 61wngBD-4hL | marca borrada |
| mascotas-11 | Jaula transportadora con ruedas | B07MG7CGHK | 81M1YYfLC-L, 81HNsFHiH2L, 819MO8+1LTL |  |
| mascotas-12 | Rampa plegable para mascotas | B07PCZLJ67 | 81j4wQrJmqL, 81NmZnasBQL, 81v93zh0QcL |  |
| mascotas-13 | Árbol rascador pequeño | B07FW4NGJH | 71syFWdm4WL, 71N4JJLT-LL, 81nP6KTDirL |  |
| mascotas-14 | Rascador de cartón ondulado | B0841V81DK | 51tu85YWtmL, 61INuKPMWHL, 611FhLcd5GL |  |
| mascotas-15 | Cama rectangular turquesa | B07NZVN9QY | 51HoWVQb9zL, 61ENYxZINRL, 5103FfxV86L | marca borrada |
| mascotas-16 | Correa de cuerda con mango | B07ZKK532X | 61sW0+VgV6L, 51JW+NU3Z2L, 61a0o9fxFKL |  |
| mascotas-17 | Jaula grande para perro | B075QBWV6N | 91R+ooSOzXL, 91GqNiWy8XL, 81uNw-b2evL |  |
| mascotas-18 | Cama redonda peluda | B083L9W43M | 71RtFFaVdEL, 71CF6jyubPL, 910mvH764VL |  |
| mascotas-19 | Arenero cubierto para gatos | B07DZMY8CZ | 61u1ZBmAHiL, 71Wbl7ld7fL, 7193RjMCE0L |  |
| mascotas-20 | Dispensador de agua automático | B07227RQJ9 | 717nmhrZ8nL, 817ZQgzl1cL, 81tDOIaK94L |  |
| deportes-1 | Colchoneta de flores | B07GJYCVQM | 81CFwo7Kl0L, 81bxN5qTznL, 81wd9honwJL |  |
| deportes-2 | Par de mancuernas azules | B01LR5RK0Y | 810L1CHPgQL, 71hjqWygAFL, 81u8C720fcL |  |
| deportes-3 | Rodillo para masajes | B07QMHTBHN | 81t-i8u07-L, 81ImAGQLSIL, 91NBdnEi1vL |  |
| deportes-4 | Cuerda de saltar con cuentas | B07DD81K9Q | 614dMA92gVL, 51s5OW00TJL, recorte de la principal | 2.ª o 3.ª foto recortada |
| deportes-5 | Carpa familiar naranja | B01881TL3Y | 817o+moYywL, 81-12qXnleL, 81JgPH0OFVL | marca borrada |
| deportes-6 | Conos de entrenamiento | B08FHBN41P | 71dTav6y6iL, 71JtOs05bQL, 71IDetsr7DL |  |
| deportes-7 | Colchoneta gruesa morada | B01LP0VBDI | 81mhETsAJBL, 71cAI1yxrbL, 71LHvsegnqL |  |
| deportes-8 | Toldo plegable blanco | B076N6P6T4 | 711d-GDjWUL, 91Vs-EeBiuL, 91Bz6HvJoIL | marca borrada |
| deportes-9 | Bloques de yoga (2) | B01G1YABEI | 91BoPULW7iL, 81sBj6txffL, 91EXQ+o+oNL | marca borrada |
| deportes-10 | Set de mancuernas con base | B07N32ZSZ9 | 81-14rv-onL, 713ePzqkLfL, 81YxSh86ffL | marca borrada |
| deportes-11 | Juego Kubb de madera | B07TDMWGC3 | 71mnKKpKtSL, 81heXUYjIaL, 81+L5p4S2cL |  |
| deportes-12 | Step aeróbico ajustable | B083BLS593 | 81YZDhj6dXL, 81H9LMtHvfL, 91CUW9kmZ9L |  |
| deportes-13 | Barras paralelas rojas | B07SQ7SGNP | 71pUyvOcuCL, 71w5KfdMckL, 71wu5yX5Y8L |  |
| deportes-14 | Cinturón para pesas | B08DHWY4GS | 81Or50Q977L, 81pzMsmUmfL, 81YDPQ+QKTL |  |
| deportes-15 | Kit de reparación para bici | B086DXBNCD | 81yrhJRvYpL, 81y1Fij2bsL, 71TYvCdkUYL |  |
| deportes-16 | Pesa rusa naranja | B07F1RGQTR | 71vHD655JQL, 616pwUlTXHL, 713012d6T3L | marca borrada |
| deportes-17 | Saco de dormir azul | B079LD81KC | 81lwga3GVEL, 71uHsGH6cLL, 8177nQAo7GL |  |
| deportes-18 | Silla de camping con nevera | B074YR4LQS | 91FmFQuCUKL, 81mEt2rTsdL, 91ASnS5+a+L |  |
| deportes-19 | Candado de cable para bici | B07T5MMHYH | 81y+y7UvSvL, 81VF2RgFJmL, 81ZoAssU1WL |  |
| deportes-20 | Bicicleta estática de aire | B085LJXDDT | 81OOJNZhcaL, 71I3A3aACiL, 81uKGrA6hBL |  |
| juguetes-1 | Dinosaurio de peluche | B081ZKW4SZ | 91h3JqMgGsL, 918n7ONII1L, 8103aRCF7nL |  |
| juguetes-2 | Hipopótamo de peluche | B081ZKHR1H | 91-6uHzZ5nL, 91F7vfPijiL, 81YZKDXVbkL |  |
| juguetes-3 | Pingüino de peluche | B085D5MQ13 | 81qnnjyGFhL, 81bDUkQSs8L, 91TiKJPKY7L |  |
| juguetes-4 | Camiones de madera | B07TC3R3QL | 61FMmuyl3vL, 51b9-0V8C3L, 51v72d3mO7L | marca borrada |
| juguetes-5 | Panal de abejitas | B07TC3NHG1 | 51KvgX7HKUL, recorte de la principal, recorte de la principal | 2.ª o 3.ª foto recortada |
| juguetes-6 | Instrumentos de madera | B07THV4NVV | 61f6t-ilR6L, 51VWG4W6bSL, 51yEnNZOZPL |  |
| juguetes-7 | Títere unicornio de peluche | B081ZK4C26 | 81krKcvYdRL, 71k0NMjHNRL, 71eaFSjF0VL |  |
| juguetes-8 | Oso de peluche grande con lazo | B083F39PX1 | 81rac7lF85L, 810cWy-OqJL, 81quXH-LQTL |  |
| juguetes-9 | Delfín de peluche azul | B085D546TW | 719IG874yJL, 71f3azDj5ML, 71hHkeeOXhL |  |
| juguetes-10 | Elefante de peluche azul | B085D4TC4C | 81PJfVJXTnL, 91i0Rv3Y41L, 81em6XGdDrL |  |
| juguetes-11 | Osito rosado | B083F3FC31 | 81A+9JEi5zL, 71Ro+ElK5iL, 81ihLO-aY-L |  |
| juguetes-12 | Dino de peluche fucsia | B085D4M2PH | 81IU5lZIRwL, 81V-I1PlNhL, 81XUZ-g+xJL |  |
| juguetes-13 | Muñeca de trapo con sombrero | B085D5892C | 610WtvEZ0aL, 71cR81A9czL, 71Itfc431wL |  |
| juguetes-14 | Juegos de encaje de madera | B07TC3Q1KH | 61BbRAdYstL, 51IUtsIoHDL, 51OMpuG+0CL |  |
| juguetes-15 | Juegos de equilibrio de madera | B07TC3MTPF | 611WiNrfYFL, 51zKYsYnMrL, 51qgaxYrqpL |  |
| juguetes-16 | Organizador de juguetes con cajas | B07QDZLXG8 | 81dKp7kVtUL, 91LoJi4T48L, 71tv14sR+RL |  |
| juguetes-17 | Librero blanco con baúl | B07PJTHFFW | 61tnJ3V4U6L, 61I+AUUxPJL, 61HI9feHSwL |  |
| juguetes-18 | Pizarra de dos caras | B07YBHC87T | 61tvCbt1+5L, 610eynMuGNL, 61MARi3HNqL |  |
| juguetes-19 | Crayones de 16 colores (25 cajas) | B087RLXRMW | 919bqNpmHmL, 91ftq7PCaGL, 81i-NEZt2UL |  |
| juguetes-20 | Caballete de mesa plegable | B07P6KY8LZ | 61JETF1dZlL, 71ISREa7jsL, 61RDguSDO8L |  |
| belleza-1 | Brochas para ojos | B073V3TJY1 | 81s7XDclpnL, 919-smDsFML, 81SEwiOQA-L |  |
| belleza-2 | Estuche brillante arcoíris | B07ZZB6QR3 | 91DYcLxwcJL, 91gHzNhNmcL, 81nSaxypPcL |  |
| belleza-3 | Peines color carey | B07GJRC7KN | 91F1IaSgPAL, 7188YjQy45L, 712V4OANpVL |  |
| belleza-4 | Organizador transparente | B07FFTPYBY | 71m7J5NGINL, 71E2L1Ql15L, 71LtKS-1OvL |  |
| belleza-5 | Joyero de tres gavetas | B07W81P3QG | 81bcZ51kGiL, 71c4edQnuuL, 81ZE+W2NHTL |  |
| belleza-6 | Velas en vaso de vidrio | B081F7KBCL | 71bdVChah0L, 71swZ6-Je4L, 61g7a-D71aL |  |
| belleza-7 | Set de manicura con estuche | B08249KC3C | 81MVW9GdrKL, 71hnEke276L, A1Erb5TrqwL |  |
| belleza-8 | Organizador de joyas con bolsitas | B07QTSFDPV | 91gV3p-0HKL, 91LslYXnNIL, 91V-x9PDncL |  |
| belleza-9 | Caja transparente de 2 gavetas | B07GPT268S | 71oopEZPYlL, 81ht8-NMPQL, 71lDq1j-uYL |  |
| belleza-10 | Bandeja divisoria transparente | B07FFXWH7V | 81DGQlPsv3L, 71mq+GQ-RnL, 71Q+xc3NbYL |  |
| belleza-11 | Espejo de baño con marco | B07JM714D5 | 81woDLRaqSL, 81OYefzuSjL, 81HtaIhSmYL |  |
| belleza-12 | Árbol giratorio para joyas | B082B4W9XW | 618KizCcL5L, 81s59HIwTSL, 61TU9TtItCL |  |
| belleza-13 | Joyero giratorio de 3 pisos | B07FFTTFL2 | 61kNemFmICL, 61eSWEn8QeL, 61PwMiCrgzL |  |
| belleza-14 | Estuche de joyas y maquillaje | B07QR4TLQT | 91KbAXv2FiL, A1ipo7lXGmL, 91bcrcqkDUL |  |
| belleza-15 | Bandejas apilables para joyas (2) | B07WC79X3Y | 71SHLASWPsL, 6199AVQaiyL, 71nj8aaLmeL |  |
| belleza-16 | Porta secador con ventosa | B088Z45FP6 | 517auCaPzaL, 51qyiLguAeL, recorte de la principal | 2.ª o 3.ª foto recortada |
| belleza-17 | Plancha para el cabello | B07ZTVWSNG | 71FkMWPZfAL, 71YXAWoZjJL, 61sZcuruGEL | marca borrada |
| belleza-18 | Porta cepillos de acero | B073Q5X35N | 71XqOTncn8L, 81QB8QiEIQL, 71DHFOJqGXL |  |
| belleza-19 | Caja joyero de madera negra | B07WC79X3Q | 81HPH32qgnL, 81MKOws3B1L, 71AdgVgJFNL |  |
| belleza-20 | Masajeador de doble cabeza | B07MGGTFL2 | 718J+rKvWjL, 61iPuh17zJL, parte de 718J+rKvWjL | 2.ª o 3.ª foto recortada, marca borrada |
| herramientas-1 | Estuche de precisión | B015X2NI3K | A15z+gCEnjL, 91YIm-0DH8L, 81tmM6UmVdL |  |
| herramientas-2 | Maletín de brocas y puntas | B086QCHPCS | 91eVkI0ZYVL, 91f3VyspTqL, 91Gnw4ZxhML |  |
| herramientas-3 | Pinzas largas | B07TWFCV44 | 71TjeLdd3dL, parte de 71TjeLdd3dL, 6134MZZnV3L | 2.ª o 3.ª foto recortada |
| herramientas-4 | Martillo de uña | B07TK1XYWL | 71HiARFawRL, 71+pxloqeNL, 71ZDsWuVE+L |  |
| herramientas-5 | Brocas para metal | B000NJBMZA | 8105fC448NS, 917vSkyYGoS, parte de 8105fC448NS | 2.ª o 3.ª foto recortada |
| herramientas-6 | Par de caballetes | B07VYNS16Z | 815HP9sM3NL, 71U10k0yEqL, 81uvOxZsRjL |  |
| herramientas-7 | Conectores de aire (14 piezas) | B087RL81BZ | 71hoJgLGz6L, 81Xtihl4DDL, 61rPYhvSM3L |  |
| herramientas-8 | Llaves Allen de colores (8) | B085PD2TBT | 71bud8WLfoL, 71w84JCMTHL, 71uXHPYH7eL | marca borrada |
| herramientas-9 | Mazo de goma | B07TGHB3FD | 71a-LhSTnYL, 61AXJ1z7wUL, 71Hv-jiauLL | marca borrada |
| herramientas-10 | Sacabocados para cuero | B08GQCJYLB | 71M94z3TePL, 71TLc2gfZyL, 71lVaaDLAAL | marca borrada |
| herramientas-11 | Llaves de trinquete flexibles (5) | B084T96GYB | 81aXcLFBGlL, 81Qw2C+XteL, 71cs5+8D5wL |  |
| herramientas-12 | Escalera de aluminio de 5 pasos | B07QM8C89M | 71GsPm6RrcL, 71YDu-dMs0L, 71txADFgT0L |  |
| herramientas-13 | Banquito plegable de 3 pasos | B07WDJS5R1 | 71r7xjky4QL, 719-ulmPltL, 81ud5rIT6mL |  |
| herramientas-14 | Candados de latón (4) | B07T5ML231 | 71LwsSRiasL, parte de 81YUTCUOiCL, 81YUTCUOiCL | 2.ª o 3.ª foto recortada |
| herramientas-15 | Llave de torque | B0851XQG9R | 71sDUsATmaL, 81DK6dScsAL, 71TkqrufRjL | marca borrada |
| herramientas-16 | Tirador para puerta corrediza | B089KXS631 | 71nugdPVaAL, 71lrNn8ywXL, 716Ov3sPalL |  |
| herramientas-17 | Tijera de podar extensible | B07VZQ5YNK | 71EE-BVlpsL, 71gAfaSMgpL, 712PeP0gd5L |  |
| herramientas-18 | Manguera de jardín | B0812CGP9F | 81toQo1PmjL, 818suTL9sYL, 71gbDoSbcmL |  |
| herramientas-19 | Lámpara LED de trabajo | B086RFVL2W | 710CqkGxbML, 616BrjpJzNL, 717o5JKa2VL |  |
| herramientas-20 | Mochila portaherramientas | B079Z2HWVC | A122bTCo96L, A12qk+EdakL, A1BAfGY+H6L | marca borrada |
