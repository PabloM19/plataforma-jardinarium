import { maxFormatos } from './cantidades';
import type { SemillaProveedor } from '../data/esquema-semilla';
import { aCentimos, formatEuros, sumar, totalLinea } from './dinero';
import { formatFecha } from './fechas';
import type { Cent, Producto, VersionCatalogo } from './tipos';

export interface FamiliaConRecuento {
  familia: string;
  total: number;
}

/** Familias con artículos publicados de un proveedor, de más a menos artículos. */
export function familiasDeProveedor(productos: Record<string, Producto>, proveedorId: string): FamiliaConRecuento[] {
  const cuenta = new Map<string, number>();
  for (const p of Object.values(productos)) {
    if (p.proveedorId !== proveedorId || !p.publicado) continue;
    cuenta.set(p.familia, (cuenta.get(p.familia) ?? 0) + 1);
  }
  return [...cuenta.entries()]
    .map(([familia, total]) => ({ familia, total }))
    .sort((a, b) => b.total - a.total || a.familia.localeCompare(b.familia, 'es'));
}

/** Artículos publicados por proveedor. */
export function recuentoPorProveedor(productos: Record<string, Producto>): Record<string, number> {
  const r: Record<string, number> = {};
  for (const p of Object.values(productos)) if (p.publicado) r[p.proveedorId] = (r[p.proveedorId] ?? 0) + 1;
  return r;
}

/** Total de artículos publicados (los reservados para alta no cuentan). */
export function totalPublicados(productos: Record<string, Producto>): number {
  return Object.values(productos).reduce((a, p) => a + (p.publicado ? 1 : 0), 0);
}

/** Destacados (foto local, con disponible y un importe por formato razonable), repartidos entre proveedores. */
export const TOPE_DESTACADO: Cent = 30000; // 300 € por formato

export function destacados(productos: Record<string, Producto>, max: number, topeFormato: Cent = TOPE_DESTACADO): Producto[] {
  const lista = Object.values(productos)
    .filter((p) => p.publicado && p.destacado && maxFormatos(p) >= 1 && totalLinea(p.precioNeto, p.formato.unidades, 1) <= topeFormato)
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const porProveedor = new Map<string, Producto[]>();
  for (const p of lista) porProveedor.set(p.proveedorId, [...(porProveedor.get(p.proveedorId) ?? []), p]);
  const salida: Producto[] = [];
  for (let i = 0; salida.length < max; i++) {
    let alguno = false;
    for (const grupo of porProveedor.values()) {
      const p = grupo[i];
      if (p && salida.length < max) {
        salida.push(p);
        alguno = true;
      }
    }
    if (!alguno) break;
  }
  return salida;
}

/** Importe (céntimos) de una selección {productoId → formatos}; ignora lo que no existe o vale 0. */
export function importeSeleccion(seleccion: Record<string, number>, productos: Record<string, Producto>): Cent {
  return sumar(
    Object.entries(seleccion).map(([id, formatos]) => {
      const p = productos[id];
      return p && formatos > 0 ? totalLinea(p.precioNeto, p.formato.unidades, formatos) : 0;
    }),
  );
}

/** «Tarifa v2 · vigente desde 02/12/2026» (o «fecha no registrada»). */
export function etiquetaVersion(v: VersionCatalogo | null): string {
  if (!v) return 'Sin tarifa vigente';
  return v.publicadaEl ? `Tarifa v${v.numero} · vigente desde ${formatFecha(v.publicadaEl)}` : `Tarifa v${v.numero} · fecha de actualización no registrada`;
}

export interface TextoCondiciones {
  pedidoMinimo: string;
  porte: string;
}
/** Condiciones de demo de un proveedor, ya formateadas (mínimo y porte). */
export function textoCondiciones(p: SemillaProveedor): TextoCondiciones {
  const minimo = p.condiciones.pedidoMinimo;
  const porte = p.condiciones.porte;
  let textoPorte = 'Porte: lo confirma Central';
  if (porte.tipo === 'conocido') {
    textoPorte = `Porte ${formatEuros(aCentimos(porte.importe))}`;
    if (porte.gratisDesde !== null) textoPorte += `, gratis desde ${formatEuros(aCentimos(porte.gratisDesde))}`;
  }
  return {
    pedidoMinimo: minimo === null ? 'Pedido mínimo no informado' : `Pedido mínimo ${formatEuros(aCentimos(minimo))}`,
    porte: textoPorte,
  };
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** «1 alta · 246 cambios de precio · 3 pendientes · 0 excluidas». */
export function textoResumenVersion(r: VersionCatalogo['resumen']): string {
  return [
    plural(r.altas, 'alta', 'altas'),
    plural(r.cambios, 'cambio de precio', 'cambios de precio'),
    plural(r.pendientes, 'pendiente', 'pendientes'),
    plural(r.excluidas, 'excluida', 'excluidas'),
  ].join(' · ');
}

/** Fecha de la tarifa vigente: sale de la versión (la misma fuente que `etiquetaVersion`), nunca de la fecha de la semilla. */
export function textoActualizacion(v: VersionCatalogo | null): string {
  return v?.publicadaEl ? `Actualizado el ${formatFecha(v.publicadaEl)}` : 'Fecha de actualización no registrada';
}
