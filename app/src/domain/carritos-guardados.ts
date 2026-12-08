import type { SemillaProveedor } from '../data/esquema-semilla';
import { areaDeProveedor, type AreaId } from './areas';
import type { EstadoDemo, Producto } from './tipos';

/** Carrito guardado: lo que un garden tiene a medias con un proveedor. Central no ve importes ni cantidades. */
export interface FilaCarritoGuardado {
  gardenId: string;
  proveedorId: string;
  proveedorNombre: string;
  area: AreaId;
  lineas: number;
  actualizadoEl: string | null;
}

/** Una fila por garden y proveedor con líneas en su pedido en curso. El borrador del escáner no cuenta. */
export function carritosGuardados(
  estado: Pick<EstadoDemo, 'carritos' | 'carritosActualizadosEl'>,
  productos: Readonly<Record<string, Pick<Producto, 'proveedorId'>>>,
  proveedores: Readonly<Record<string, Pick<SemillaProveedor, 'id' | 'nombre' | 'vertical'>>>,
): FilaCarritoGuardado[] {
  const filas: FilaCarritoGuardado[] = [];
  for (const [gardenId, carrito] of Object.entries(estado.carritos)) {
    const porProveedor = new Map<string, number>();
    for (const l of carrito) {
      const proveedorId = productos[l.productoId]?.proveedorId;
      if (proveedorId && proveedores[proveedorId]) porProveedor.set(proveedorId, (porProveedor.get(proveedorId) ?? 0) + 1);
    }
    for (const [proveedorId, lineas] of porProveedor) {
      const p = proveedores[proveedorId]!;
      filas.push({
        gardenId,
        proveedorId,
        proveedorNombre: p.nombre,
        area: areaDeProveedor(p).id,
        lineas,
        actualizadoEl: estado.carritosActualizadosEl[gardenId] ?? null,
      });
    }
  }
  return filas.sort((a, b) => a.gardenId.localeCompare(b.gardenId) || a.proveedorNombre.localeCompare(b.proveedorNombre));
}

export function filasDeArea(filas: readonly FilaCarritoGuardado[], area: AreaId | 'todas'): FilaCarritoGuardado[] {
  return area === 'todas' ? [...filas] : filas.filter((f) => f.area === area);
}

/** «Socios con pedidos abiertos» y «Pedidos abiertos» (un pedido abierto = un garden con un proveedor) del área. */
export function resumenCarritos(filas: readonly FilaCarritoGuardado[], area: AreaId | 'todas'): { socios: number; pedidos: number } {
  const delArea = filasDeArea(filas, area);
  return { socios: new Set(delArea.map((f) => f.gardenId)).size, pedidos: delArea.length };
}
