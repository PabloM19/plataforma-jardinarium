import { DISPONIBLES_VIVERO, type DisponibleVivero } from '../data/disponibles-vivero';
import type { EstadoDemo } from './tipos';

/** Días que un disponible se considera vigente desde su última actualización. */
export const PLAZO_VIGENCIA_DIAS = 7;
/** «Vence pronto» cuando quedan este número de días o menos. */
export const AVISO_VIGENCIA_DIAS = 2;

export type EstadoVigencia = 'actualizado' | 'vence_pronto' | 'fuera_de_plazo';

const ETIQUETA: Record<EstadoVigencia, string> = {
  actualizado: 'Actualizado',
  vence_pronto: 'Vence pronto',
  fuera_de_plazo: 'Fuera de plazo',
};
export const etiquetaVigencia = (e: EstadoVigencia) => ETIQUETA[e];

const diaLocal = (iso: string) => {
  const d = new Date(iso);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
};

/** Días naturales (calendario local) desde la actualización hasta «ahora»; nunca negativos. */
export function antiguedadDias(actualizadoEl: string, ahora: string): number {
  return Math.max(0, Math.round((diaLocal(ahora) - diaLocal(actualizadoEl)) / 86_400_000));
}

/** Actualizado hasta que quedan ≤ 2 días; «Fuera de plazo» pasados 7 días. */
export function estadoVigencia(actualizadoEl: string, ahora: string): EstadoVigencia {
  const dias = antiguedadDias(actualizadoEl, ahora);
  if (dias > PLAZO_VIGENCIA_DIAS) return 'fuera_de_plazo';
  return PLAZO_VIGENCIA_DIAS - dias <= AVISO_VIGENCIA_DIAS ? 'vence_pronto' : 'actualizado';
}

export interface FilaVigencia {
  origen: DisponibleVivero;
  actualizadoEl: string;
  dias: number;
  estado: EstadoVigencia;
}

/** Un origen por fila, con la fecha del estado (o la del portal si aún no consta). */
export function filasVigencia(estado: Pick<EstadoDemo, 'disponiblesActualizadosEl'>, ahora: string): FilaVigencia[] {
  return DISPONIBLES_VIVERO.map((origen) => {
    const actualizadoEl = estado.disponiblesActualizadosEl[origen.id] ?? origen.actualizadoEl;
    return { origen, actualizadoEl, dias: antiguedadDias(actualizadoEl, ahora), estado: estadoVigencia(actualizadoEl, ahora) };
  });
}

export interface ResumenVigencia {
  alDia: number;
  vencenPronto: number;
  fueraDePlazo: number;
}
export function resumenVigencia(filas: readonly Pick<FilaVigencia, 'estado'>[]): ResumenVigencia {
  const n = (e: EstadoVigencia) => filas.filter((f) => f.estado === e).length;
  return { alDia: n('actualizado'), vencenPronto: n('vence_pronto'), fueraDePlazo: n('fuera_de_plazo') };
}
