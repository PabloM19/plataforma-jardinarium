import type { LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router';

interface Props {
  to: string;
  icono: LucideIcon;
  etiqueta: string;
  end?: boolean;
  plegado: boolean;
}

export function ItemMenu({ to, icono: Icono, etiqueta, end, plegado }: Props) {
  return (
    <NavLink
      to={to}
      end={end}
      title={plegado ? etiqueta : undefined}
      aria-label={plegado ? etiqueta : undefined}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
          isActive ? 'bg-planta-soft text-marca-oscuro' : 'text-texto-suave hover:bg-fondo'
        } ${plegado ? 'justify-center' : ''}`
      }
    >
      <Icono size={18} aria-hidden="true" />
      {!plegado && <span>{etiqueta}</span>}
    </NavLink>
  );
}
