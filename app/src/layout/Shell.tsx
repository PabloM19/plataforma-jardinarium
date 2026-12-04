import { useEffect, useState } from 'react';
import { Menu, PanelLeft } from 'lucide-react';
import { Outlet } from 'react-router';
import { BuscadorGlobal } from './BuscadorGlobal';
import { IndicadorPedido } from './IndicadorPedido';
import { MenuCentral } from './MenuCentral';
import { MenuSocio } from './MenuSocio';
import type { Rol } from './sesion-temporal';

/**
 * Por debajo de `md` el sidebar es un cajón superpuesto (se abre con el botón de la barra superior).
 * Desde `md` es una columna fija de 260 px, plegable a 72 px.
 */
export function Shell({ rol }: { rol: Rol }) {
  const [plegado, setPlegado] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const subtitulo = rol === 'socio' ? 'Área de Socios' : 'Central de Compras';
  // En el cajón móvil el menú siempre se ve completo.
  const plegadoEfectivo = plegado && !abierto;

  useEffect(() => {
    if (!abierto) return;
    const alPulsar = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false);
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [abierto]);

  return (
    <div className="flex h-full min-h-screen">
      {abierto && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={() => setAbierto(false)}
          className="fixed inset-0 z-30 bg-marca-oscuro/40 md:hidden"
        />
      )}
      <aside
        data-testid="sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] shrink-0 flex-col bg-marca-oscuro text-white transition-transform md:static md:z-auto md:translate-x-0 md:transition-[width] ${
          plegado ? 'md:w-[72px]' : ''
        } ${abierto ? 'translate-x-0' : '-translate-x-full max-md:invisible'}`}
      >
        <div className={`flex h-16 items-center gap-3 border-b border-white/10 px-4 ${plegadoEfectivo ? 'justify-center' : ''}`}>
          <img src="/img/marca/emblema-jardinarium.png" alt="Emblema de Jardinarium" className="h-9 w-9 rounded-full ring-2 ring-white/20" />
          {!plegadoEfectivo && (
            <div className="min-w-0 flex-1 leading-tight">
              <div className="font-marca text-sm font-bold tracking-[0.16em] text-white">JARDINARIUM</div>
              <div className="text-xs font-medium text-lima">{subtitulo}</div>
            </div>
          )}
        </div>
        {/* Al pulsar un enlace del menú, el cajón móvil se cierra. */}
        <div className="flex-1 p-3" onClick={() => setAbierto(false)}>
          {rol === 'socio' ? <MenuSocio plegado={plegadoEfectivo} /> : <MenuCentral plegado={plegadoEfectivo} />}
        </div>
        <button
          type="button"
          onClick={() => setPlegado((p) => !p)}
          aria-label={plegado ? 'Desplegar menú lateral' : 'Plegar menú lateral'}
          className="m-3 hidden items-center justify-center rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white md:inline-flex"
        >
          <PanelLeft size={18} aria-hidden="true" />
        </button>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-borde bg-superficie/90 px-4 backdrop-blur md:gap-4 md:px-8">
          <button
            type="button"
            onClick={() => setAbierto(true)}
            aria-label="Abrir menú"
            aria-expanded={abierto}
            className="inline-flex shrink-0 items-center justify-center rounded-lg p-2 text-texto-suave hover:bg-fondo md:hidden"
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <BuscadorGlobal rol={rol} />
          </div>
          {rol === 'socio' && (
            <div className="shrink-0">
              <IndicadorPedido />
            </div>
          )}
        </header>
        <main className="mx-auto w-full min-w-0 max-w-[1400px] flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
