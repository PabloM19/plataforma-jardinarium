import { etiquetaTotal } from '../domain/carrito';
import { resumenSolicitud, totalSolicitud } from '../domain/solicitudes';
import type { Solicitud } from '../domain/tipos';
import { Importe } from './Importe';

interface Props {
  solicitud: Solicitud;
  className?: string;
  /** Rotula siempre («Total sin IVA»); si no, solo cuando el importe es parcial. */
  rotuloSiempre?: boolean;
}

/** Importe de una solicitud en listas e inicios: con porte pendiente lleva «Importe parcial sin IVA» (`etiquetaTotal`). */
export function ImporteSolicitud({ solicitud, className = '', rotuloSiempre = false }: Props) {
  const resumen = resumenSolicitud(solicitud);
  const parcial = resumen.portesPendientes > 0;
  return (
    <span className="inline-block text-right">
      <Importe cent={totalSolicitud(solicitud)} className={`block ${className}`} />
      {(parcial || rotuloSiempre) && (
        <span className={`block text-[11px] ${parcial ? 'font-semibold text-aviso-texto' : 'text-texto-suave'}`} data-testid="rotulo-importe">
          {etiquetaTotal(resumen)}
        </span>
      )}
    </span>
  );
}
