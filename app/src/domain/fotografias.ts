import type { SemillaProveedor } from '../data/esquema-semilla';
import { areaDeProveedor, type AreaId } from './areas';
import type { Producto } from './tipos';

/** Un artículo tiene foto si trae al menos una imagen (la misma regla que `ImagenProducto`: sin ruta, estado neutro). */
export const tieneFoto = (p: Pick<Producto, 'imagenes'>): boolean => p.imagenes.some((i) => i.trim() !== '');

export interface FotosProveedor {
  proveedorId: string;
  nombre: string;
  area: AreaId;
  total: number;
  conFoto: number;
  sinFoto: number;
  /** 0 a 100, redondeado hacia abajo para no marcar «100 %» con artículos pendientes. */
  porcentaje: number;
}

/** Fotos por proveedor con catálogo en la demo, de más a menos artículos sin foto. */
export function fotosPorProveedor(productos: Readonly<Record<string, Producto>>, proveedores: Readonly<Record<string, SemillaProveedor>>): FotosProveedor[] {
  const cuenta = new Map<string, { total: number; conFoto: number }>();
  for (const p of Object.values(productos)) {
    if (!p.publicado) continue;
    const c = cuenta.get(p.proveedorId) ?? { total: 0, conFoto: 0 };
    c.total++;
    if (tieneFoto(p)) c.conFoto++;
    cuenta.set(p.proveedorId, c);
  }
  return [...cuenta.entries()]
    .filter(([id]) => proveedores[id])
    .map(([id, c]) => ({
      proveedorId: id,
      nombre: proveedores[id]!.nombre,
      area: areaDeProveedor(proveedores[id]!).id,
      total: c.total,
      conFoto: c.conFoto,
      sinFoto: c.total - c.conFoto,
      porcentaje: Math.floor((c.conFoto / c.total) * 100),
    }))
    .sort((a, b) => b.sinFoto - a.sinFoto || a.nombre.localeCompare(b.nombre, 'es'));
}

/** Los primeros artículos publicados sin foto de un proveedor, por referencia. */
export function articulosSinFoto(productos: Readonly<Record<string, Producto>>, proveedorId: string, limite: number): Producto[] {
  return Object.values(productos)
    .filter((p) => p.publicado && p.proveedorId === proveedorId && !tieneFoto(p))
    .sort((a, b) => a.referencia.localeCompare(b.referencia, 'es', { numeric: true }))
    .slice(0, limite);
}
