// Abre GROW Envíos como un programa: enciende la tienda sin ventana negra, la muestra
// en su propia ventana y la apaga al cerrarla. Lo llama «GROW Envios» (doble clic).
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { crearConfig, leerEnv, PRIVADO } from '../src/config.js';
import { crearApp } from '../src/app.js';

const env = { ...leerEnv(), ...process.env };
const puerto = Number(env.PUERTO || 4330), url = `http://localhost:${puerto}`;
const navegador = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean)
  .flatMap(d => [join(d, 'Microsoft/Edge/Application/msedge.exe'), join(d, 'Google/Chrome/Application/chrome.exe')]).find(existsSync);
// La ventana usa su propio perfil: así se sabe cuándo la cierras y no se mezcla con tu navegador
const abrir = opciones => navegador
  ? spawn(navegador, [`--app=${url}`, `--user-data-dir=${join(PRIVADO, 'ventana')}`, '--no-first-run', '--no-default-browser-check', '--disable-background-mode', '--window-size=1280,860', ...(env.GE_NAVEGADOR_ARGS?.split(' ') || [])], { stdio: 'ignore', ...opciones })
  : spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore', ...opciones });

// ¿Ya hay una tienda encendida en ese puerto?
const responde = async ruta => { try { return (await fetch(url + ruta, { signal: AbortSignal.timeout(4000) })).status; } catch { return 0; } };
if (await responde('/api/tienda')) {
  if (await responde('/tienda.css') !== 200) { console.error('Hay abierta una versión vieja de GROW Envíos.'); process.exit(2); }
  abrir({ detached: true }).unref(); process.exit(0); // ya está encendida: solo otra ventana
}

const app = crearApp(crearConfig(env));
app.srv.on('error', e => { console.error(e.message); process.exit(1); });
app.srv.listen(puerto, 'localhost', () => {
  app.arrancar();
  const desde = Date.now(), ventana = abrir();
  // Si no hay Edge ni Chrome se usa el navegador normal y la tienda queda encendida
  if (!navegador) return;
  ventana.on('error', e => { console.error(e.message); process.exit(1); });
  ventana.on('exit', () => {
    if (Date.now() - desde < 5000) return; // la ventana pasó a otra ya abierta: no se apaga
    app.parar(); app.b.cruda.close(); process.exit(0);
  });
});
