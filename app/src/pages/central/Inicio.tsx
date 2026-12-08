import { ArrowRight, BarChart3, ChevronDown, FilePlus2, Inbox, Library } from 'lucide-react';
import { Link } from 'react-router';
import { gardenPorId } from '../../data/escenario-demo';
import { MAPA_PORTAL, rutaSinConsulta } from '../../data/mapa-portal';
import { formatFecha } from '../../domain/fechas';
import { contadoresCentral, solicitudesCentral, tarifasPorRevisar } from '../../domain/selectores';
import { useDemo } from '../../store/demo';
import { useProveedores } from '../../store/hooks';
import { Cabecera } from '../../ui/Cabecera';
import { clasesBoton } from '../../ui/Boton';
import { EstadoYPorte } from '../../ui/EstadoYPorte';
import { EtiquetaLote } from '../../ui/EtiquetaLote';
import { ImporteSolicitud } from '../../ui/ImporteSolicitud';
import { useAhora } from '../../ui/useAhora';

const MAX_FILAS = 5;

/** Inicio de Central: dos listas de trabajo, las solicitudes por tramitar y las tarifas por revisar. */
export function InicioCentral() {
  const estado = useDemo((s) => s.estado);
  const proveedores = useProveedores();
  const c = contadoresCentral(estado);
  const porTramitar = solicitudesCentral(estado, { estado: 'pendientes' });
  const tarifas = tarifasPorRevisar(estado, proveedores);
  const ahora = useAhora(estado.lotes.some((l) => l.estado === 'procesando'));

  return (
    <div className="space-y-6">
      <Cabecera titulo="Inicio de Central" descripcion="Lo que espera una decisión: solicitudes de los gardens y tarifas de proveedores." />

      <section aria-label="Listas de trabajo" className="grid gap-4 lg:grid-cols-2">
        <article aria-labelledby="t-por-tramitar" className="flex flex-col rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental md:p-6">
          <div className="flex items-start gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-central-soft text-central">
              <Inbox size={22} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="t-por-tramitar" className="text-lg text-marca-oscuro">Solicitudes por tramitar</h2>
              <p className="text-sm text-texto-suave">Recibidas y en revisión.</p>
            </div>
            <Link
              to="/central/solicitudes?estado=pendientes"
              aria-label={`${c.solicitudesPendientes} ${c.solicitudesPendientes === 1 ? 'solicitud por tramitar' : 'solicitudes por tramitar'}`}
              data-testid="contador-solicitudes"
              className="cifras text-4xl font-bold leading-none text-marca-oscuro hover:underline"
            >
              {c.solicitudesPendientes}
            </Link>
          </div>
          {porTramitar.length === 0 ? (
            <p className="mt-4 rounded-xl bg-fondo px-4 py-5 text-center text-sm text-texto-suave">No hay solicitudes por tramitar.</p>
          ) : (
            <ul aria-label="Solicitudes por tramitar" className="mt-4 divide-y divide-borde">
              {porTramitar.slice(0, MAX_FILAS).map((s) => (
                <li key={s.id}>
                  <Link to={`/central/solicitudes/${s.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-fondo/70 sm:px-2">
                    <span className="cifras whitespace-nowrap font-semibold text-texto">{s.numero}</span>
                    <span className="flex min-w-0 flex-1 basis-56 items-baseline gap-1 text-sm text-texto-suave">
                      <span className="truncate">{gardenPorId(s.gardenId)?.nombre}</span>
                      <span className="cifras shrink-0 whitespace-nowrap">· {formatFecha(s.creadaEl)}</span>
                    </span>
                    <span className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1">
                      <ImporteSolicitud solicitud={s} className="text-sm font-semibold" />
                      <EstadoYPorte solicitud={s} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-auto pt-5">
            <Link to="/central/solicitudes" className={clasesBoton('primario', 'w-full')}>
              Abrir la bandeja <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </article>

        <article aria-labelledby="t-por-revisar" className="flex flex-col rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental md:p-6">
          <div className="flex items-start gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brico-soft text-brico">
              <Library size={22} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="t-por-revisar" className="text-lg text-marca-oscuro">Tarifas por revisar</h2>
              <p className="text-sm text-texto-suave">Cargas en curso, pendientes de revisar y publicar.</p>
            </div>
            <span data-testid="contador-catalogos" className="cifras text-4xl font-bold leading-none text-marca-oscuro">
              {c.lotesPorRevisar}
            </span>
          </div>
          {tarifas.length === 0 ? (
            <div className="mt-4 rounded-xl bg-fondo px-4 py-5 text-center text-sm text-texto-suave">
              <p>No hay tarifas en proceso. Sube un documento y revisa solo lo dudoso.</p>
            </div>
          ) : (
            <ul aria-label="Tarifas por revisar" className="mt-4 divide-y divide-borde">
              {tarifas.slice(0, MAX_FILAS).map(({ lote, proveedorNombre, incidenciasPendientes }) => (
                <li key={lote.id}>
                  <Link to={`/central/lotes/${encodeURIComponent(lote.id)}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-fondo/70 sm:px-2">
                    <span className="min-w-0 flex-1 basis-40 truncate text-sm font-semibold text-texto">{proveedorNombre}</span>
                    {lote.estado === 'en_revision' && (
                      <span className="cifras text-xs text-texto-suave">
                        {incidenciasPendientes === 0 ? 'Sin incidencias por decidir' : `${incidenciasPendientes} ${incidenciasPendientes === 1 ? 'incidencia' : 'incidencias'} por decidir`}
                      </span>
                    )}
                    <EtiquetaLote lote={lote} ahora={ahora} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-auto flex flex-wrap gap-2 pt-5">
            <Link to="/central/catalogos/nueva-carga" className={clasesBoton('primario', 'flex-1 bg-central-oscuro hover:bg-marca-oscuro')}>
              <FilePlus2 size={16} aria-hidden="true" /> Nueva carga
            </Link>
            <Link to="/central/catalogos" className={clasesBoton('secundario', 'flex-1')}>
              Abrir catálogos <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </article>
      </section>

      <Link
        to="/central/cuadro-mando"
        data-testid="acceso-cuadro-mando"
        className="group flex flex-wrap items-center gap-4 rounded-2xl border border-transparent bg-gradient-to-r from-marca-oscuro to-marca p-5 text-white shadow-ambiental transition hover:shadow-lg hover:shadow-marca/20"
      >
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/15 text-lima">
          <BarChart3 size={22} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1 basis-56">
          <span className="block text-lg font-semibold">Cuadro de mando</span>
          <span className="block text-sm text-white/80">Importes, socios, proveedores y campañas de un vistazo.</span>
        </span>
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-lima">
          Abrir <ArrowRight size={16} aria-hidden="true" className="transition group-hover:translate-x-1" />
        </span>
      </Link>

      {estado.modo === 'guiado' && (
        <details data-testid="mapa-portal" className="group rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-base font-semibold text-marca-oscuro [&::-webkit-details-marker]:hidden">
            Dónde está cada pantalla del portal actual
            <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-texto-suave transition-transform group-open:rotate-180" />
          </summary>
          <ul className="mt-4 grid gap-x-8 gap-y-2 text-sm md:grid-cols-2">
            {MAPA_PORTAL.map((x) => (
              <li key={x.id} data-testid="pantalla-portal" className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-texto">{x.nombre}</span>
                {x.ruta && x.perfil === 'central' ? (
                  <Link to={x.ruta} className="font-semibold text-marca hover:underline">
                    Abrir en la demo
                  </Link>
                ) : x.ruta ? (
                  <span className="cifras text-xs text-texto-suave">Perfil de socio · {rutaSinConsulta(x.ruta)}</span>
                ) : (
                  <span className="text-xs text-texto-suave">{x.fuera ? 'Fuera de esta demo' : 'Aún no está en la demo'}</span>
                )}
                {x.motivo && <span className="basis-full text-xs text-texto-suave">{x.motivo}</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
