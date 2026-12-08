import { ArrowRight, CalendarDays, CheckCircle2, Megaphone, Store } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { CAMPANAS } from '../../data/campanas';
import { resumenCampana } from '../../domain/campanas';
import { formatFecha } from '../../domain/fechas';
import { campanaPorId, pedidosCampanaDeGarden, propuestasDelPedido } from '../../domain/pedidos-campana';
import { useDemo } from '../../store/demo';
import { useGarden } from '../../store/hooks';
import { Aviso } from '../../ui/Aviso';
import { ROTULO_DATO_PORTAL } from '../../data/disponibles-vivero';
import { Cabecera } from '../../ui/Cabecera';
import { NotaDemo } from '../../ui/NotaDemo';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { ImporteLineasCampana, LineasPedidoCampana } from '../../ui/PedidoCampana';

/** Campañas de la Central: las dos campañas del portal y los pedidos de campaña que ha enviado este garden. */
export function Campanas() {
  const garden = useGarden();
  const pedidosCampana = useDemo((s) => s.estado.pedidosCampana);
  const [params] = useSearchParams();
  const pedidos = useMemo(() => (garden ? pedidosCampanaDeGarden({ pedidosCampana }, garden.id) : []), [pedidosCampana, garden]);
  const enviado = pedidos.find((p) => p.numero === params.get('enviado'));

  return (
    <div className="space-y-8">
      <Cabecera titulo="Campañas de la Central" descripcion="Propuestas de la Central para la próxima temporada: elige el formato, prepara tu pedido y envíalo." />
      <NotaDemo className="mb-5">Campañas, proveedores y entregas: {ROTULO_DATO_PORTAL}.</NotaDemo>

      {enviado && (
        <Aviso tono="exito">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={18} aria-hidden="true" className="shrink-0" />
            <span>
              Pedido <strong data-testid="numero-pedido-campana" className="cifras">{enviado.numero}</strong> enviado a la Central. Lo verás aquí abajo.
            </span>
          </span>
        </Aviso>
      )}

      <section aria-label="Campañas abiertas" className="grid gap-5 lg:grid-cols-2">
        {CAMPANAS.map((c, i) => {
          const r = resumenCampana(c);
          return (
            <Link
              key={c.id}
              to={`/socio/campanas/${c.id}`}
              data-testid="tarjeta-campana"
              className={`group relative flex flex-col overflow-hidden rounded-3xl p-6 shadow-ambiental transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-marca/20 md:p-7 ${
                i % 2 === 0 ? 'bg-marca-oscuro text-white' : 'bg-marca text-white'
              }`}
            >
              <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-lima/20" />
              <span aria-hidden="true" className="pointer-events-none absolute -bottom-14 right-10 h-32 w-32 rounded-full bg-white/10" />
              <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-lima text-marca-oscuro">
                <Megaphone size={24} aria-hidden="true" />
              </span>
              <h2 className="relative mt-4 text-2xl text-white">{c.nombre}</h2>
              <p className="relative mt-1 max-w-md text-sm text-white/80">{c.descripcion}</p>
              <ul className="relative mt-5 space-y-1.5 text-sm text-white/90">
                <li className="flex items-center gap-2">
                  <Megaphone size={15} aria-hidden="true" className="shrink-0 text-lima" />
                  <span className="cifras">{r.propuestas} {r.propuestas === 1 ? 'propuesta' : 'propuestas'}</span> en la demo
                </li>
                <li className="flex items-start gap-2">
                  <Store size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-lima" />
                  <span>{r.proveedores.length} proveedores: {r.proveedores.join(', ')}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CalendarDays size={15} aria-hidden="true" className="shrink-0 text-lima" />
                  <span>Entregas: {c.entregas.toLowerCase()}</span>
                </li>
              </ul>
              <span className="relative mt-6 inline-flex items-center gap-2 self-start rounded-xl bg-lima px-4 py-2 text-sm font-semibold text-marca-oscuro">
                Ver propuestas <ArrowRight size={16} aria-hidden="true" className="transition group-hover:translate-x-1" />
              </span>
            </Link>
          );
        })}
      </section>

      <section aria-labelledby="t-pedidos-campana" className="space-y-3">
        <h2 id="t-pedidos-campana" className="text-lg text-marca-oscuro">Tus pedidos de campaña</h2>
        {pedidos.length === 0 ? (
          <EstadoVacio titulo="Aún no has enviado ningún pedido de campaña" descripcion="Abre una campaña, elige formato y cantidad y envía tu pedido a la Central." />
        ) : (
          <ul className="space-y-3">
            {pedidos.map((p) => (
              <li
                key={p.id}
                data-testid="pedido-campana"
                className={`rounded-2xl border bg-superficie p-4 shadow-ambiental md:p-5 ${p.numero === enviado?.numero ? 'border-lima ring-4 ring-lima/30' : 'border-borde'}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
                  <div className="min-w-0">
                    <div className="cifras font-bold text-marca-oscuro">{p.numero}</div>
                    <div className="text-sm text-texto-suave">
                      {campanaPorId(p.campanaId)?.nombre} · <span className="cifras">{formatFecha(p.creadoEl)}</span> · {propuestasDelPedido(p)}{' '}
                      {propuestasDelPedido(p) === 1 ? 'propuesta' : 'propuestas'}
                    </div>
                  </div>
                  <ImporteLineasCampana lineas={p.lineas} />
                </div>
                <details className="mt-3">
                  <summary className="min-h-9 cursor-pointer text-sm font-semibold text-marca hover:underline">Ver líneas</summary>
                  <div className="mt-2">
                    <LineasPedidoCampana pedido={p} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
