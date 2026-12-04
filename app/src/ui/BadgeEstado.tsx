import type { EstadoSolicitud } from '../domain/tipos';
import { Badge, type TonoBadge } from './Badge';

const DATOS: Record<EstadoSolicitud, { texto: string; tono: TonoBadge }> = {
  recibida: { texto: 'Recibida', tono: 'info' },
  en_revision: { texto: 'En revisión', tono: 'aviso' },
  tramitada: { texto: 'Tramitada', tono: 'exito' },
};

export function BadgeEstado({ estado }: { estado: EstadoSolicitud }) {
  const d = DATOS[estado];
  return <Badge tono={d.tono}>{d.texto}</Badge>;
}
