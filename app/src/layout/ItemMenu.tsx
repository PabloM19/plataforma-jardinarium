import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';

interface Props {
  to: string;
  icono: LucideIcon;
  etiqueta: string;
  end?: boolean;
  plegado: boolean;
  /** Color del indicador del elemento activo: lima (socio) u oro (Central). */
  acento?: 'lima' | 'oro';
  /** Contador o etiqueta a la derecha (se oculta con el menú plegado). */
  insignia?: ReactNode;
  /** Menos alto, para los menús con muchas entradas. */
  compacto?: boolean;
  /** Fuerza el estado activo (una sección activa en todas sus rutas); si falta, manda la ruta del enlace. */
  activo?: boolean;
}

export function ItemMenu({ to, icono: Icono, etiqueta, end, plegado, acento = 'lima', insignia, compacto = false, activo }: Props) {
  const clases = (isActive: boolean) =>
    `relative flex items-center gap-3 rounded-lg px-3 ${compacto ? 'py-2' : 'py-2.5'} text-sm font-medium transition-colors ${
      isActive ? 'bg-white/12 text-white' : 'text-white/70 hover:bg-white/8 hover:text-white'
    } ${plegado ? 'justify-center' : ''}`;
  const contenido = (isActive: boolean) => (
    <>
      {isActive && <span aria-hidden="true" className={`absolute inset-y-2 left-0 w-1 rounded-r-full ${acento === 'oro' ? 'bg-oro' : 'bg-lima'}`} />}
      <Icono size={18} aria-hidden="true" />
      {!plegado && <span className="min-w-0 flex-1">{etiqueta}</span>}
      {!plegado && insignia}
    </>
  );
  const comunes = { to, title: plegado ? etiqueta : undefined, 'aria-label': plegado ? etiqueta : undefined };
  // Con `activo` la sección manda (vale para todas sus rutas); sin él, la ruta del propio enlace.
  if (activo !== undefined) {
    return (
      <Link {...comunes} aria-current={activo ? 'page' : undefined} className={clases(activo)}>
        {contenido(activo)}
      </Link>
    );
  }
  return (
    <NavLink {...comunes} end={end} className={({ isActive }) => clases(isActive)}>
      {({ isActive }) => contenido(isActive)}
    </NavLink>
  );
}
