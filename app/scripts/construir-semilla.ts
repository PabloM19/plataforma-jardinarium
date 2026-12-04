/* Construye src/data/semilla-portal.json a partir de la extracción en bruto (datos/extraccion/, fuera de git).
 * Uso: npm run semilla   (ver docs/semilla.md) */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import type {
  SemillaArticulo,
  SemillaArticuloCompacto,
  SemillaPortal,
  SemillaPortalCompacta,
  SemillaProveedor,
} from '../src/data/esquema-semilla.ts';
import { validarSemilla } from '../src/data/validar-semilla.ts';
import {
  asignarProveedor,
  decodificar,
  fnv1a,
  frecuenciaCategorias,
  normalizarArticulo,
  sanear,
  type ProductoWoo,
  type ProveedorCrudo,
} from './normalizar.ts';

const APP = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const RAIZ = resolve(APP, '..');
const RAW = join(RAIZ, 'datos/extraccion/raw');
const CACHE = join(RAIZ, 'datos/extraccion/img-cache');
const PUBLIC = join(APP, 'public');
const SALIDA = join(APP, 'src/data/semilla-portal.json');
const HOST_PERMITIDO = 'centrojardineria.eu';
const MAX_BYTES = 10 * 1024 * 1024;
const LADO_MINIMO_DESTACADO = 300;
const RESERVADOS_POR_PROVEEDOR = 3;

/** Perfil de destacados por proveedor (tabla declarada): cupo de fotos locales y artículos a priorizar para el guion. */
interface PerfilDestacados {
  cupo: number;
  prioridad: (a: SemillaArticulo) => boolean;
}
const siempre = () => true;
const PERFILES: Record<string, PerfilDestacados> = {
  'fansa-deroma': { cupo: 40, prioridad: (a) => a.formato.tipo === 'caja' },
  coplant: {
    cupo: 40,
    prioridad: (a) => !!a.equivalencias?.plantasPorPiso && !!a.equivalencias.plantasPorCarry && a.nombreBotanico !== null,
  },
  poleplants: { cupo: 20, prioridad: siempre },
  'fiskars-gerber': { cupo: 20, prioridad: siempre },
  'catral-nortene': { cupo: 15, prioridad: siempre },
  hortalia: { cupo: 8, prioridad: siempre },
  sidipal: { cupo: 7, prioridad: siempre },
};

// ---------- entrada ----------
const crudo = JSON.parse(readFileSync(join(RAIZ, 'datos/extraccion/proveedores.json'), 'utf8')) as {
  extraidoEl: string;
  proveedores: ProveedorCrudo[];
};
const productos: ProductoWoo[] = readdirSync(RAW)
  .filter((f) => /^products-\d+\.json$/.test(f))
  .sort((a, b) => parseInt(a.slice(9), 10) - parseInt(b.slice(9), 10))
  .flatMap((f) => JSON.parse(readFileSync(join(RAW, f), 'utf8')) as ProductoWoo[]);

const errores: string[] = [];

// ---------- normalización ----------
const asignados = productos.map((p) => ({ p, prov: asignarProveedor(p, crudo.proveedores) }));
const frecuencias = new Map<string, Map<string, number>>();
for (const prov of crudo.proveedores) {
  frecuencias.set(
    prov.id,
    frecuenciaCategorias(asignados.filter((x) => x.prov.id === prov.id).map((x) => x.p.categories.map((c) => decodificar(c.name)))),
  );
}
const articulos: SemillaArticulo[] = [];
for (const prov of crudo.proveedores) {
  const propios = asignados.filter((x) => x.prov.id === prov.id).sort((a, b) => a.p.id - b.p.id);
  for (const { p } of propios) {
    articulos.push(
      normalizarArticulo(p, prov, { extraidoEl: crudo.extraidoEl, frecuencia: frecuencias.get(prov.id) ?? new Map() }),
    );
  }
}

