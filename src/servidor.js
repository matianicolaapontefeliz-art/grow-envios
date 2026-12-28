import { randomInt } from 'node:crypto';
import { spawn } from 'node:child_process';
import { crearConfig, leerEnv, PRIVADO } from './config.js';
import { crearApp } from './app.js';

const cfg = crearConfig({ ...leerEnv(), ...process.env }), app = crearApp(cfg);
if (!app.hayDueno() || process.argv.includes('--clave')) {
  const clave = Array.from({ length: 14 }, (_, i) => i === 4 || i === 9 ? '-' : 'abcdefghjkmnpqrstuvwxyz23456789'[randomInt(31)]).join('');
  const secreto = app.ponerClave(clave);
  console.log(`\n  GUÁRDALO AHORA. No se vuelve a mostrar.\n\n  Clave del panel:  ${clave}\n  Segundo paso:     en Google Authenticator toca + > "Ingresar clave de configuración"\n                    Cuenta: GROW Envíos    Clave: ${secreto}    Tipo: según la hora\n`);
}
app.srv.on('error', e => { console.error(e.code === 'EADDRINUSE' ? 'GROW Envíos ya está abierto en otra ventana.' : e.message); process.exit(1); });
app.srv.listen(cfg.puerto, 'localhost', () => {
  app.arrancar();
  // Abre el navegador cuando el servidor ya está listo (no antes)
  if (process.argv.includes('--abrir') && process.platform === 'win32') spawn('cmd', ['/c', 'start', '', `http://localhost:${cfg.puerto}`], { detached: true, stdio: 'ignore' }).unref();
  console.log(`\n  GROW Envíos (modo demo: no cobra ni envía nada)\n  Tienda:    http://localhost:${cfg.puerto}\n  Tu panel:  http://localhost:${cfg.puerto}/panel\n  Tus datos: ${PRIVADO}\n\n  Para apagar: Ctrl + C\n`);
});
for (const x of ['SIGINT', 'SIGTERM']) process.on(x, () => { app.parar(); app.b.cruda.close(); process.exit(0); });
