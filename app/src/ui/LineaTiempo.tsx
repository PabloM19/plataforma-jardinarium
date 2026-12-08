import { CheckCircle2, ClipboardCheck, MessageSquare, PackageCheck, Pencil, Send, Truck, type LucideIcon } from 'lucide-react';
import { formatFechaHora } from '../domain/fechas';
import type { EstadoSolicitud, EventoSolicitud } from '../domain/tipos';

const ESTADO: Record<EstadoSolicitud, { titulo: string; icono: LucideIcon }> = {
  recibida: { titulo: 'Solicitud recibida', icono: Send },
  en_revision: { titulo: 'Central la está revisando', icono: ClipboardCheck },
  tramitada: { titulo: 'Solicitud tramitada', icono: PackageCheck },
};

function describir(e: EventoSolicitud): { titulo: string; icono: LucideIcon; texto?: string } {
  switch (e.tipo) {
    case 'creada':
      return { titulo: 'Solicitud enviada a Jardinarium', icono: Send };
    case 'estado':
      return { ...(e.estado ? ESTADO[e.estado] : { titulo: 'Cambio de estado', icono: CheckCircle2 }) };
    case 'ajuste':
      return { titulo: 'Ajuste de una línea', icono: Pencil, texto: e.texto };
    case 'nota':
      return { titulo: 'Nota', icono: MessageSquare, texto: e.texto };
    case 'porte':
      return { titulo: 'Porte confirmado', icono: Truck, texto: e.texto };
  }
}

/** Línea de tiempo vertical: del primer evento al último, con el actual resaltado. */
export function LineaTiempo({ eventos }: { eventos: readonly EventoSolicitud[] }) {
  return (
    <ol aria-label="Línea de tiempo" className="relative space-y-5 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-borde">
      {eventos.map((e, i) => {
        const d = describir(e);
        const Icono = d.icono;
        const ultimo = i === eventos.length - 1;
        return (
          <li key={`${e.el}-${i}`} data-testid="evento" className="relative flex gap-3">
            <span
              className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full ring-4 ring-superficie ${
                ultimo ? 'bg-marca text-white' : 'bg-planta-soft text-planta'
              }`}
            >
              <Icono size={15} aria-hidden="true" />
            </span>
            <div className="min-w-0 pt-0.5">
              <div className="text-sm font-semibold text-texto">{d.titulo}</div>
              <div className="cifras text-xs text-texto-suave">
                {formatFechaHora(e.el)} · {e.por}
              </div>
              {d.texto && <p className="mt-1 break-words rounded-lg bg-fondo px-3 py-2 text-sm text-texto">{d.texto}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
