import { Check } from 'lucide-react';

export const PASOS_CARGA = ['Archivos', 'Procesamiento', 'Revisión', 'Publicación'] as const;

/** Recorrido de una carga de tarifa. `actual` es el índice del paso en curso (4 = todo hecho). Sobre fondo oscuro. */
export function PasosCarga({ actual, className = '' }: { actual: number; className?: string }) {
  return (
    <ol aria-label="Pasos de la carga" className={`flex flex-wrap items-center gap-x-2 gap-y-2 ${className}`}>
      {PASOS_CARGA.map((p, i) => {
        const hecho = i < actual;
        const enCurso = i === actual;
        return (
          <li key={p} aria-current={enCurso ? 'step' : undefined} className="flex items-center gap-2">
            <span
              className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${
                hecho ? 'bg-oro text-central-oscuro' : enCurso ? 'bg-white text-central-oscuro ring-4 ring-oro/40' : 'border border-white/30 text-white/60'
              }`}
            >
              {hecho ? <Check size={14} aria-hidden="true" /> : i + 1}
            </span>
            <span className={`text-sm ${enCurso ? 'font-semibold text-white' : hecho ? 'text-white/85' : 'text-white/55'}`}>{p}</span>
            {i < PASOS_CARGA.length - 1 && <span aria-hidden="true" className={`mx-1 hidden h-px w-6 sm:block ${hecho ? 'bg-oro' : 'bg-white/25'}`} />}
          </li>
        );
      })}
    </ol>
  );
}
