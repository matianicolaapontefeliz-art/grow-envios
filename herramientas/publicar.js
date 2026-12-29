// Abre GROW Envíos (modo demo) a internet con un enlace temporal de Cloudflare.
// Usa datos aparte y vacíos: no toca los de la tienda local. Cerrar la ventana apaga el enlace.
import { spawn } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const carpeta = join(process.env.LOCALAPPDATA || homedir(), 'GROW-Envios-publica');
const enlace = join(carpeta, 'ENLACE.txt'), PUERTO = 4340;
rmSync(enlace, { force: true });

const tunel = spawn(join(carpeta, 'bin', 'cloudflared.exe'), ['tunnel', '--no-autoupdate', '--url', `http://[::1]:${PUERTO}`], { stdio: ['ignore', 'ignore', 'pipe'] });
tunel.on('error', e => { console.error('No pude abrir el túnel:', e.message); process.exit(1); });
tunel.on('exit', () => { console.error('El enlace se cerró.'); process.exit(1); });
process.on('exit', () => tunel.kill());

let registro = '', listo = false;
tunel.stderr.on('data', async d => {
  if (listo) return;
  registro += d;
  const url = registro.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/)?.[0];
  if (!url) return;
  listo = true;
  Object.assign(process.env, { GE_PRIVADO: carpeta, PUERTO: String(PUERTO), ORIGEN: url });
  await import('../src/servidor.js');
  writeFileSync(enlace, url + '\n');
  console.log(`\n  ENLACE PÚBLICO:  ${url}\n  Funciona mientras esta ventana siga abierta y la computadora encendida.\n`);
});
setTimeout(() => { if (!listo) { console.error('Cloudflare no respondió. Revisa tu internet y vuelve a intentar.'); process.exit(1); } }, 60000);
