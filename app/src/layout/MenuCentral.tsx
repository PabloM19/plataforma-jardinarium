import { useShallow } from 'zustand/react/shallow';
import { contadoresCentral } from '../domain/selectores';
import { useDemo } from '../store/demo';
import { GrupoMenu } from './GrupoMenu';
import { ItemMenu } from './ItemMenu';
import { GRUPOS_MENU_CENTRAL, type InsigniaMenu } from './menu-central';

const PRUEBA: Record<InsigniaMenu, string> = { pendientes: 'menu-pendientes', catalogos: 'menu-catalogos' };
const SUFIJO: Record<InsigniaMenu, string> = { pendientes: 'pendientes', catalogos: 'por revisar' };

export function MenuCentral({ plegado }: { plegado: boolean }) {
  const { solicitudesPendientes, lotesPorRevisar } = useDemo(useShallow((s) => contadoresCentral(s.estado)));
  const cuentas: Record<InsigniaMenu, number> = { pendientes: solicitudesPendientes, catalogos: lotesPorRevisar };
  return (
    <nav aria-label="Menú de Central" className="flex flex-col gap-1">
      {GRUPOS_MENU_CENTRAL.filter((g) => g.entradas.length > 0).map((g) => (
        <GrupoMenu key={g.id} titulo={g.titulo} plegado={plegado}>
          {g.entradas.map((e) => {
            const n = e.insignia ? cuentas[e.insignia] : 0;
            return (
              <ItemMenu
                key={e.to}
                to={e.to}
                end={e.end}
                icono={e.icono}
                etiqueta={e.etiqueta}
                plegado={plegado}
                acento="oro"
                compacto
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
        </GrupoMenu>
      ))}
    </nav>
  );
}
