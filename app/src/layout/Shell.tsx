import { LogOut, Menu, PanelLeft } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, matchPath, useLocation, useNavigate } from 'react-router';
import type { Rol } from '../domain/tipos';
import { useDemo } from '../store/demo';
import { organizacionDe } from '../data/escenario-demo';
import { useUsuario } from '../store/hooks';
import { Avatar } from '../ui/Avatar';
import { BuscadorCatalogo } from './BuscadorCatalogo';
import { IndicadorPedido } from './IndicadorPedido';
import { MenuCentral } from './MenuCentral';
import { MenuSocio } from './MenuSocio';
import { PanelGuion } from './PanelGuion';
import { PestanasSeccion } from './PestanasSeccion';

/**
 * Por debajo de `md` el sidebar es un cajón superpuesto (se abre con el botón de la barra superior).
 * Desde `md` es una columna fija de 260 px, plegable a 72 px. Central lleva su propio matiz dentro de la
 * marca: menú verde-grafito con acento oro (el socio, verde oscuro con acento lima).
 */
export function Shell({ rol }: { rol: Rol }) {
  const modo = useDemo((s) => s.estado.modo);
  // El inicio del socio lleva su propio buscador (con o sin barra final) y Central no tiene buscador de catálogo.
  const { pathname } = useLocation();
  const buscadorEnCabecera = rol !== 'central' && !matchPath({ path: '/socio', end: true }, pathname);
  const [plegado, setPlegado] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const central = rol === 'central';
  const subtitulo = central ? 'Central de compras' : 'Área de socios';
  // En el cajón móvil el menú siempre se ve completo.
  const plegadoEfectivo = plegado && !abierto;

  const asideRef = useRef<HTMLElement>(null);
  const botonMenuRef = useRef<HTMLButtonElement>(null);
  // Al abrir el cajón, el foco entra en él; al cerrarlo, vuelve al botón que lo abrió. El fondo queda `inert`.
  useEffect(() => {
    if (!abierto) return;
    const boton = botonMenuRef.current;
    asideRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    return () => boton?.focus();
  }, [abierto]);
  useEffect(() => {
    if (!abierto) return;
    const alPulsar = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false);
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [abierto]);

  return (
    <div className="flex min-w-0 flex-1">
      {abierto && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={() => setAbierto(false)}
          className="fixed bottom-0 left-[260px] right-0 top-(--alto-barra) z-30 bg-marca-oscuro/40 md:hidden"
        />
      )}
      <aside
        ref={asideRef}
        data-testid="sidebar"
        data-rol={rol}
        className={`fixed bottom-0 left-0 top-(--alto-barra) z-40 w-[260px] shrink-0 text-white transition-transform md:static md:z-auto md:translate-x-0 md:transition-[width] ${
          central ? 'bg-central-oscuro' : 'bg-marca-oscuro'
        } ${plegado ? 'md:w-[72px]' : ''} ${abierto ? 'translate-x-0' : '-translate-x-full max-md:invisible'}`}
      >
        <div className="flex h-full flex-col md:sticky md:top-(--alto-barra) md:h-[calc(100vh-var(--alto-barra))]">
          <div className={`flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-4 ${plegadoEfectivo ? 'justify-center' : ''}`}>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white shadow-md shadow-black/20">
              <img src="/img/marca/emblema-jardinarium.png" alt="Emblema de Jardinarium" className="h-9 w-9 rounded-full" />
            </span>
            {!plegadoEfectivo && (
              <div className="min-w-0 flex-1 leading-tight">
                <div className="font-marca text-sm font-bold tracking-[0.16em] text-white">JARDINARIUM</div>
                <div className={`text-xs font-medium ${central ? 'text-oro' : 'text-lima'}`}>{subtitulo}</div>
              </div>
            )}
          </div>
          {/* Al pulsar un enlace del menú, el cajón móvil se cierra. */}
          <div className="flex-1 overflow-y-auto p-3" onClick={() => setAbierto(false)}>
            {central ? <MenuCentral plegado={plegadoEfectivo} /> : <MenuSocio plegado={plegadoEfectivo} />}
          </div>
          <UsuarioSesion plegado={plegadoEfectivo} central={central} />
          <button
            type="button"
            onClick={() => setPlegado((p) => !p)}
            aria-label={plegado ? 'Desplegar menú lateral' : 'Plegar menú lateral'}
            className="mx-3 mb-3 hidden items-center justify-center rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white md:inline-flex"
          >
            <PanelLeft size={18} aria-hidden="true" />
          </button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col" inert={abierto}>
        <header
          className={`sticky top-(--alto-barra) z-20 flex h-16 shrink-0 items-center gap-3 border-b bg-superficie/90 px-4 backdrop-blur md:gap-4 md:px-8 ${
            central ? 'border-b-2 border-borde border-b-oro/70' : 'border-borde'
          }`}
        >
          <button
            ref={botonMenuRef}
            type="button"
            onClick={() => setAbierto(true)}
            aria-label="Abrir menú"
            aria-expanded={abierto}
            className="inline-flex shrink-0 items-center justify-center rounded-lg p-2 text-texto-suave hover:bg-fondo md:hidden"
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            {buscadorEnCabecera && <BuscadorCatalogo variante="cabecera" />}
          </div>
          {central ? (
            <span className="hidden shrink-0 items-center gap-2 rounded-full bg-central-soft px-3 py-1.5 text-xs font-semibold text-central sm:inline-flex">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-oro ring-2 ring-central/30" />
              Perfil de Central
            </span>
          ) : (
            <div className="shrink-0">
              <IndicadorPedido />
            </div>
          )}
        </header>
        {central && <PestanasSeccion />}
        {modo === 'guiado' && <PanelGuion />}
        <main className="mx-auto w-full min-w-0 max-w-[1400px] flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/** Quién ha entrado y cómo salir. «Cerrar sesión» vuelve a `/acceso`. */
function UsuarioSesion({ plegado, central }: { plegado: boolean; central: boolean }) {
  const usuario = useUsuario();
  const salir = useDemo((s) => s.salir);
  const navigate = useNavigate();
  if (!usuario) return null;
  const cerrar = () => {
    salir();
    navigate('/acceso');
  };
  return (
    <div className={`mx-3 mb-2 flex items-center gap-3 rounded-xl bg-white/6 p-2.5 ${plegado ? 'flex-col' : ''}`}>
      {(() => {
        const ficha = (
          <>
            <Avatar nombre={organizacionDe(usuario)} tono={central ? 'oro' : 'lima'} className="h-9 w-9 shrink-0 text-sm" />
            {!plegado && (
              <div data-testid="usuario-sesion" className="min-w-0 flex-1 leading-tight">
                <div className="line-clamp-2 text-[13px] font-semibold leading-snug text-white">{organizacionDe(usuario)}</div>
                <div className="mt-0.5 line-clamp-2 text-xs leading-snug text-white/70">{usuario.cargo}</div>
              </div>
            )}
          </>
        );
        // En Central el bloque del usuario abre «Mi cuenta» (no es una entrada del menú).
        return central ? (
          <NavLink
            to="/central/cuenta"
            aria-label={`Mi cuenta: ${usuario.cargo}, ${organizacionDe(usuario)}`}
            title="Mi cuenta"
            className={`flex min-w-0 flex-1 items-center gap-3 rounded-lg ${plegado ? 'flex-col' : ''} hover:bg-white/10`}
          >
            {ficha}
          </NavLink>
        ) : (
          <div className={`flex min-w-0 flex-1 items-center gap-3 ${plegado ? 'flex-col' : ''}`}>{ficha}</div>
        );
      })()}
      <button
        type="button"
        onClick={cerrar}
        aria-label="Cerrar sesión"
        title="Cerrar sesión"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
      >
        <LogOut size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
