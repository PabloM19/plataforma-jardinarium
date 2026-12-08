import { etiquetaEstado } from '../domain/solicitudes';
import type { EstadoSolicitud } from '../domain/tipos';
import { Badge, type TonoBadge } from './Badge';

const TONO: Record<EstadoSolicitud, TonoBadge> = {
  recibida: 'info',
  en_revision: 'aviso',
  tramitada: 'exito',
};

export function BadgeEstado({ estado }: { estado: EstadoSolicitud }) {
  return <Badge tono={TONO[estado]}>{etiquetaEstado(estado)}</Badge>;
}
