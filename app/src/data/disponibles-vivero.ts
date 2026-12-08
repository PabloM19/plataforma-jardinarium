/**
 * Orígenes de disponible de vivero tal como los muestra el portal actual (dato del portal a 08/12/2026).
 * Lo que distingue a un origen es un campo de su fila, nunca un `if` por vivero. El `id` coincide con el id del
 * proveedor en la semilla cuando ese vivero existe como proveedor (si no existe, no se pinta su nº de artículos).
 */
export type FormatoOrigen = 'Web' | 'JSON' | 'XLS' | 'PDF';

export interface DisponibleVivero {
  id: string;
  nombre: string;
  formato: FormatoOrigen;
  /** Cómo se actualiza el disponible, en palabras del portal. */
  actualizacion: string;
  /** Artículos sin foto (dato del portal). */
  fotosPendientes: number;
  /** Última actualización en el portal (ISO; mediodía UTC para que el día no cambie con la zona horaria). */
  actualizadoEl: string;
}

export const DISPONIBLES_VIVERO: readonly DisponibleVivero[] = [
  { id: 'coplant', nombre: 'COPLANT', formato: 'Web', actualizacion: 'Lectura directa de la web del vivero', fotosPendientes: 156, actualizadoEl: '2026-12-04T12:00:00.000Z' },
  { id: 'corma', nombre: 'CORMA', formato: 'JSON', actualizacion: 'JSON exportado desde su intranet', fotosPendientes: 44, actualizadoEl: '2026-12-05T12:00:00.000Z' },
  { id: 'poleplants', nombre: 'POLEPLANTS', formato: 'XLS', actualizacion: 'Hoja XLS semanal', fotosPendientes: 31, actualizadoEl: '2026-12-05T12:00:00.000Z' },
  { id: 'royal-plants', nombre: 'ROYAL PLANTS', formato: 'PDF', actualizacion: 'PDF original (unidades y carrys, sin pisos)', fotosPendientes: 0, actualizadoEl: '2026-12-07T12:00:00.000Z' },
  { id: 'sempreflora', nombre: 'Sempreflora', formato: 'JSON', actualizacion: 'JSON exportado desde su intranet', fotosPendientes: 4, actualizadoEl: '2026-12-05T12:00:00.000Z' },
  { id: 'viveros-amoros', nombre: 'Viveros Amoros', formato: 'PDF', actualizacion: 'PDF original', fotosPendientes: 2, actualizadoEl: '2026-12-06T12:00:00.000Z' },
];

/** Fecha de última actualización de cada origen en el estado de partida. */
export const DISPONIBLES_INICIALES: Readonly<Record<string, string>> = Object.fromEntries(DISPONIBLES_VIVERO.map((d) => [d.id, d.actualizadoEl]));

export const ROTULO_DATO_PORTAL = 'dato del portal a 08/12/2026';
