import { useLocation } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { contadoresCentral } from '../domain/selectores';
import { useDemo } from '../store/demo';
import { ItemMenu } from './ItemMenu';
import { SECCIONES_MENU_CENTRAL, seccionDeRuta, type InsigniaMenu } from './menu-central';

const PRUEBA: Record<InsigniaMenu, string> = { pendientes: 'menu-pendientes', catalogos: 'menu-catalogos' };
const SUFIJO: Record<InsigniaMenu, string> = { pendientes: 'pendientes', catalogos: 'por revisar' };

/** Cinco entradas, sin grupos; cada una queda activa en todas las rutas de su sección. */
export function MenuCentral({ plegado }: { plegado: boolean }) {
  const { pathname } = useLocation();
  const { solicitudesPendientes, lotesPorRevisar } = useDemo(useShallow((s) => contadoresCentral(s.estado)));
  const cuentas: Record<InsigniaMenu, number> = { pendientes: solicitudesPendientes, catalogos: lotesPorRevisar };
  const actual = seccionDeRuta(pathname);
  return (
    <nav aria-label="Menú de Central" className="flex flex-col gap-1">
      {SECCIONES_MENU_CENTRAL.map((e) => {
        const n = e.insignia ? cuentas[e.insignia] : 0;
        return (
          <ItemMenu
            key={e.id}
            to={e.to}
            end={e.end}
            icono={e.icono}
            etiqueta={e.etiqueta}
            plegado={plegado}
            acento="oro"
            activo={actual?.id === e.id}
            insignia={
              e.insignia && n > 0 ? (
                <span data-testid={PRUEBA[e.insignia]} aria-label={`${n} ${SUFIJO[e.insignia]}`} className="cifras rounded-full bg-oro px-2 py-0.5 text-[11px] font-bold text-marca-oscuro">
                  {n}
                </span>
              ) : undefined
            }
          />
        );
      })}
    </nav>
  );
}
