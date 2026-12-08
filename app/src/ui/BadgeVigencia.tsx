import { etiquetaVigencia, type EstadoVigencia } from '../domain/vigencia';
import { Badge, type TonoBadge } from './Badge';

const TONO: Record<EstadoVigencia, TonoBadge> = { actualizado: 'exito', vence_pronto: 'aviso', fuera_de_plazo: 'error' };

/** Estado de vigencia de un disponible con su color. */
export function BadgeVigencia({ estado }: { estado: EstadoVigencia }) {
  return (
    <span data-testid="estado-vigencia" data-estado={estado}>
      <Badge tono={TONO[estado]}>{etiquetaVigencia(estado)}</Badge>
    </span>
  );
}
