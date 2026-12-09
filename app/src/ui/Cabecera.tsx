import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

export interface Miga {
  etiqueta: string;
  to?: string;
}

export function Migas({ migas }: { migas: Miga[] }) {
  return (
    <nav aria-label="Ruta de navegación" className="mb-3">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-texto-suave">
        {migas.map((m, i) => (
          <li key={`${m.etiqueta}-${i}`} className="flex items-center gap-1">
            {i > 0 && <ChevronRight size={12} aria-hidden="true" />}
            {m.to ? (
              <Link to={m.to} className="font-medium hover:text-marca hover:underline">
                {m.etiqueta}
              </Link>
            ) : (
              <span aria-current="page" className="max-w-[40ch] truncate font-medium text-texto">
                {m.etiqueta}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

interface Props {
  titulo: string;
  descripcion?: ReactNode;
  migas?: Miga[];
  acciones?: ReactNode;
}

export function Cabecera({ titulo, descripcion, migas, acciones }: Props) {
  return (
    <div className="mb-6">
      {migas && <Migas migas={migas} />}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 tabIndex={-1} className="text-2xl text-marca-oscuro outline-none md:text-3xl">{titulo}</h1>
          {descripcion && <p className="mt-1 max-w-3xl text-sm text-texto-suave">{descripcion}</p>}
        </div>
        {acciones && <div className="flex flex-wrap items-center gap-2">{acciones}</div>}
      </div>
    </div>
  );
}
