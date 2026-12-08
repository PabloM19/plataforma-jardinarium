import { ajustarAPermitido, normalizarFormatos } from './cantidades';
import { aCentimos, porteEfectivo, sumar, totalLinea } from './dinero';
import type { Cent, LineaCarrito, PorteBloque, Producto } from './tipos';
import type { SemillaProveedor } from '../data/esquema-semilla';

export interface ResultadoCarrito {
  carrito: LineaCarrito[];
  aviso: string | null;
  /** Formatos que han entrado de verdad (puede ser menos de los pedidos si hay recorte por disponible). */
  anadidos?: number;
}

/** Suma formatos a la línea (si existe) y vuelve a validar el máximo. Con menos de 1 formato no añade nada. */
export function anadirAlCarrito(carrito: readonly LineaCarrito[], p: Producto, formatos: number): ResultadoCarrito {
  if (!(normalizarFormatos(formatos) >= 1)) return { carrito: [...carrito], aviso: 'Elige una cantidad', anadidos: 0 };
  const existente = carrito.find((l) => l.productoId === p.id);
  const suma = (existente?.formatos ?? 0) + normalizarFormatos(formatos);
  const r = fijarFormatos(carrito, p, suma, existente?.precioAlAnadir);
  const ahora = r.carrito.find((l) => l.productoId === p.id)?.formatos ?? 0;
  return { ...r, anadidos: Math.max(0, ahora - (existente?.formatos ?? 0)) };
}

/** Fija los formatos (validados). 0 elimina la línea. */
export function fijarFormatos(
  carrito: readonly LineaCarrito[],
  p: Producto,
  formatos: number,
  precioAlAnadir?: number,
): ResultadoCarrito {
  const { formatos: ok, aviso } = ajustarAPermitido(formatos, p);
  const resto = carrito.filter((l) => l.productoId !== p.id);
  if (ok === 0) return { carrito: resto, aviso };
  const previa = carrito.find((l) => l.productoId === p.id);
  const linea: LineaCarrito = { productoId: p.id, formatos: ok, precioAlAnadir: precioAlAnadir ?? previa?.precioAlAnadir ?? p.precioNeto };
  // Conserva el orden de inserción: la línea editada ocupa su sitio.
  const indice = carrito.findIndex((l) => l.productoId === p.id);
  const salida = [...resto];
  salida.splice(indice === -1 ? salida.length : indice, 0, linea);
  return { carrito: salida, aviso };
}

export function quitarDelCarrito(carrito: readonly LineaCarrito[], productoId: string): LineaCarrito[] {
  return carrito.filter((l) => l.productoId !== productoId);
}

/** El socio da por vistos los precios nuevos: la línea pasa a congelar el vigente. */
export function reconocerPrecios(carrito: readonly LineaCarrito[], productos: Record<string, Producto>): LineaCarrito[] {
  return carrito.map((l) => {
    const p = productos[l.productoId];
    return p ? { ...l, precioAlAnadir: p.precioNeto } : l;
  });
}

export interface LineaCarritoVista {
  linea: LineaCarrito;
  producto: Producto;
  total: Cent; // con el precio VIGENTE (el que se congelaría al enviar)
  precioActualizado: boolean;
}

export function lineasVista(carrito: readonly LineaCarrito[], productos: Record<string, Producto>): LineaCarritoVista[] {
  const salida: LineaCarritoVista[] = [];
  for (const linea of carrito) {
    const producto = productos[linea.productoId];
    if (!producto || !producto.publicado) continue;
    salida.push({
      linea,
      producto,
      total: totalLinea(producto.precioNeto, producto.formato.unidades, linea.formatos),
      precioActualizado: aCentimos(producto.precioNeto * 1e4) !== aCentimos(linea.precioAlAnadir * 1e4),
    });
  }
  return salida;
}

export interface BloqueCarrito {
  proveedorId: string;
  proveedorNombre: string;
  lineas: LineaCarritoVista[];
  subtotal: Cent;
  pedidoMinimo: Cent | null;
  faltaParaMinimo: Cent; // 0 si se llega o no hay mínimo
  porte: PorteBloque;
  porteAplicado: Cent | null; // null = pendiente; 0 = gratis
}

export function porteDeProveedor(p: SemillaProveedor): PorteBloque {
  const porte = p.condiciones.porte;
  return porte.tipo === 'pendiente'
    ? { tipo: 'pendiente' }
    : { tipo: 'conocido', importe: aCentimos(porte.importe), gratisDesde: porte.gratisDesde === null ? null : aCentimos(porte.gratisDesde) };
}

