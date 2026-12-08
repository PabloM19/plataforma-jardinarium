import type { SemillaProveedor } from '../data/esquema-semilla';
import { areaDeProveedor, type Area } from './areas';
import { ajustarAPermitido, motivoSinCantidad } from './cantidades';
import { anadirAlCarrito } from './carrito';
import { sumar, totalLinea } from './dinero';
import type { Cent, LineaBorrador, LineaCarrito, Producto } from './tipos';

/** Longitud máxima del código que se analiza: lo que llega de un lector o de un teclado no debe crecer sin tope. */
export const MAX_CODIGO = 64;

/** Código acotado a 64 caracteres, sin espacios ni distinción de mayúsculas. Solo para comparar por igualdad. */
export function normalizarCodigo(codigo: string): string {
  return codigo.slice(0, MAX_CODIGO).replace(/\s+/gu, '').toLowerCase();
}

export type ResultadoCodigo =
  | { tipo: 'unico'; producto: Producto }
  | { tipo: 'varios'; productos: Producto[] }
  | { tipo: 'fuera_de_area'; productos: Producto[] }
  | { tipo: 'ninguno' };

/**
 * Qué artículo es un código: coincidencia exacta de EAN o referencia entre los publicados.
 * Solo Brico y Deco: si el código solo existe en Planta Viva, `fuera_de_area`.
 */
export function resolverCodigo(
  codigo: string,
  productos: Record<string, Producto> | readonly Producto[],
  proveedores: Record<string, SemillaProveedor>,
): ResultadoCodigo {
  const q = normalizarCodigo(codigo);
  if (q === '') return { tipo: 'ninguno' };
  const lista = Array.isArray(productos) ? (productos as readonly Producto[]) : Object.values(productos as Record<string, Producto>);
  const dentro: Producto[] = [];
  const fuera: Producto[] = [];
  for (const p of lista) {
    if (!p.publicado) continue;
    if (normalizarCodigo(p.referencia) !== q && (p.ean === null || normalizarCodigo(p.ean) !== q)) continue;
    const prov = proveedores[p.proveedorId];
    if (!prov) continue;
    (areaDeProveedor(prov).escaner ? dentro : fuera).push(p);
  }
  if (dentro.length === 1) return { tipo: 'unico', producto: dentro[0]! };
  if (dentro.length > 1) return { tipo: 'varios', productos: dentro };
  return fuera.length > 0 ? { tipo: 'fuera_de_area', productos: fuera } : { tipo: 'ninguno' };
}

export interface ResultadoBorrador {
  borrador: LineaBorrador[];
  aviso: string | null;
}

/** Fija los formatos de un artículo en el borrador (validados contra el máximo). 0 quita la línea. */
export function fijarEnBorrador(borrador: readonly LineaBorrador[], p: Producto, formatos: number): ResultadoBorrador {
  const { formatos: ok, aviso } = ajustarAPermitido(formatos, p);
  const resto = borrador.filter((l) => l.productoId !== p.id);
  if (ok === 0) return { borrador: resto, aviso };
  const indice = borrador.findIndex((l) => l.productoId === p.id);
  const salida = [...resto];
  salida.splice(indice === -1 ? salida.length : indice, 0, { productoId: p.id, formatos: ok });
  return { borrador: salida, aviso };
}

/** Una lectura suma 1 formato; si el artículo ya topó con su disponible, no pasa de ahí y avisa. */
export function acumular(borrador: readonly LineaBorrador[], p: Producto): ResultadoBorrador & { anadido: boolean } {
  const antes = borrador.find((l) => l.productoId === p.id)?.formatos ?? 0;
  const r = fijarEnBorrador(borrador, p, antes + 1);
  const entro = (r.borrador.find((l) => l.productoId === p.id)?.formatos ?? 0) > antes;
  return { borrador: r.borrador, aviso: entro ? null : (r.aviso ?? motivoSinCantidad(p, antes)), anadido: entro };
}

/** Pasa el borrador al pedido con las mismas reglas de siempre (`anadirAlCarrito`): suma, recorta al máximo y avisa. */
export function pasarAPedido(
  carrito: readonly LineaCarrito[],
  borrador: readonly LineaBorrador[],
  productos: Record<string, Producto>,
): { carrito: LineaCarrito[]; avisos: string[] } {
  let actual = [...carrito];
  const avisos: string[] = [];
  for (const l of borrador) {
    const p = productos[l.productoId];
    if (!p || !p.publicado) continue;
    const r = anadirAlCarrito(actual, p, l.formatos);
    actual = r.carrito;
    if (r.aviso) avisos.push(`«${p.nombre}»: ${r.aviso}`);
  }
  return { carrito: actual, avisos };
}

export interface LineaBorradorVista {
  linea: LineaBorrador;
  producto: Producto;
  proveedor: SemillaProveedor;
  area: Area;
  total: Cent;
}

/** Líneas del borrador con su artículo, proveedor, área e importe; ignora las que ya no están publicadas. */
export function vistaBorrador(
  borrador: readonly LineaBorrador[],
  productos: Record<string, Producto>,
  proveedores: Record<string, SemillaProveedor>,
): { lineas: LineaBorradorVista[]; total: Cent } {
  const lineas: LineaBorradorVista[] = [];
  for (const linea of borrador) {
    const producto = productos[linea.productoId];
    const proveedor = producto ? proveedores[producto.proveedorId] : undefined;
    if (!producto || !producto.publicado || !proveedor) continue;
    lineas.push({ linea, producto, proveedor, area: areaDeProveedor(proveedor), total: totalLinea(producto.precioNeto, producto.formato.unidades, linea.formatos) });
  }
  return { lineas, total: sumar(lineas.map((l) => l.total)) };
}
