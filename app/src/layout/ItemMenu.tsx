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
        `relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
          isActive ? 'bg-white/12 text-white' : 'text-white/70 hover:bg-white/8 hover:text-white'
        } ${plegado ? 'justify-center' : ''}`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-lima" />}
          <Icono size={18} aria-hidden="true" />
          {!plegado && <span>{etiqueta}</span>}
        </>
      )}
    </NavLink>
  );
}
