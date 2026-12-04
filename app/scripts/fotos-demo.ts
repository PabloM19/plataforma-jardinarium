/* Copia en local las fotos que se ven en la demo, por si falla la red en la reunión.
 * Regla genérica (sin listas de ids): todo artículo que la demo muestra con foto remota:
 *   1. líneas de las solicitudes del escenario;
 *   2. destacados del inicio;
 *   3. primera página de la tabla de cada proveedor (el orden por defecto del catálogo);
 *   4. filas que `generarFilas` produce para el proveedor del guion (revisión y «Lo que ven ahora los socios»).
 * Escribe public/img/demo/<clave>.webp y src/data/fotos-locales.json (las claves disponibles).
 * Uso: npm run fotos   (usa la caché datos/extraccion/img-cache; las descargas nuevas van a ritmo prudente). */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hidratarSemilla } from '../src/data/cargar-semilla.ts';
import type { SemillaPortalCompacta } from '../src/data/esquema-semilla.ts';
import { proveedorGuion } from '../src/data/escenario-demo.ts';
import { buscar } from '../src/domain/busqueda.ts';
import { destacados } from '../src/domain/catalogo-vista.ts';
import { construirBaseDemo, estadoInicialDesdeBase } from '../src/domain/estado-inicial.ts';
import { generarFilas } from '../src/domain/lote-simulado.ts';
import { claveFoto, rutaFotoLocal } from '../src/ui/clave-foto.ts';
import { aWebp, descargar, enParalelo } from './descarga.ts';

const APP = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = join(APP, 'public/img/demo');
const MANIFIESTO = join(APP, 'src/data/fotos-locales.json');
const PAGINA_TABLA = 40; // la mayor de las dos vistas del catálogo
const LADO = 240;
const CALIDAD = 70;

const semilla = hidratarSemilla(JSON.parse(readFileSync(join(APP, 'src/data/semilla-portal.json'), 'utf8')) as SemillaPortalCompacta);
const base = construirBaseDemo(semilla);
const estado = estadoInicialDesdeBase(base);

const urls = new Set<string>();
const remota = (r: string | null | undefined) => {
  if (r && /^https:\/\//.test(r)) urls.add(r);
};
for (const s of estado.solicitudes) for (const b of s.bloques) for (const l of b.lineas) remota(l.imagen);
for (const p of destacados(base.productos, 8)) remota(p.imagenes[0]);
for (const prov of Object.values(base.proveedores).filter((p) => p.conArticulos)) {
  for (const p of buscar(base.productos, '', base.proveedores, { proveedorId: prov.id, familia: null }).slice(0, PAGINA_TABLA)) remota(p.imagenes[0]);
}
const guion = base.proveedores[proveedorGuion];
if (guion) {
  for (const f of generarFilas(proveedorGuion, base.productos, [], guion.vertical)) remota(base.productos[f.productoId]?.imagenes[0]);
}

console.log(`Fotos remotas que se ven en la demo: ${urls.size}`);
mkdirSync(SALIDA, { recursive: true });
const claves: string[] = [];
let fallos = 0;
await enParalelo([...urls].sort(), 3, async (url) => {
  const destino = join(APP, 'public', rutaFotoLocal(url));
  try {
    if (!existsSync(destino)) {
      await aWebp(await descargar(url), destino, LADO, CALIDAD);
      await new Promise((ok) => setTimeout(ok, 120)); // ritmo prudente
    }
    claves.push(claveFoto(url));
  } catch (e) {
    fallos++;
    console.warn(`  aviso: sin copia local de ${url}: ${String(e).slice(0, 100)}`);
  }
});
// Limpia copias que ya no hacen falta.
const vigentes = new Set(claves.map((c) => `${c}.webp`));
for (const f of readdirSync(SALIDA)) if (!vigentes.has(f)) rmSync(join(SALIDA, f));
writeFileSync(MANIFIESTO, `${JSON.stringify(claves.sort())}\n`);
console.log(`Copias locales: ${claves.length} · fallos: ${fallos}`);
