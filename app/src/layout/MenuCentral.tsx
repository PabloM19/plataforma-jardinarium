import { Home, Inbox, Library } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { contadoresCentral } from '../domain/selectores';
import { useDemo } from '../store/demo';
import { ItemMenu } from './ItemMenu';

export function MenuCentral({ plegado }: { plegado: boolean }) {
  const { solicitudesPendientes: pendientes, lotesPorRevisar } = useDemo(useShallow((s) => contadoresCentral(s.estado)));
  return (
    <nav aria-label="Menú de Central" className="flex flex-col gap-1">
      <ItemMenu to="/central" end icono={Home} etiqueta="Inicio" plegado={plegado} acento="oro" />
      <ItemMenu
        to="/central/solicitudes"
        icono={Inbox}
        etiqueta="Solicitudes"
        plegado={plegado}
        acento="oro"
        insignia={
          pendientes > 0 ? (
            <span data-testid="menu-pendientes" aria-label={`${pendientes} pendientes`} className="cifras rounded-full bg-oro px-2 py-0.5 text-[11px] font-bold text-marca-oscuro">
              {pendientes}
            </span>
          ) : undefined
        }
      />
      <ItemMenu
        to="/central/catalogos"
        icono={Library}
        etiqueta="Catálogos"
        plegado={plegado}
        acento="oro"
        insignia={
          lotesPorRevisar > 0 ? (
            <span data-testid="menu-catalogos" aria-label={`${lotesPorRevisar} por revisar`} className="cifras rounded-full bg-oro px-2 py-0.5 text-[11px] font-bold text-marca-oscuro">
              {lotesPorRevisar}
            </span>
          ) : undefined
        }
      />
    </nav>
  );
}
