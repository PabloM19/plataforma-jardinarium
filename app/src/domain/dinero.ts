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
  maximumFractionDigits: 2,
  useGrouping: 'always',
});
const FORMATO_PRECIO_MINIMO = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 3,
  maximumFractionDigits: 4,
  useGrouping: 'always',
});

/** 124050 → «1.240,50 €». `useGrouping: 'always'`: es-ES no agrupa los miles con 4 cifras por defecto. */
export function formatEuros(cent: Cent): string {
  return FORMATO_EUROS.format(cent / 100).replace(/\u00a0/g, ' ');
}

/**
 * Regla única de los precios por unidad: 2 decimales (0.985 → «0,99 €»). Solo si el importe es tan pequeño que
 * saldría «0,00 €» se muestran 3 o 4 (0.004 → «0,004 €»). Los totales no salen de aquí: se suman en céntimos.
 */
export function formatPrecio(euros: number): string {
  const f = euros > 0 && Math.round(euros * 100) === 0 ? FORMATO_PRECIO_MINIMO : FORMATO_PRECIO;
  return f.format(euros).replace(/\u00a0/g, ' ');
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

/** «54,43 € por caja 4 ud» (o «13,61 € por unidad» si el formato es de una unidad): una sola base para comparar precios. */
export function textoPrecioFormato(precioNetoUnidad: number, formato: { unidades: number; etiqueta: string }): string {
  return formato.unidades > 1
    ? `${formatEuros(precioPorFormato(precioNetoUnidad, formato.unidades))} por ${formato.etiqueta.toLowerCase()}`
    : `${formatPrecio(precioNetoUnidad)} por unidad`;
}

/** Precio de un formato de compra completo (un formato = `unidades` unidades; menos de 1 se trata como 1). */
export function precioPorFormato(precioNetoUnidad: number, unidades: number): Cent {
  return totalLinea(precioNetoUnidad, Math.max(1, unidades), 1);
}

/** Tope de un importe tecleado (10.000,00 €): un porte mayor es casi seguro un error de tecleo. */
export const IMPORTE_MAXIMO_CENT: Cent = 1_000_000;

const IMPORTE_TEXTO = /^(\d{1,7})(?:,(\d{1,2}))?$/;

/**
 * Importe tecleado en euros («35», «35,5», «35,50») → céntimos enteros, sin coma flotante. Estricto: solo dígitos
 * y una coma decimal con 1 o 2 cifras. Lanza un `Error` con el motivo si el texto no es válido o supera el máximo.
 */
export function importeDesdeTexto(texto: string, maximo: Cent = IMPORTE_MAXIMO_CENT): Cent {
  const t = texto.trim();
  if (t === '') throw new Error('Escribe un importe en euros.');
  const m = IMPORTE_TEXTO.exec(t);
  if (!m) throw new Error('Escribe el importe con cifras y, como mucho, dos decimales con coma, sin puntos de miles. Ej.: 35,00');
  const cent = Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
  if (cent > maximo) throw new Error(`El importe no puede superar ${formatEuros(maximo)}.`);
  return cent;
}