export function construirBloque(
  proveedor: SemillaProveedor,
  lineas: LineaCarritoVista[],
  subtotal: Cent,
): BloqueCarrito {
  const pedidoMinimo = proveedor.condiciones.pedidoMinimo === null ? null : aCentimos(proveedor.condiciones.pedidoMinimo);
  const porte = porteDeProveedor(proveedor);
  return {
    proveedorId: proveedor.id,
    proveedorNombre: proveedor.nombre,
    lineas,
    subtotal,
    pedidoMinimo,
    faltaParaMinimo: pedidoMinimo === null ? 0 : Math.max(0, pedidoMinimo - subtotal),
    porte,
    porteAplicado: porteEfectivo(subtotal, porte),
  };
}

/** Agrupa por proveedor (orden de primera aparición en el carrito). */
export function agruparPorProveedor(
  carrito: readonly LineaCarrito[],
  productos: Record<string, Producto>,
  proveedores: Record<string, SemillaProveedor>,
): BloqueCarrito[] {
  const grupos = new Map<string, LineaCarritoVista[]>();
  for (const v of lineasVista(carrito, productos)) {
    const g = grupos.get(v.producto.proveedorId) ?? [];
    g.push(v);
    grupos.set(v.producto.proveedorId, g);
  }
  const bloques: BloqueCarrito[] = [];
  for (const [id, lineas] of grupos) {
    const proveedor = proveedores[id];
    if (!proveedor) continue;
    bloques.push(construirBloque(proveedor, lineas, sumar(lineas.map((l) => l.total))));
  }
  return bloques;
}

/** Importe de la mercancía (suma de subtotales de bloque), sin portes. */
export function subtotalCarrito(bloques: readonly BloqueCarrito[]): Cent {
  return sumar(bloques.map((b) => b.subtotal));
}

/** Suma de bloques + portes conocidos. */
export function totalCarrito(bloques: readonly BloqueCarrito[]): Cent {
  return sumar(bloques.map((b) => b.subtotal)) + sumar(bloques.map((b) => b.porteAplicado ?? 0));
}

export function portesPendientes(bloques: readonly { porteAplicado: Cent | null }[]): number {
  return bloques.filter((b) => b.porteAplicado === null).length;
}

export interface ResumenImportes {
  mercancia: Cent; // suma de subtotales de bloque
  portes: Cent; // suma de portes conocidos
  portesPendientes: number; // bloques cuyo porte lo confirma Central
  proveedoresPortePendiente: string[]; // sus nombres
  total: Cent; // mercancía + portes conocidos
}

/** Desglose del carrito. `total` coincide siempre con `totalCarrito`. */
export function resumenCarrito(bloques: readonly BloqueCarrito[]): ResumenImportes {
  const mercancia = subtotalCarrito(bloques);
  const portes = sumar(bloques.map((b) => b.porteAplicado ?? 0));
  const proveedoresPortePendiente = bloques.filter((b) => b.porteAplicado === null).map((b) => b.proveedorNombre);
  return { mercancia, portes, portesPendientes: portesPendientes(bloques), proveedoresPortePendiente, total: mercancia + portes };
}

/** Base en minúscula: «porte de COPLANT pendiente» (uno) o «2 portes pendientes» (varios); null si no hay ninguno. */
export function descripcionPortesPendientes(nombres: readonly string[]): string | null {
  if (nombres.length === 0) return null;
  return nombres.length === 1 ? `porte de ${nombres[0]} pendiente` : `${nombres.length} portes pendientes`;
}

/** La misma frase con mayúscula inicial: «Porte de COPLANT pendiente». */
export function textoPortesPendientes(nombres: readonly string[]): string | null {
  const d = descripcionPortesPendientes(nombres);
  return d === null ? null : d.charAt(0).toUpperCase() + d.slice(1);
}

/** Concordancia de las frases sobre portes pendientes con 1 o varios: una sola fuente para resumen, acuse y modal. */
export function frasesPortePendiente(n: number): { confirma: string; noSumado: string; confirmarlo: string } {
  return n > 1
    ? { confirma: 'los confirma Central', noSumado: 'no están sumados', confirmarlo: 'confirmarlos' }
    : { confirma: 'lo confirma Central', noSumado: 'no está sumado', confirmarlo: 'confirmarlo' };
}

/** Rótulo del total: con algún porte pendiente el importe es parcial. Regla única de Central y del socio. */
export function etiquetaTotal(r: Pick<ResumenImportes, 'portesPendientes'>): string {
  return r.portesPendientes > 0 ? 'Importe parcial sin IVA' : 'Total sin IVA';
}
