import { ChevronDown, ChevronUp, Info, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useVistaPrevia } from '../store/vista-previa';
import { usuarios } from '../data/escenario-demo';
import { formatFecha } from '../domain/fechas';
import { useDemo } from '../store/demo';
import { useInterfaz } from '../store/interfaz';
import { Boton } from '../ui/Boton';
import { Modal } from '../ui/Modal';
import { useMovil } from './useMovil';

/** Etiqueta corta de cada perfil de prueba en el selector. */
const ETIQUETA_PERFIL: Record<string, string> = {
  'usr-berroa': 'Berroa Garden',
  'usr-cornella': 'Cornellà',
  'usr-central': 'Central',
};

/**
 * Franja fija de 36 px sobre todo el portal (también en `/acceso`): rótulo de origen de los datos,
 * conmutador Guiado/Libre, selector de perfil (solo en guiado) y «Reiniciar demo» con confirmación.
 */
export function BarraDemo() {
  const modo = useDemo((s) => s.estado.modo);
  const usuarioId = useDemo((s) => s.estado.sesion?.usuarioId ?? '');
  const extraidoEl = useDemo((s) => s.base?.extraidoEl ?? null);
  const setModo = useDemo((s) => s.setModo);
  const entrar = useDemo((s) => s.entrar);
  const reiniciar = useDemo((s) => s.reiniciar);
  const navigate = useNavigate();
  const [confirmando, setConfirmando] = useState(false);
  const plegada = useInterfaz((s) => s.barraPlegada);
  const setPlegada = useInterfaz((s) => s.setBarraPlegada);
  const [verOrigen, setVerOrigen] = useState(false);
  const movil = useMovil();

  useEffect(() => {
    if (!verOrigen) return;
    const alPulsar = (e: KeyboardEvent) => e.key === 'Escape' && setVerOrigen(false);
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [verOrigen]);

  // Si se mira la ficha de una publicación como socio, volver a Central devuelve a esa publicación.
  const vistaPrevia = useVistaPrevia();
  const cambiarPerfil = (id: string) => {
    entrar(id);
    const central = usuarios.find((u) => u.id === id)?.rol === 'central';
    navigate(central ? (vistaPrevia ? `/central/lotes/${encodeURIComponent(vistaPrevia.loteId)}` : '/central') : '/socio');
  };
  const confirmar = () => {
    reiniciar();
    setConfirmando(false);
    navigate('/acceso');
  };
  const origen = `Datos reales de centrojardineria.eu${extraidoEl ? ` (${formatFecha(extraidoEl)})` : ''} · stock y condiciones simulados`;

  const botonPlegar = (
    <button
      type="button"
      onClick={() => {
        setVerOrigen(false);
        setPlegada(!plegada);
      }}
      aria-expanded={!plegada}
      aria-label={plegada ? 'Desplegar la barra de demo' : 'Plegar la barra de demo'}
      title={plegada ? 'Desplegar la barra de demo' : 'Plegar la barra de demo'}
      className={`inline-flex shrink-0 items-center justify-center rounded-md text-white/85 hover:bg-white/10 hover:text-white ${plegada ? 'h-5 w-7' : 'h-6 w-6'}`}
    >
      {plegada ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronUp size={14} aria-hidden="true" />}
    </button>
  );

  if (plegada) {
    return (
      <div data-testid="barra-demo" data-modo={modo} data-plegada="true" role="region" aria-label="Barra de demo" className="sticky top-0 z-50 flex h-5 shrink-0 items-center gap-2 bg-marca-oscuro px-3 text-[11px] text-white/85 sm:px-4">
        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-lima" />
        <span className="font-semibold text-white">Demo</span>
        <span className="text-white/75">· {modo === 'guiado' ? 'Guiado' : 'Libre'}</span>
        <span className="ml-auto">{botonPlegar}</span>
      </div>
    );
  }

  return (
    <>
      <div data-testid="barra-demo" data-modo={modo} data-plegada="false" role="region" aria-label="Barra de demo" className="sticky top-0 z-50 flex h-9 shrink-0 items-center gap-1 bg-marca-oscuro px-1.5 text-[12px] text-white/85 shadow-[0_1px_0_rgba(255,255,255,0.08)] sm:gap-3 sm:px-4">
        <span className="hidden shrink-0 items-center gap-1.5 font-semibold text-white xl:inline-flex">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-lima" />
          Demo
        </span>
        <span className="hidden min-w-0 truncate text-white/70 xl:inline" data-testid="origen-datos">{origen}</span>
        {/* Por debajo de xl el rótulo largo no cabe: «Demo ⓘ» lo abre en un recuadro. */}
        <button
          type="button"
          onClick={() => setVerOrigen((v) => !v)}
          aria-expanded={verOrigen}
          aria-controls="origen-datos-detalle"
          aria-label="Origen de los datos"
          className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md px-1 font-semibold text-white hover:bg-white/10 xl:hidden"
        >
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-lima" />
          Demo
          <Info size={13} aria-hidden="true" className="text-white/80" />
        </button>
        <span className="hidden min-w-0 truncate text-white/70 sm:inline xl:hidden">Datos reales · stock y condiciones simulados</span>
        {verOrigen && (
          <div
            id="origen-datos-detalle"
            data-testid="origen-datos-detalle"
            className="absolute left-2 top-full z-50 mt-1 w-[min(22rem,calc(100vw-1rem))] rounded-xl border border-borde bg-superficie p-3 text-xs leading-relaxed text-texto shadow-lg xl:hidden"
          >
            <div className="mb-0.5 font-semibold text-marca-oscuro">Origen de los datos</div>
            {origen}
          </div>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-3">
          <div role="group" aria-label="Modo de la demo" className="inline-flex rounded-md bg-white/10 p-0.5">
            {(
              [
                ['guiado', 'Guiado'],
                ['libre', 'Libre'],
              ] as const
            ).map(([id, texto]) => (
              <button
                key={id}
                type="button"
                aria-pressed={modo === id}
                onClick={() => setModo(id)}
                className={`rounded px-1.5 py-0.5 font-semibold transition-colors sm:px-2.5 ${modo === id ? 'bg-lima text-marca-oscuro' : 'text-white/80 hover:bg-white/10'}`}
              >
                {texto}
              </button>
            ))}
          </div>

          {modo === 'guiado' && (
            <label className="inline-flex items-center gap-1.5">
              <span className="hidden text-white/60 md:inline">Perfil</span>
              <select
                aria-label="Perfil de la demo"
                value={usuarioId}
                onChange={(e) => cambiarPerfil(e.target.value)}
                className="h-6 max-w-[5.5rem] rounded-md border-0 bg-white/10 py-0 pl-1.5 pr-0.5 text-[12px] font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-lima sm:max-w-none [&>option]:bg-white [&>option]:text-texto"
              >
                {usuarioId === '' && (
                  <option value="" disabled>
                    Elegir…
                  </option>
                )}
                {usuarios.map((u) => (
                  <option key={u.id} value={u.id}>
                    {(movil ? u.etiqueta : ETIQUETA_PERFIL[u.id]) ?? u.nombre}
                  </option>
                ))}
              </select>
            </label>
          )}

          <button
            type="button"
            onClick={() => setConfirmando(true)}
            aria-label="Reiniciar demo"
            title="Reiniciar demo"
            className="inline-flex h-6 items-center gap-1 rounded-md px-1 font-semibold text-white/85 hover:bg-white/10 hover:text-white sm:gap-1.5 sm:px-2"
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span className="hidden min-[380px]:inline sm:hidden">Reiniciar</span>
            <span className="hidden sm:inline">Reiniciar demo</span>
          </button>
          {botonPlegar}
        </div>
      </div>

      {confirmando && (
        <Modal
          titulo="¿Reiniciar la demo?"
          descripcion="Vuelve al estado inicial del escenario."
          onCerrar={() => setConfirmando(false)}
          pie={
            <>
              <Boton variante="secundario" data-autofoco onClick={() => setConfirmando(false)}>
                Cancelar
              </Boton>
              <Boton onClick={confirmar}>
                Sí, reiniciar
              </Boton>
            </>
          }
        >
          <ul className="list-disc space-y-1 pl-5 text-sm text-texto">
            <li>Se restauran las solicitudes del escenario y se descartan las que hayas enviado.</li>
            <li>Se vacían los pedidos de todos los gardens.</li>
            <li>Se cierra la sesión y vuelves a la pantalla de acceso. El modo ({modo === 'guiado' ? 'guiado' : 'libre'}) se conserva.</li>
          </ul>
        </Modal>
      )}
    </>
  );
}
