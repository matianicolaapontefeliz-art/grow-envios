import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const huella = t => createHash('sha256').update(t).digest('hex');
export const azar = (n = 32) => randomBytes(n).toString('base64url');
export const igual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

export function crearCripto(cfg) {
  const cifrarBuf = b => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', cfg.claveDatos, iv); const d = Buffer.concat([c.update(b), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]); };
  const abrirBuf = b => { const d = createDecipheriv('aes-256-gcm', cfg.claveDatos, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]); };
  return {
    cifrarBuf, abrirBuf,
    cifrar: v => v == null ? null : cifrarBuf(Buffer.from(JSON.stringify(v))).toString('base64'),
    abrir: v => v == null ? null : JSON.parse(abrirBuf(Buffer.from(v, 'base64')).toString()),
    // Indice ciego: permite buscar un correo sin guardarlo legible
    indice: t => createHmac('sha256', cfg.claveFirma).update('correo:' + String(t).trim().toLowerCase()).digest('hex'),
    firma: t => createHmac('sha256', cfg.claveFirma).update(t).digest('hex'),
  };
}

export function hashClave(clave, sal = randomBytes(16).toString('hex')) { return sal + ':' + scryptSync(clave, sal, 64, { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 2 ** 20 }).toString('hex'); }
export const claveCorrecta = (clave, guardada) => igual(hashClave(clave, guardada.split(':')[0]), guardada);

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function secretoTotp() { return [...randomBytes(32)].map(b => B32[b & 31]).join(''); }
export function totp(secreto, paso) {
  let bits = ''; for (const ch of secreto) bits += B32.indexOf(ch).toString(2).padStart(5, '0');
  const k = Buffer.from(bits.match(/.{8}/g).map(x => parseInt(x, 2))), m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(paso));
  const h = createHmac('sha1', k).update(m).digest(), o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0');
}
// Devuelve el paso usado (para impedir reusar el mismo codigo) o null
export function verificarTotp(secreto, codigo, ultimo, ahora = Date.now()) {
  const p = Math.floor(ahora / 30000); let ok = null;
  for (const x of [p - 1, p, p + 1]) if (igual(totp(secreto, x), codigo) && x > ultimo) ok = x;
  return ok;
}
