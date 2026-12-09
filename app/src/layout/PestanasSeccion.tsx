import { NavLink, useLocation } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { contadoresCentral } from '../domain/selectores';
import { useDemo } from '../store/demo';
import { seccionConPestanas, type InsigniaMenu } from './menu-central';

/**
 * Pestañas de la sección de Central en la que estás (Pedidos, Catálogos, Administración), bajo la cabecera del
 * shell. Salen de la misma tabla que el menú; en los flujos de revisión de tarifas no se pintan.
 */
export function PestanasSeccion() {
  const { pathname } = useLocation();
  const { solicitudesPendientes, lotesPorRevisar } = useDemo(useShallow((s) => contadoresCentral(s.estado)));
  const seccion = seccionConPestanas(pathname);
  if (!seccion) return null;
  const cuentas: Record<InsigniaMenu, number> = { pendientes: solicitudesPendientes, catalogos: lotesPorRevisar };
  return (
    <div className="border-b border-borde bg-superficie">
      <nav aria-label={`Pestañas de ${seccion.etiqueta}`} className="mx-auto flex w-full max-w-[1400px] gap-1 overflow-x-auto px-4 md:px-8">
        {seccion.pestanas.map((p) => {
          const n = p.insignia ? cuentas[p.insignia] : 0;
          return (
            <NavLink
              key={p.to}
              to={p.to}
              className={({ isActive }) =>
                `relative inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 text-sm font-semibold transition-colors ${
                  isActive ? 'border-central text-marca-oscuro' : 'border-transparent text-texto-suave hover:text-marca-oscuro'
                }`
              }
            >
              {p.etiqueta}
              {p.insignia && n > 0 && (
                <span data-testid="pestana-pendientes" aria-label={`${n} pendientes`} className="cifras rounded-full bg-oro px-2 py-0.5 text-[11px] font-bold text-marca-oscuro">
                  {n}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
