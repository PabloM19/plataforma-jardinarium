import type { Cent } from './tipos';

const FORMATO_EUROS = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
});

const FORMATO_PRECIO = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
  useGrouping: 'always',
});

/** 124050 → «1.240,50 €». `useGrouping: 'always'`: es-ES no agrupa los miles con 4 cifras por defecto. */
export function formatEuros(cent: Cent): string {
  return FORMATO_EUROS.format(cent / 100).replace(/\u00a0/g, ' ');
}

/** Precio unitario en € (hasta 4 decimales): 0.985 → «0,985 €». */
export function formatPrecio(euros: number): string {
  return FORMATO_PRECIO.format(euros).replace(/\u00a0/g, ' ');
}

/** € → céntimos enteros, sin deriva de coma flotante. */
export function aCentimos(euros: number): Cent {
  return Math.round(Number((euros * 100).toPrecision(12)));
}

/** Total de una línea en céntimos: round(precio unitario × unidades × 100). Se calcula una sola vez. */
export function totalLinea(precioNetoUnidad: number, unidadesPorFormato: number, formatos: number): Cent {
  return aCentimos(precioNetoUnidad * unidadesPorFormato * formatos);
}

export function sumar(importes: readonly Cent[]): Cent {
  return importes.reduce((a, b) => a + b, 0);
}

/** Porte efectivo de un bloque con su subtotal: gratis a partir de `gratisDesde`. `null` = pendiente. */
export function porteEfectivo(
  subtotal: Cent,
  porte: { tipo: 'conocido'; importe: Cent; gratisDesde: Cent | null } | { tipo: 'pendiente' },
): Cent | null {
  if (porte.tipo === 'pendiente') return null;
  if (porte.gratisDesde !== null && subtotal >= porte.gratisDesde) return 0;
  return porte.importe;
}
