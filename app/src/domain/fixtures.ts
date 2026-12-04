import { semillaMinima } from '../data/semilla-minima';
import type { SemillaPortal } from '../data/esquema-semilla';
import { construirBaseDemo, estadoInicialDesdeBase } from './estado-inicial';
import type { BaseCatalogo, EstadoDemo, Producto } from './tipos';

/** Utilidades de test: base y estado construidos con la semilla mínima (sin cargar el JSON grande). */
export const semilla: SemillaPortal = semillaMinima;
export function baseMinima(): BaseCatalogo {
  return construirBaseDemo(semilla);
}
export function estadoMinimo(): EstadoDemo {
  return estadoInicialDesdeBase(baseMinima());
}
export function prod(id: string, base: BaseCatalogo = baseMinima()): Producto {
  const p = base.productos[id];
  if (!p) throw new Error(`Producto de test inexistente: ${id}`);
  return p;
}
/** Producto sintético para reglas de cantidad. */
export function caja(unidades: number, extra: Partial<Producto> = {}): Producto {
  return {
    ...prod('fansa-deroma:DER-1001'),
    formato: { tipo: 'caja', unidades, etiqueta: `Caja ${unidades} ud` },
    ...extra,
  };
}
