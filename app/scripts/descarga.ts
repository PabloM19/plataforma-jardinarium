/* Descarga endurecida de imágenes del portal y utilidades comunes de los scripts de datos.
 * Solo https a centrojardineria.eu, sin redirecciones, con tiempo y tamaño máximos y tipo `image/*`.
 * Caché en datos/extraccion/img-cache (fuera de git). */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const APP = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const CACHE = join(resolve(APP, '..'), 'datos/extraccion/img-cache');
export const HOST_PERMITIDO = 'centrojardineria.eu';
const MAX_BYTES = 10 * 1024 * 1024;

export async function descargar(url: string): Promise<Buffer> {
  const u = new URL(url);
  if (u.protocol !== 'https:' || u.hostname !== HOST_PERMITIDO) throw new Error(`URL no permitida: ${url}`);
  mkdirSync(CACHE, { recursive: true });
  const f = join(CACHE, createHash('sha1').update(url).digest('hex'));
  if (existsSync(f) && statSync(f).size > 0) return readFileSync(f);
  let ultimo: unknown;
  for (let i = 1; i <= 3; i++) {
    try {
      const r = await fetch(u, {
        headers: { 'user-agent': 'jardinarium-wireframe/1.0' },
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const tipo = r.headers.get('content-type') ?? '';
      if (!/^image\//i.test(tipo) && !/^application\/octet-stream/i.test(tipo)) throw new Error(`content-type ${tipo}`);
      if (Number(r.headers.get('content-length') ?? 0) > MAX_BYTES) throw new Error('demasiado grande');
      const b = Buffer.from(await r.arrayBuffer());
      if (b.length > MAX_BYTES) throw new Error('demasiado grande');
      writeFileSync(f, b);
      return b;
    } catch (e) {
      ultimo = e;
      await new Promise((ok) => setTimeout(ok, 400 * i));
    }
  }
  throw new Error(`No se pudo descargar ${url}: ${String(ultimo)}`);
}

export async function aWebp(entrada: Buffer, destino: string, lado: number, calidad: number) {
  mkdirSync(dirname(destino), { recursive: true });
  await sharp(entrada)
    .rotate()
    .resize({ width: lado, height: lado, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: calidad })
    .toFile(destino);
}

export async function enParalelo<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k] as T);
      }
    }),
  );
  return out;
}