// ---------- imágenes ----------
mkdirSync(CACHE, { recursive: true });
/** Solo https al host del portal, sin redirecciones, con tiempo y tamaño máximos y tipo de contenido de imagen. */
async function descargar(url: string): Promise<Buffer> {
  const u = new URL(url);
  if (u.protocol !== 'https:' || u.hostname !== HOST_PERMITIDO) throw new Error(`URL no permitida: ${url}`);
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
async function aWebp(entrada: Buffer, destino: string, lado: number, calidad: number) {
  mkdirSync(dirname(destino), { recursive: true });
  await sharp(entrada)
    .rotate()
    .resize({ width: lado, height: lado, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: calidad })
    .toFile(destino);
}
async function enParalelo<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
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

/** Candidatos ordenados: prioritarios primero; se reparte entre las familias más grandes y, dentro, por hash del id. */
function candidatos(prov: ProveedorCrudo, perfil: PerfilDestacados): SemillaArticulo[] {
  const base = articulos.filter((a) => a.proveedorId === prov.id && a.imagenes.length > 0);
  const ordenar = (arr: SemillaArticulo[]) => {
    const fam = new Map<string, SemillaArticulo[]>();
    for (const a of arr) fam.set(a.familia, [...(fam.get(a.familia) ?? []), a]);
    const grupos = [...fam.entries()]
      .sort((x, y) => y[1].length - x[1].length || x[0].localeCompare(y[0]))
      .slice(0, 12)
      .map(([, g]) => g.sort((x, y) => fnv1a(`dest:${x.id}`) - fnv1a(`dest:${y.id}`)));
    const out: SemillaArticulo[] = [];
    for (let i = 0; out.length < arr.length && grupos.some((g) => i < g.length); i++) {
      for (const g of grupos) if (g[i]) out.push(g[i] as SemillaArticulo);
    }
    return out;
  };
  const pri = ordenar(base.filter(perfil.prioridad));
  const vistos = new Set(pri.map((a) => a.id));
  return [...pri, ...ordenar(base.filter((a) => !vistos.has(a.id)))];
}

interface Medido {
  a: SemillaArticulo;
  buf: Buffer;
  lado: number;
}
let fallosDescarga = 0;
async function medir(a: SemillaArticulo): Promise<Medido | null> {
  try {
    const buf = await descargar(a.imagenes[0] as string);
    const m = await sharp(buf).metadata();
    return { a, buf, lado: Math.max(m.width ?? 0, m.height ?? 0) };
  } catch (e) {
    fallosDescarga++;
    console.warn(`  aviso: sin foto local para ${a.id}: ${String(e).slice(0, 120)}`);
    return null;
  }
}

let conBajaResolucion = 0;
for (const prov of crudo.proveedores) {
  const perfil = PERFILES[prov.id];
  if (!perfil) {
    errores.push(`Falta el perfil de destacados de ${prov.id}`);
    continue;
  }
  const cand = candidatos(prov, perfil);
  const buenos: Medido[] = [];
  const flojos: Medido[] = [];
  const limiteBusqueda = perfil.cupo * 4;
  let k = 0;
  // 1) Prefiere fotos de origen ≥ 300 px, mirando como mucho 4 veces el cupo de candidatos.
  while (buenos.length < perfil.cupo && k < Math.min(cand.length, limiteBusqueda)) {
    const lote = cand.slice(k, Math.min(k + (perfil.cupo - buenos.length), limiteBusqueda));
    k += lote.length;
    for (const r of await enParalelo(lote, 4, medir)) if (r) (r.lado >= LADO_MINIMO_DESTACADO ? buenos : flojos).push(r);
  }
  // 2) Rellena con las mejores de baja resolución.
  const elegidos = [...buenos, ...flojos.sort((x, y) => y.lado - x.lado)].slice(0, perfil.cupo);
  // 3) Si aún faltan, sigue con el resto de candidatos sin exigir resolución.
  while (elegidos.length < perfil.cupo && k < cand.length) {
    const lote = cand.slice(k, k + (perfil.cupo - elegidos.length));
    k += lote.length;
    for (const r of await enParalelo(lote, 4, medir)) if (r) elegidos.push(r);
  }
  if (elegidos.length < perfil.cupo) errores.push(`${prov.id}: solo ${elegidos.length} destacados de ${perfil.cupo}`);
  const rutas = new Set<string>();
  const finales: SemillaArticulo[] = [];
  await enParalelo(elegidos, 4, async (m) => {
    const ruta = `img/productos/${prov.id}/${sanear(m.a.referencia)}.webp`;
    if (rutas.has(ruta)) {
      errores.push(`Ruta de imagen duplicada: ${ruta}`);
      return;
    }
    rutas.add(ruta);
    await aWebp(m.buf, join(PUBLIC, ruta), 600, 75);
    if (m.lado < LADO_MINIMO_DESTACADO) conBajaResolucion++;
    m.a.destacado = true;
    m.a.imagenes = [ruta, ...m.a.imagenes];
    finales.push(m.a);
  });
  // Reservados para alta: los últimos del orden de candidatos entre los destacados (los menos prioritarios del guion).
  const orden = new Map(cand.map((a, i) => [a.id, i]));
  finales.sort((x, y) => (orden.get(x.id) ?? 0) - (orden.get(y.id) ?? 0));
  for (const a of finales.slice(-RESERVADOS_POR_PROVEEDOR)) a.reservadoParaAlta = true;
}
// ---------- logos ----------
const logos = new Map<string, string | null>();
const notasLogos: string[] = [];
for (const prov of crudo.proveedores) {
  logos.set(prov.id, null);
  if (!prov.logoUrl) continue;
  const ruta = `img/proveedores/${prov.id}.webp`;
  try {
    const b = await descargar(prov.logoUrl);
    try {
      await aWebp(b, join(PUBLIC, ruta), 320, 85);
    } catch {
      // sharp no lee .bmp. Respaldo SOLO macOS: `sips` convierte a PNG. En otra plataforma falla y el recuento de logos lo delata.
      const png = join(CACHE, `${prov.id}-logo.png`);
      const origen = join(CACHE, `${prov.id}-logo.src`);
      writeFileSync(origen, b);
      execFileSync('sips', ['-s', 'format', 'png', origen, '--out', png], { stdio: 'ignore' });
      await aWebp(readFileSync(png), join(PUBLIC, ruta), 320, 85);
      notasLogos.push(`${prov.id}: logo convertido con sips (sharp no lee ese formato; respaldo solo macOS)`);
    }
    logos.set(prov.id, ruta);
  } catch (e) {
    notasLogos.push(`${prov.id}: logo no disponible (${String(e).slice(0, 80)}); logo = null`);
  }
}
const nLogos = [...logos.values()].filter(Boolean).length;
if (nLogos !== crudo.proveedores.length) errores.push(`Logos: ${nLogos} de ${crudo.proveedores.length}`);

// ---------- proveedores y salida ----------
const proveedores: SemillaProveedor[] = crudo.proveedores.map((p) => {
  const cuentaFam = new Map<string, number>();
  let n = 0;
  for (const a of articulos) {
    if (a.proveedorId !== p.id) continue;
    n++;
    cuentaFam.set(a.familia, (cuentaFam.get(a.familia) ?? 0) + 1);
  }
  return {
    id: p.id,
    nombre: p.nombre,
    vertical: p.vertical,
    slugOrigen: p.slugOrigen,
    urlOrigen: p.urlOrigen,
    fechaActualizacion: p.fechaActualizacion,
    logo: logos.get(p.id) ?? null,
    familias: [...cuentaFam.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es')).map(([f]) => f),
    totalArticulosOrigen: p.totalArticulosOrigen,
    // El portal no publica pedido mínimo ni portes: los define escenario-demo.ts como condiciones de demo.
    condiciones: { pedidoMinimo: null, porte: { tipo: 'pendiente' }, textoOrigen: null },
    conArticulos: n > 0,
  };
});

const semilla: SemillaPortal = {
  esquema: 1,
  fuente: 'centrojardineria.eu',
  extraidoEl: crudo.extraidoEl,
  proveedores,
  articulos,
};
// Los recuentos se validan contra totalArticulosOrigen de proveedores.json (967 en COPLANT: ver su notaTotal).
errores.push(
  ...validarSemilla(semilla, { existeImagenLocal: (r) => existsSync(join(PUBLIC, r)), exigirTotalesPortal: true }),
);

const vacio = (v: unknown) =>
  v === null || v === false || (typeof v === 'object' && !Array.isArray(v) && Object.keys(v as object).length === 0);
const compacta: SemillaPortalCompacta = {
  ...semilla,
  articulos: articulos.map((a) => Object.fromEntries(Object.entries(a).filter(([, v]) => !vacio(v))) as SemillaArticuloCompacto),
};
const json = JSON.stringify(compacta);
// La semilla solo se escribe si todo valida (escritura atómica: temporal + rename).
if (!errores.length) {
  // Solo ahora se borran los webp de ejecuciones anteriores que ya no son destacados (ignora ficheros como .DS_Store).
  const esperados = new Set(articulos.flatMap((a) => (a.destacado ? [join(PUBLIC, a.imagenes[0] as string)] : [])));
  const dirProd = join(PUBLIC, 'img/productos');
  for (const d of existsSync(dirProd) ? readdirSync(dirProd, { withFileTypes: true }) : []) {
    if (!d.isDirectory()) continue;
    for (const f of readdirSync(join(dirProd, d.name))) {
      if (f.endsWith('.webp') && !esperados.has(join(dirProd, d.name, f))) rmSync(join(dirProd, d.name, f));
    }
  }
  writeFileSync(`${SALIDA}.tmp`, json);
  renameSync(`${SALIDA}.tmp`, SALIDA);
}

// ---------- informe ----------
console.log('Recuento por proveedor (total / destacados / reservados):');
for (const p of proveedores) {
  const l = articulos.filter((a) => a.proveedorId === p.id);
  console.log(
    `  ${p.id.padEnd(15)} ${String(l.length).padStart(5)} (portal ${p.totalArticulosOrigen}) · destacados ${l.filter((a) => a.destacado).length} · reservados ${l.filter((a) => a.reservadoParaAlta).length}`,
  );
}
const dest = articulos.filter((a) => a.destacado);
console.log(`Total artículos: ${articulos.length}`);
console.log(`Destacados: ${dest.length} (${conBajaResolucion} con origen < ${LADO_MINIMO_DESTACADO} px) · reservados para alta: ${articulos.filter((a) => a.reservadoParaAlta).length}`);
console.log(
  `FANSA - DEROMA destacados en caja: ${dest.filter((a) => a.proveedorId === 'fansa-deroma' && a.formato.tipo === 'caja').length} · COPLANT con equivalencias completas: ${dest.filter((a) => a.proveedorId === 'coplant' && a.equivalencias?.plantasPorPiso && a.equivalencias.plantasPorCarry).length}`,
);
console.log(`Sin imagen en origen: ${articulos.filter((a) => a.imagenes.length === 0).length} · fallos de descarga: ${fallosDescarga} · outlet: ${articulos.filter((a) => a.outlet).length}`);
for (const n of notasLogos) console.log(`Logos: ${n}`);
console.log(`Semilla: ${(Buffer.byteLength(json) / 1024 / 1024).toFixed(2)} MB sin comprimir`);
if (errores.length) {
  console.error(`${errores.length} errores (la semilla NO se ha escrito):`);
  for (const e of errores.slice(0, 40)) console.error(`  - ${e}`);
  process.exit(1);
}
console.log('0 errores');
