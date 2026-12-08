import { FileText, Inbox, Megaphone, PackageCheck, Sprout, Truck, type LucideIcon } from 'lucide-react';
import type { EventoActividad, TipoActividad } from '../domain/cuadro-mando';
import { formatFechaHora } from '../domain/fechas';
import { Importe } from './Importe';

const ICONO_ACTIVIDAD: Record<TipoActividad, LucideIcon> = {
  solicitud: Inbox,
  tramitada: PackageCheck,
  'pedido-proveedor': Truck,
  'pedido-campana': Megaphone,
  disponible: Sprout,
};

/** Línea de tiempo de actividad reciente (cuadro de mando y última actividad del inicio de Central). */
export function ListaActividad({ eventos }: { eventos: readonly EventoActividad[] }) {
  return (
    <ol aria-label="Actividad reciente" className="relative space-y-4 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-borde">
      {eventos.map((e) => {
        const Icono = ICONO_ACTIVIDAD[e.tipo] ?? FileText;
        return (
          <li key={e.clave} data-testid="evento-actividad" data-tipo={e.tipo} className="relative flex gap-3">
            <span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-planta-soft text-planta ring-4 ring-superficie">
              <Icono size={15} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-sm font-semibold text-texto">{e.titulo}</span>
                {e.importe !== undefined && <Importe cent={e.importe} className="text-sm font-semibold text-marca-oscuro" />}
              </div>
              <div className="cifras text-xs text-texto-suave">{formatFechaHora(e.el)} · {e.detalle}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
