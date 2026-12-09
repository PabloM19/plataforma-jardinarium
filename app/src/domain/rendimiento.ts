export interface MedicionesVisita {
  /** Milisegundos hasta el primer byte de la respuesta. */
  primerByte: number | null;
  /** Milisegundos hasta que el DOM está cargado. */
  dom: number | null;
  /** Milisegundos hasta el evento de carga de la página. */
  carga: number | null;
}

type Navegacion = Pick<PerformanceNavigationTiming, 'responseStart' | 'domContentLoadedEventEnd' | 'loadEventEnd'>;

const valido = (n: number | undefined): number | null => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.round(n) : null);

/** Mediciones de la carga de la página a partir de la entrada de navegación (`null` = sin medición). */
export function medicionesDeNavegacion(entrada: Navegacion | undefined | null): MedicionesVisita {
  return { primerByte: valido(entrada?.responseStart), dom: valido(entrada?.domContentLoadedEventEnd), carga: valido(entrada?.loadEventEnd) };
}

/** Lee la entrada de navegación del navegador; sin Performance API devuelve «sin medición». */
export function medirVisita(): MedicionesVisita {
  const entrada = typeof performance !== 'undefined' && performance.getEntriesByType ? (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined) : undefined;
  return medicionesDeNavegacion(entrada);
}
