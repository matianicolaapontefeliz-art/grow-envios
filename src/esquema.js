// Tablas de la base. Las usan la versión local (node:sqlite) y la de la nube (Durable Object).
export const ESQUEMA = `
  CREATE TABLE IF NOT EXISTS paises(codigo TEXT PRIMARY KEY, activo INT NOT NULL, cambio REAL NOT NULL, ganancia INT NOT NULL);
  CREATE TABLE IF NOT EXISTS productos(id TEXT PRIMARY KEY, orden INT, cat TEXT NOT NULL, nombre TEXT NOT NULL, texto TEXT NOT NULL, eje TEXT NOT NULL, nombre_en TEXT NOT NULL, texto_en TEXT NOT NULL, eje_en TEXT NOT NULL, foto TEXT NOT NULL, etiquetas TEXT NOT NULL DEFAULT '', ganancia INT, pausado INT NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS variantes(id INTEGER PRIMARY KEY, producto_id TEXT NOT NULL REFERENCES productos(id), nombre TEXT NOT NULL, nombre_en TEXT NOT NULL, peso INT NOT NULL);
  CREATE TABLE IF NOT EXISTS proveedores(id TEXT PRIMARY KEY, activo INT NOT NULL DEFAULT 1, fallas INT NOT NULL DEFAULT 0, error TEXT, visto INT);
  CREATE TABLE IF NOT EXISTS enlaces(variante_id INT NOT NULL REFERENCES variantes(id), proveedor TEXT NOT NULL, sku TEXT NOT NULL, costo INT NOT NULL, existencia INT NOT NULL, PRIMARY KEY(variante_id,proveedor));
  CREATE TABLE IF NOT EXISTS clientes(id INTEGER PRIMARY KEY, correo_idx TEXT UNIQUE NOT NULL, datos TEXT NOT NULL, clave TEXT NOT NULL, creado INT NOT NULL);
  CREATE TABLE IF NOT EXISTS dueno(id INT PRIMARY KEY CHECK(id=1), clave TEXT NOT NULL, secreto TEXT NOT NULL, ultimo INT NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS sesiones(hash TEXT PRIMARY KEY, tipo TEXT NOT NULL, cliente_id INT REFERENCES clientes(id) ON DELETE CASCADE, vence INT NOT NULL);
  CREATE TABLE IF NOT EXISTS favoritos(cliente_id INT REFERENCES clientes(id) ON DELETE CASCADE, producto_id TEXT REFERENCES productos(id), PRIMARY KEY(cliente_id,producto_id));
  CREATE TABLE IF NOT EXISTS pedidos(numero INTEGER PRIMARY KEY, cliente_id INT REFERENCES clientes(id) ON DELETE SET NULL, clave TEXT UNIQUE NOT NULL, pais TEXT NOT NULL, moneda TEXT NOT NULL, idioma TEXT NOT NULL, cambio REAL NOT NULL, estado TEXT NOT NULL, lineas TEXT NOT NULL, contacto TEXT, dir_idx TEXT, desglose TEXT NOT NULL, plan TEXT NOT NULL, total INT NOT NULL CHECK(total>0), tasa REAL NOT NULL, comision INT NOT NULL, riesgo INT NOT NULL DEFAULT 0, motivos TEXT NOT NULL DEFAULT '', creado INT NOT NULL, entregado INT);
  CREATE TABLE IF NOT EXISTS paquetes(id INTEGER PRIMARY KEY, pedido INT NOT NULL REFERENCES pedidos(numero), grupo INT NOT NULL, proveedor TEXT NOT NULL, lineas TEXT NOT NULL, estado TEXT NOT NULL, ref TEXT, guia TEXT, transportista TEXT, llega_min INT, llega_max INT, costo INT NOT NULL, aduana INT NOT NULL, parte INT NOT NULL, atrasado INT NOT NULL DEFAULT 0, UNIQUE(pedido,grupo));
  CREATE TABLE IF NOT EXISTS intentos(ref TEXT PRIMARY KEY, paquete INT NOT NULL REFERENCES paquetes(id), proveedor TEXT NOT NULL, veces INT NOT NULL DEFAULT 0, dudoso INT NOT NULL DEFAULT 0, resultado TEXT);
  CREATE TABLE IF NOT EXISTS pagos(sesion TEXT PRIMARY KEY, pedido INT UNIQUE NOT NULL REFERENCES pedidos(numero), monto INT NOT NULL, moneda TEXT NOT NULL, estado TEXT NOT NULL, rechazos INT NOT NULL DEFAULT 0, ref TEXT, pais_tarjeta TEXT);
  CREATE TABLE IF NOT EXISTS eventos(id TEXT PRIMARY KEY, cuando INT NOT NULL);
  CREATE TABLE IF NOT EXISTS reembolsos(clave TEXT PRIMARY KEY, pedido INT NOT NULL REFERENCES pedidos(numero), monto INT NOT NULL CHECK(monto>0), motivo TEXT NOT NULL, ref TEXT, cuando INT NOT NULL);
  CREATE TABLE IF NOT EXISTS devoluciones(pedido INT PRIMARY KEY REFERENCES pedidos(numero), motivo TEXT NOT NULL, detalle TEXT NOT NULL, estado TEXT NOT NULL, creado INT NOT NULL);
  CREATE TABLE IF NOT EXISTS pasos(pedido INT NOT NULL REFERENCES pedidos(numero), estado TEXT NOT NULL, cuando INT NOT NULL, UNIQUE(pedido,estado));
  CREATE TABLE IF NOT EXISTS tareas(clave TEXT PRIMARY KEY, tipo TEXT NOT NULL, dato INT NOT NULL, proximo INT NOT NULL);
  CREATE TABLE IF NOT EXISTS problemas(clave TEXT PRIMARY KEY, pedido INT NOT NULL, paquete INT, tipo TEXT NOT NULL, detalle TEXT NOT NULL, creado INT NOT NULL, resuelto INT);
  CREATE TABLE IF NOT EXISTS avisos(clave TEXT PRIMARY KEY, pedido INT, para TEXT NOT NULL, tipo TEXT NOT NULL, asunto TEXT NOT NULL, cuerpo TEXT NOT NULL, cuando INT NOT NULL);
  CREATE TABLE IF NOT EXISTS registro(id INTEGER PRIMARY KEY, cuando INT NOT NULL, quien TEXT NOT NULL, accion TEXT NOT NULL, detalle TEXT NOT NULL, sello TEXT NOT NULL);
  CREATE TRIGGER IF NOT EXISTS registro_fijo BEFORE UPDATE ON registro BEGIN SELECT RAISE(ABORT,'el registro no se cambia'); END;
  CREATE TRIGGER IF NOT EXISTS registro_firme BEFORE DELETE ON registro BEGIN SELECT RAISE(ABORT,'el registro no se borra'); END;
  CREATE INDEX IF NOT EXISTS i_pedidos ON pedidos(cliente_id); CREATE INDEX IF NOT EXISTS i_paq ON paquetes(pedido);
  -- Lo que sigue pertenece a los SIMULADORES, no al sistema. Con proveedores reales no se usa.
  CREATE TABLE IF NOT EXISTS sim_estado(proveedor TEXT PRIMARY KEY, modo TEXT NOT NULL DEFAULT 'bien');
  CREATE TABLE IF NOT EXISTS sim_stock(proveedor TEXT, sku TEXT, costo INT NOT NULL, existencia INT NOT NULL CHECK(existencia>=0), PRIMARY KEY(proveedor,sku));
  CREATE TABLE IF NOT EXISTS sim_pedidos(proveedor TEXT, ref TEXT, id TEXT, estado TEXT NOT NULL, guia TEXT, lineas TEXT NOT NULL, llamadas INT NOT NULL DEFAULT 1, PRIMARY KEY(proveedor,ref));
  CREATE TABLE IF NOT EXISTS sim_reembolsos(clave TEXT PRIMARY KEY, ref TEXT, monto INT);
  CREATE INDEX IF NOT EXISTS i_variantes ON variantes(producto_id);
  -- Datos agregados después: tablas nuevas para no tocar las que ya tienen información.
  CREATE TABLE IF NOT EXISTS detalles(producto_id TEXT PRIMARY KEY REFERENCES productos(id), medidas TEXT NOT NULL, medidas_en TEXT NOT NULL, creado INT NOT NULL);
  CREATE TABLE IF NOT EXISTS precios(variante_id INT NOT NULL, pais TEXT NOT NULL, precio INT NOT NULL, desde INT NOT NULL);
  CREATE INDEX IF NOT EXISTS i_precios ON precios(variante_id,pais,desde);
  CREATE TABLE IF NOT EXISTS ofertas(id INTEGER PRIMARY KEY, producto_id TEXT NOT NULL REFERENCES productos(id), pct INT NOT NULL, inicio INT NOT NULL, fin INT, limite INT, permite_perdida INT NOT NULL DEFAULT 0, anulada INT NOT NULL DEFAULT 0, creada INT NOT NULL);
  CREATE TABLE IF NOT EXISTS oferta_usos(pedido INT NOT NULL REFERENCES pedidos(numero), oferta INT NOT NULL REFERENCES ofertas(id), unidades INT NOT NULL, PRIMARY KEY(pedido,oferta));
  CREATE TABLE IF NOT EXISTS rastro(paquete INT NOT NULL REFERENCES paquetes(id), paso TEXT NOT NULL, cuando INT NOT NULL, lugar TEXT NOT NULL, UNIQUE(paquete,paso));
  CREATE TABLE IF NOT EXISTS atrasos(paquete INT PRIMARY KEY REFERENCES paquetes(id), motivo TEXT NOT NULL, nueva INT NOT NULL, cuando INT NOT NULL);
  CREATE TABLE IF NOT EXISTS enlaces_rastreo(paquete INT PRIMARY KEY REFERENCES paquetes(id), url TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS recibidos(paquete INT PRIMARY KEY REFERENCES paquetes(id), cuando INT NOT NULL);
  CREATE TABLE IF NOT EXISTS reclamos(id INTEGER PRIMARY KEY, pedido INT NOT NULL REFERENCES pedidos(numero), tipo TEXT NOT NULL, detalle TEXT NOT NULL, creado INT NOT NULL, respuesta TEXT, respondido INT);
  CREATE TABLE IF NOT EXISTS sim_rutas(proveedor TEXT, ref TEXT, pais TEXT NOT NULL, PRIMARY KEY(proveedor,ref));
  CREATE TABLE IF NOT EXISTS sim_eventos(proveedor TEXT, ref TEXT, paso TEXT NOT NULL, cuando INT NOT NULL, lugar TEXT NOT NULL, UNIQUE(proveedor,ref,paso));
  CREATE TABLE IF NOT EXISTS marcas(clave TEXT PRIMARY KEY, cuando INT NOT NULL);
  -- Dónde va cada producto en la tienda. productos.cat queda como "tipo" para el cálculo de aduana.
  CREATE TABLE IF NOT EXISTS clasificacion(producto_id TEXT PRIMARY KEY REFERENCES productos(id), cat TEXT NOT NULL, sub TEXT NOT NULL);
  -- Usuarios: compras sin cuenta, código para volver a encontrar el pedido y libreta de direcciones
  CREATE TABLE IF NOT EXISTS invitados(cliente_id INT PRIMARY KEY REFERENCES clientes(id) ON DELETE CASCADE, creado INT NOT NULL);
  CREATE TABLE IF NOT EXISTS accesos(pedido INT PRIMARY KEY REFERENCES pedidos(numero), codigo TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS direcciones(id INTEGER PRIMARY KEY, cliente_id INT NOT NULL REFERENCES clientes(id) ON DELETE CASCADE, pais TEXT NOT NULL, datos TEXT NOT NULL, usada INT NOT NULL);
  -- Opiniones. de_prueba=1: salió de una compra simulada y no se muestra en la tienda
  CREATE TABLE IF NOT EXISTS resenas(id INTEGER PRIMARY KEY, producto_id TEXT NOT NULL REFERENCES productos(id), pedido INT NOT NULL REFERENCES pedidos(numero), cliente_id INT REFERENCES clientes(id) ON DELETE SET NULL, nombre TEXT NOT NULL, nota INT NOT NULL CHECK(nota BETWEEN 1 AND 5), texto TEXT NOT NULL, de_prueba INT NOT NULL, oculta INT NOT NULL DEFAULT 0, creado INT NOT NULL, UNIQUE(pedido,producto_id));
  CREATE TABLE IF NOT EXISTS preguntas(id INTEGER PRIMARY KEY, producto_id TEXT NOT NULL REFERENCES productos(id), cliente_id INT REFERENCES clientes(id) ON DELETE SET NULL, texto TEXT NOT NULL, creado INT NOT NULL, respuesta TEXT, respondido INT);
  CREATE TABLE IF NOT EXISTS mensajes(id INTEGER PRIMARY KEY, cliente_id INT REFERENCES clientes(id) ON DELETE SET NULL, correo TEXT NOT NULL, texto TEXT NOT NULL, creado INT NOT NULL, atendido INT);
  CREATE TABLE IF NOT EXISTS ajustes_tienda(clave TEXT PRIMARY KEY, valor TEXT NOT NULL);
  -- Índices: sin ellos, cada consulta revisa la tabla completa
  CREATE INDEX IF NOT EXISTS i_clasif ON clasificacion(cat,sub);
  CREATE INDEX IF NOT EXISTS i_enlaces_sku ON enlaces(proveedor,sku);
  CREATE INDEX IF NOT EXISTS i_precios_pais ON precios(pais,desde);
  CREATE INDEX IF NOT EXISTS i_ped_estado ON pedidos(estado,creado);
  CREATE INDEX IF NOT EXISTS i_ped_creado ON pedidos(creado);
  CREATE INDEX IF NOT EXISTS i_ped_dir ON pedidos(dir_idx);
  CREATE INDEX IF NOT EXISTS i_paq_estado ON paquetes(estado);
  CREATE INDEX IF NOT EXISTS i_intentos ON intentos(paquete);
  CREATE INDEX IF NOT EXISTS i_reembolsos ON reembolsos(pedido);
  CREATE INDEX IF NOT EXISTS i_tareas ON tareas(proximo);
  CREATE INDEX IF NOT EXISTS i_problemas ON problemas(resuelto,creado);
  CREATE INDEX IF NOT EXISTS i_avisos ON avisos(pedido,cuando);
  CREATE INDEX IF NOT EXISTS i_avisos_cuando ON avisos(cuando);
  CREATE INDEX IF NOT EXISTS i_reclamos ON reclamos(pedido);
  CREATE INDEX IF NOT EXISTS i_ofertas ON ofertas(anulada,inicio);
  CREATE INDEX IF NOT EXISTS i_usos ON oferta_usos(oferta);
  CREATE INDEX IF NOT EXISTS i_sesiones ON sesiones(vence);
  CREATE INDEX IF NOT EXISTS i_sesiones_cli ON sesiones(cliente_id);
  CREATE INDEX IF NOT EXISTS i_direcciones ON direcciones(cliente_id);
  CREATE INDEX IF NOT EXISTS i_resenas ON resenas(producto_id);
  CREATE INDEX IF NOT EXISTS i_resenas_cli ON resenas(cliente_id);
  CREATE INDEX IF NOT EXISTS i_preguntas ON preguntas(producto_id);
  CREATE INDEX IF NOT EXISTS i_preguntas_cli ON preguntas(cliente_id);
  CREATE INDEX IF NOT EXISTS i_mensajes_cli ON mensajes(cliente_id);`;
