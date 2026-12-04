import type { Producto } from './tipos';
import type { SemillaProveedor, Vertical } from '../data/esquema-semilla';

/** Minúsculas, sin tildes (NFD) y con y→i (Cyclamen = Ciclamen). */
export function normalizarTexto(t: string): string {
  return t
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/y/g, 'i')
    .trim();
}

export interface FiltrosBusqueda {
  ambito?: 'todas' | Vertical;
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
  const q = normalizarTexto(consulta);
  const terminos = q.split(/\s+/).filter(Boolean);
  const ambito = filtros.ambito ?? 'todas';
  const exactos: Producto[] = [];
  const resto: Producto[] = [];
  for (const p of lista) {
    if (!p.publicado) continue;
    if (filtros.proveedorId && p.proveedorId !== filtros.proveedorId) continue;
    if (filtros.familia && p.familia !== filtros.familia) continue;
    if (ambito !== 'todas' && proveedores[p.proveedorId]?.vertical !== ambito) continue;
    if (terminos.length) {
      const texto = normalizarTexto(`${p.nombre} ${p.nombreBotanico ?? ''} ${p.referencia}`);
      const porEan = p.ean !== null && p.ean === consulta.trim();
      if (!porEan && !terminos.every((t) => texto.includes(t))) continue;
      if (porEan || normalizarTexto(p.referencia) === q) {
        exactos.push(p);
        continue;
      }
    }
    resto.push(p);
  }
  const porNombre = (a: Producto, b: Producto) => a.nombre.localeCompare(b.nombre, 'es') || a.id.localeCompare(b.id);
  return [...exactos.sort(porNombre), ...resto.sort(porNombre)];
}
