import type { Producto } from './tipos';
import type { SemillaProveedor } from '../data/esquema-semilla';
import { areaDeProveedor, enAmbito, type AreaId } from './areas';

/** Minúsculas, sin tildes (NFD) y con y→i (Cyclamen = Ciclamen). */
export function normalizarTexto(t: string): string {
  return t
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/y/g, 'i')
    .trim();
}

/** Longitud máxima de la consulta que se analiza: la búsqueda es texto contra datos locales y no debe crecer sin tope. */
export const MAX_CONSULTA = 80;
/** Mínimo de caracteres para sugerir proveedores. */
export const MIN_CONSULTA_PROVEEDOR = 2;

/** Términos de una consulta: secuencias alfanuméricas tras `normalizarTexto` («FANSA - DEROMA» → `fansa`, `deroma`). */
export function terminosBusqueda(consulta: string): string[] {
  return normalizarTexto(consulta.slice(0, MAX_CONSULTA)).match(/[\p{L}\p{N}]+/gu) ?? [];
}

const colador = new Intl.Collator('es');
const textoCache = new WeakMap<Producto, { proveedor: string; texto: string }>();
/** Texto normalizado de un producto (con su proveedor), cacheado por identidad: la búsqueda global no debe bloquear. */
function textoBuscable(p: Producto, proveedor: string): string {
  let c = textoCache.get(p);
  if (c === undefined || c.proveedor !== proveedor) {
    c = { proveedor, texto: normalizarTexto(`${p.nombre} ${p.nombreBotanico ?? ''} ${p.referencia} ${proveedor}`) };
    textoCache.set(p, c);
  }
  return c.texto;
}

export interface FiltrosBusqueda {
  ambito?: 'todas' | AreaId;
  proveedorId?: string | null;
  familia?: string | null;
}

/**
 * Busca por nombre, nombre botánico, referencia (parcial) y EAN (exacto). Solo productos publicados.
 * Todos los términos deben aparecer. Primero las coincidencias exactas de EAN/referencia.
 */
export function buscar(
  productos: Record<string, Producto> | readonly Producto[],
  consulta: string,
  proveedores: Record<string, SemillaProveedor>,
  filtros: FiltrosBusqueda = {},
): Producto[] {
  const lista = Array.isArray(productos) ? (productos as readonly Producto[]) : Object.values(productos as Record<string, Producto>);
  const consultaAcotada = consulta.slice(0, MAX_CONSULTA);
  const q = normalizarTexto(consultaAcotada);
  const terminos = terminosBusqueda(consultaAcotada);
  // Una consulta con texto pero sin letras ni cifras («---») no encuentra nada; la vacía recorre el catálogo.
  if (q !== '' && terminos.length === 0) return [];
  const ambito = filtros.ambito ?? 'todas';
  const exactos: Producto[] = [];
  const resto: Producto[] = [];
  for (const p of lista) {
    if (!p.publicado) continue;
    if (filtros.proveedorId && p.proveedorId !== filtros.proveedorId) continue;
    if (filtros.familia && p.familia !== filtros.familia) continue;
    if (ambito !== 'todas') {
      const prov = proveedores[p.proveedorId];
      if (!prov || areaDeProveedor(prov).id !== ambito) continue;
    }
    if (terminos.length) {
      const texto = textoBuscable(p, proveedores[p.proveedorId]?.nombre ?? '');
      const porEan = p.ean !== null && p.ean === consultaAcotada.trim();
      if (!porEan && !terminos.every((t) => texto.includes(t))) continue;
      if (porEan || normalizarTexto(p.referencia) === q) {
        exactos.push(p);
        continue;
      }
    }
    resto.push(p);
  }
  const porNombre = (a: Producto, b: Producto) => colador.compare(a.nombre, b.nombre) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return [...exactos.sort(porNombre), ...resto.sort(porNombre)];
}

/**
 * Proveedores con catálogo cuyo nombre contiene todos los términos de la consulta (por nombre, sin tildes ni
 * mayúsculas). Con menos de 2 caracteres no sugiere ninguno. Orden alfabético.
 */
export function buscarProveedores(
  consulta: string,
  proveedores: Record<string, SemillaProveedor>,
  filtros: Pick<FiltrosBusqueda, 'ambito'> = {},
): SemillaProveedor[] {
  if (consulta.trim().length < MIN_CONSULTA_PROVEEDOR) return [];
  const terminos = terminosBusqueda(consulta);
  if (terminos.length === 0) return [];
  const ambito = filtros.ambito ?? 'todas';
  return Object.values(proveedores)
    .filter((p) => p.conArticulos && enAmbito(p, ambito))
    .filter((p) => {
      const nombre = normalizarTexto(p.nombre);
      return terminos.every((t) => nombre.includes(t));
    })
    .sort((a, b) => colador.compare(a.nombre, b.nombre) || (a.id < b.id ? -1 : 1));
}
