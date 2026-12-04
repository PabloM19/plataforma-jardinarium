import { ArrowRight, FilePlus2, Inbox, Library } from 'lucide-react';
import { Link } from 'react-router';
import { gardenPorId } from '../../data/escenario-demo';
import { formatFecha } from '../../domain/fechas';
import { contadoresCentral, recuentoPorEstado, solicitudesCentral } from '../../domain/selectores';
import { totalSolicitud } from '../../domain/solicitudes';
import { useDemo } from '../../store/demo';
import { useUsuario } from '../../store/hooks';
import { BadgeEstado } from '../../ui/BadgeEstado';
import { Importe } from '../../ui/Importe';

export function InicioCentral() {
  const usuario = useUsuario();
  const estado = useDemo((s) => s.estado);
  const c = contadoresCentral(estado);
  const porEstado = recuentoPorEstado(estado);
  const recientes = solicitudesCentral(estado).slice(0, 5);
  const nombre = usuario?.nombre.split(' ')[0] ?? '';

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-central-oscuro via-central-oscuro to-marca-oscuro p-6 text-white shadow-ambiental md:p-10">
        <div aria-hidden="true" className="absolute -right-16 -top-24 h-80 w-80 rounded-full bg-oro/20 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-28 right-20 h-64 w-64 rounded-full border-[28px] border-white/5" />
        <div className="relative max-w-2xl">
          <p className="text-sm font-medium text-oro">Central de compras</p>
          <h1 className="mt-1 text-3xl text-white md:text-4xl">Hola, {nombre}. Esto es lo que espera en Central.</h1>
          <p className="mt-2 text-sm text-white/75">
            {c.solicitudesPendientes === 0
              ? 'No hay solicitudes pendientes de tramitar.'
              : `${c.solicitudesPendientes} ${c.solicitudesPendientes === 1 ? 'solicitud pendiente' : 'solicitudes pendientes'} de tramitar, ${c.recibidas} ${c.recibidas === 1 ? 'recibida sin abrir' : 'recibidas sin abrir'}.`}
          </p>
        </div>
      </section>

      <section aria-label="Bandejas de Central" className="grid gap-4 lg:grid-cols-2">
        <article aria-labelledby="t-bandeja-solicitudes" className="flex flex-col rounded-2xl border border-borde bg-superficie p-6 shadow-ambiental">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-central-soft text-central">
              <Inbox size={24} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="t-bandeja-solicitudes" className="text-lg text-marca-oscuro">Solicitudes de compra</h2>
              <p className="text-sm text-texto-suave">Lo que envían los gardens, pendiente de tramitar.</p>
            </div>
          </div>
          <div className="mt-5 flex items-end gap-3">
            <span data-testid="contador-solicitudes" className="cifras text-5xl font-bold leading-none text-marca-oscuro">
              {c.solicitudesPendientes}
            </span>
            <span className="pb-1 text-sm text-texto-suave">pendientes de tramitar</span>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
            {(
              [
                ['Recibidas', porEstado.recibida, 'contador-recibidas', 'bg-info-soft text-info-texto'],
                ['En revisión', porEstado.en_revision, 'contador-revision', 'bg-aviso-soft text-aviso-texto'],
                ['Tramitadas', porEstado.tramitada, 'contador-tramitadas', 'bg-exito-soft text-exito-texto'],
              ] as const
            ).map(([etiqueta, n, id, tono]) => (
              <div key={etiqueta} className={`rounded-xl px-3 py-2.5 ${tono}`}>
                <dt className="text-xs font-semibold">{etiqueta}</dt>
                <dd data-testid={id} className="cifras text-2xl font-bold">{n}</dd>
              </div>
            ))}
          </dl>
          <Link to="/central/solicitudes" className="mt-5 inline-flex items-center justify-center gap-2 rounded-md bg-marca px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-marca-oscuro">
            Abrir la bandeja <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </article>

        <article aria-labelledby="t-bandeja-catalogos" className="flex flex-col rounded-2xl border border-borde bg-superficie p-6 shadow-ambiental">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brico-soft text-brico">
              <Library size={24} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="t-bandeja-catalogos" className="text-lg text-marca-oscuro">Catálogos por revisar</h2>
              <p className="text-sm text-texto-suave">Tarifas cargadas pendientes de revisar y publicar.</p>
            </div>
          </div>
          <div className="mt-5 flex items-end gap-3">
            <span data-testid="contador-catalogos" className="cifras text-5xl font-bold leading-none text-marca-oscuro">
              {c.lotesPorRevisar}
            </span>
            <span className="pb-1 text-sm text-texto-suave">{c.lotesPorRevisar === 1 ? 'carga en curso' : 'cargas en curso'}</span>
          </div>
          <p className="mt-4 rounded-xl bg-fondo px-4 py-3 text-sm text-texto-suave">
            {c.lotesPorRevisar === 0 ? 'No hay tarifas en proceso. Sube un documento y revisa solo lo dudoso.' : 'Hay tarifas en proceso o pendientes de revisar y publicar.'}
          </p>
          <div className="mt-auto flex flex-wrap gap-2 pt-5">
            <Link to="/central/catalogos/nueva-carga" className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-central-oscuro px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-marca-oscuro">
              <FilePlus2 size={16} aria-hidden="true" /> Nueva carga
            </Link>
            <Link to="/central/catalogos" className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-borde-fuerte bg-superficie px-4 py-2.5 text-sm font-semibold text-texto transition-colors hover:bg-fondo">
              Abrir catálogos <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </article>
      </section>

      <section aria-labelledby="t-recientes" className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="t-recientes" className="text-lg text-marca-oscuro">Últimas solicitudes</h2>
          <Link to="/central/solicitudes" className="text-sm font-semibold text-marca hover:underline">
            Ver todas
          </Link>
        </div>
        {recientes.length === 0 ? (
          <p className="rounded-xl bg-fondo px-4 py-6 text-center text-sm text-texto-suave">Todavía no ha llegado ninguna solicitud.</p>
        ) : (
          <ul className="divide-y divide-borde">
            {recientes.map((s) => (
              <li key={s.id}>
                <Link to={`/central/solicitudes/${s.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-fondo/70 sm:px-2">
                  <span className="cifras w-36 whitespace-nowrap font-semibold text-texto">{s.numero}</span>
                  <span className="min-w-0 flex-1 basis-40 truncate text-sm text-texto-suave">{gardenPorId(s.gardenId)?.nombre}</span>
                  <span className="cifras text-sm text-texto-suave">{formatFecha(s.creadaEl)}</span>
                  <span className="ml-auto flex items-center gap-3">
                    <Importe cent={totalSolicitud(s)} className="text-sm font-semibold" />
                    <BadgeEstado estado={s.estado} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
