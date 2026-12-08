import { useMemo } from 'react';
import { gardens, usuarioPorId } from '../data/escenario-demo';
import { agruparPorProveedor, subtotalCarrito, totalCarrito } from '../domain/carrito';
import { versionVigente } from '../domain/catalogo';
import { vistaBorrador } from '../domain/escaner';
import type { LineaBorrador, LineaCarrito, VersionCatalogo } from '../domain/tipos';
import { selectProductos, useDemo } from './demo';

export function useProductos() {
  return useDemo(selectProductos);
}
export function useProveedores() {
  return useDemo((s) => s.base?.proveedores ?? {});
}
export function useUsuario() {
  const id = useDemo((s) => s.estado.sesion?.usuarioId);
  return id ? usuarioPorId(id) ?? null : null;
}
export function useGarden() {
  const u = useUsuario();
  return gardens.find((g) => g.id === u?.gardenId) ?? null;
}
const VACIO: LineaCarrito[] = [];
export function useCarrito(): LineaCarrito[] {
  const gardenId = useUsuario()?.gardenId;
  return useDemo((s) => (gardenId ? s.estado.carritos[gardenId] : undefined) ?? VACIO);
}
/** Resumen del pedido actual (líneas y total desde domain/). */
export function useResumenCarrito() {
  const carrito = useCarrito();
  const productos = useProductos();
  const proveedores = useProveedores();
  return useMemo(() => {
    const bloques = agruparPorProveedor(carrito, productos, proveedores);
    return { lineas: bloques.reduce((a, b) => a + b.lineas.length, 0), subtotal: subtotalCarrito(bloques), total: totalCarrito(bloques), bloques };
  }, [carrito, productos, proveedores]);
}
export function useVersion(proveedorId: string): VersionCatalogo | null {
  return useDemo((s) => versionVigente(s.estado.catalogos, proveedorId));
}

/** Líneas del carrito del garden como {productoId → formatos}. */
export function useFormatosEnPedido(): Record<string, number> {
  const carrito = useCarrito();
  return useMemo(() => Object.fromEntries(carrito.map((l) => [l.productoId, l.formatos])), [carrito]);
}

const BORRADOR_VACIO: LineaBorrador[] = [];
/** Borrador del escáner del garden en sesión (vacío para Central) con sus líneas y su importe desde `domain/`. */
export function useBorradorEscaner() {
  const gardenId = useUsuario()?.gardenId;
  const borrador = useDemo((s) => (gardenId ? s.estado.borradoresEscaner[gardenId] : undefined) ?? BORRADOR_VACIO);
  const productos = useProductos();
  const proveedores = useProveedores();
  return useMemo(() => vistaBorrador(borrador, productos, proveedores), [borrador, productos, proveedores]);
}
