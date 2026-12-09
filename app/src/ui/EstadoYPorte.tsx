import { partesEstadoSolicitud } from '../domain/solicitudes';
import type { Solicitud } from '../domain/tipos';
import { BadgeEstado } from './BadgeEstado';

/**
 * Estado de la solicitud y, aparte, su porte: «Tramitada · porte de COPLANT pendiente». La misma regla en Central y
 * en el socio (`partesEstadoSolicitud`); estado e importe son independientes.
 */
export function EstadoYPorte({ solicitud }: { solicitud: Pick<Solicitud, 'estado' | 'bloques'> }) {
  const { porte } = partesEstadoSolicitud(solicitud);
  return (
    <span data-testid="estado-solicitud" className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1">
      <BadgeEstado estado={solicitud.estado} />
      {porte && (
        <>
          {' '}
          <span className="text-xs font-semibold text-aviso-texto">· {porte}</span>
        </>
      )}
    </span>
  );
}
