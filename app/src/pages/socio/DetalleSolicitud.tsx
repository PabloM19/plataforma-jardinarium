import { ArrowLeft, CheckCircle2, ChevronDown, MessageSquare, Repeat } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { formatEuros } from '../../domain/dinero';
import { formatFecha, formatFechaHora } from '../../domain/fechas';
import { solicitudDeGarden, ultimaNota } from '../../domain/selectores';
import {
  estadoPorte,
  faltaParaMinimoBloque,
  lineaAjustada,
  lineaNoServida,
  pedidoMinimoAplicable,
  lineasAjustadas,
  porteBloque,
  resumenSolicitud,
  subtotalBloque,
  totalLineaSolicitud,
} from '../../domain/solicitudes';
import { useDemo } from '../../store/demo';
import { useGarden, useProveedores } from '../../store/hooks';
import { etiquetaEstadoPedido, pedidosDeSolicitud } from '../../domain/pedidos-proveedor';
import { etiquetaTotal, frasesPortePendiente, textoPortesPendientes } from '../../domain/carrito';
import { EstadoYPorte } from '../../ui/EstadoYPorte';
import { BloqueProveedor } from '../../ui/BloqueProveedor';
import { Boton, clasesBoton } from '../../ui/Boton';
import { Badge } from '../../ui/Badge';
import { Cabecera, Migas } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { FilaLinea } from '../../ui/FilaLinea';
import { LineaTiempo } from '../../ui/LineaTiempo';
import { ResumenImportes } from '../../ui/ResumenImportes';

export function DetalleSolicitud() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const garden = useGarden();
  const solicitudes = useDemo((s) => s.estado.solicitudes);
  const repetir = useDemo((s) => s.repetirPedido);
  const seguimientoPedidos = useDemo((s) => s.estado.seguimientoPedidos);
  const proveedores = useProveedores();
  const navigate = useNavigate();
  const tituloAcuse = useRef<HTMLHeadingElement>(null);
  const hayAcuse = params.get('acuse') === '1';
  useEffect(() => {
    if (hayAcuse) tituloAcuse.current?.focus({ preventScroll: true });
  }, [hayAcuse]);
  // El aislamiento lo da el selector: una solicitud de otro garden responde igual que una inexistente.
  const s = useMemo(() => (garden ? solicitudDeGarden({ solicitudes }, garden.id, id) : null), [solicitudes, garden, id]);

  if (!s) {
    // Una sola vez «Solicitud no encontrada»: el título lo da el estado vacío; arriba solo van las migas.
    return (
      <div>
        <Migas migas={[{ etiqueta: 'Inicio', to: '/socio' }, { etiqueta: 'Mis solicitudes', to: '/socio/solicitudes' }, { etiqueta: 'Detalle' }]} />
        <EstadoVacio
          titulo="Solicitud no encontrada"
          descripcion="No existe ninguna solicitud con ese enlace en tu cuenta."
          accion={<Link to="/socio/solicitudes" className={clasesBoton('secundario')}>Ir a mis solicitudes</Link>}
        />
      </div>
    );
  }

  const acuse = hayAcuse;
  const resumen = resumenSolicitud(s);
  const lineas = s.bloques.reduce((a, b) => a + b.lineas.length, 0);
  const ajustes = lineasAjustadas(s);
  const notaCentral = ultimaNota(s);
  // Solo los pedidos de esta solicitud, que ya es del garden (el selector de arriba filtra por garden).
  const pedidos = pedidosDeSolicitud(s, seguimientoPedidos, proveedores);
  const repetirPedido = () => {
    const r = repetir(s.id);
    navigate('/socio/pedido', { state: { repetido: { numero: s.numero, avisos: r.avisos } } });
  };

  const seguimiento = (
    <section aria-label="Seguimiento" className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
      <h2 className="mb-4 text-base text-marca-oscuro">Seguimiento</h2>
      <LineaTiempo eventos={s.eventos} />
    </section>
  );

  const detalle = (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          {s.notaSocio && (
            <section className="flex items-start gap-3 rounded-2xl border border-borde bg-superficie p-4 shadow-ambiental">
              <MessageSquare size={18} className="mt-0.5 shrink-0 text-marca" aria-hidden="true" />
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-texto-suave">Tu nota para Central</div>
                <p className="mt-0.5 text-sm text-texto">{s.notaSocio}</p>
              </div>
            </section>
          )}
          {notaCentral && (
            <section aria-label="Mensaje de Central" data-testid="nota-central" className="flex items-start gap-3 rounded-2xl border border-central/25 bg-central-soft p-4 shadow-ambiental">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-central text-white">
                <MessageSquare size={17} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold uppercase tracking-wide text-central">Mensaje de Central</div>
                <p className="mt-0.5 break-words text-sm text-texto">{notaCentral.texto}</p>
                <div className="cifras mt-1 text-xs text-texto-suave">{notaCentral.por} · {formatFechaHora(notaCentral.el)}</div>
              </div>
            </section>
          )}
          {s.bloques.map((b) => {
            const pedido = pedidos.find((x) => x.proveedorId === b.proveedorId);
            return (
            <BloqueProveedor
              key={b.proveedorId}
              proveedorId={b.proveedorId}
              proveedorNombre={b.proveedorNombre}
              detalle={
                <>
                  {b.lineas.length} {b.lineas.length === 1 ? 'línea' : 'líneas'} · tarifa v{b.lineas[0]?.versionTarifa ?? 1} · precios congelados
                  {pedido && <span data-testid="pedido-proveedor-bloque"> · Pedido {pedido.numero} · {etiquetaEstadoPedido(pedido.estado)}</span>}
                </>
              }
              subtotal={subtotalBloque(b)}
              pedidoMinimo={pedidoMinimoAplicable(s, b)}
              faltaParaMinimo={faltaParaMinimoBloque(b)}
              porte={b.porte}
              porteAplicado={porteBloque(b)}
              estadoPorte={estadoPorte(b)}
              porteConfirmado={b.porteConfirmado}
              enviada
            >
              <ul className="divide-y divide-borde">
                {b.lineas.map((l) => (
                  <FilaLinea
                    key={l.productoId}
                    productoId={l.productoId}
                    nombre={l.nombre}
                    referencia={l.referencia}
                    imagen={l.imagen}
                    formatoEtiqueta={l.formatoEtiqueta}
                    unidadesPorFormato={l.unidadesPorFormato}
                    formatoTipo={l.formatoTipo}
                    precioNetoUnidad={l.precioNetoUnidad}
                    formatos={l.formatosActuales}
                    formatosSolicitados={l.formatosSolicitados}
                    motivoAjuste={l.ajuste?.motivo}
                    noServida={lineaNoServida(l)}
                    total={totalLineaSolicitud(l)}
                    extra={lineaAjustada(l) ? <Badge tono="aviso">{lineaNoServida(l) ? 'No servida' : 'Ajustada'}</Badge> : undefined}
                  />
                ))}
              </ul>
            </BloqueProveedor>
            );
          })}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-[calc(var(--alto-barra)+4.75rem)]">
          <ResumenImportes
            resumen={resumen}
            titulo="Importes de la solicitud"
            detalle={ajustes > 0 ? `Con ${ajustes === 1 ? '1 ajuste' : `${ajustes} ajustes`} de Central` : `${lineas} ${lineas === 1 ? 'línea' : 'líneas'}`}
          />
          {!acuse && seguimiento}
        </aside>
    </div>
  );

  if (acuse) {
    return (
      <div>
        <section aria-label="Acuse de recibo" className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-marca-oscuro to-marca p-6 text-white shadow-lg shadow-marca/20 md:p-8">
          <div className="flex flex-wrap items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-lima text-marca-oscuro">
              <CheckCircle2 size={30} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h1 ref={tituloAcuse} tabIndex={-1} className="text-2xl text-white outline-none md:text-3xl">Solicitud recibida</h1>
              <p className="mt-1 text-sm text-white/80">Central de compras ha recibido tu solicitud. Te avisaremos aquí de cada cambio de estado.</p>
              <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-white/80">Número de solicitud</div>
                  <div data-testid="numero-solicitud" className="cifras text-2xl font-bold tracking-wide text-lima">{s.numero}</div>
                  <div className="cifras text-[11px] text-white/80">Enviada el {formatFechaHora(s.creadaEl)}</div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-white/80">Resumen</div>
                  <div className="cifras text-sm">
                    {lineas} {lineas === 1 ? 'línea' : 'líneas'} · {s.bloques.length} {s.bloques.length === 1 ? 'proveedor' : 'proveedores'} ·{' '}
                    <span className="whitespace-nowrap">{etiquetaTotal(resumen)}: <strong className="text-base">{formatEuros(resumen.total)}</strong></span>
                  </div>
                  {resumen.portesPendientes > 0 && <div className="text-[11px] text-white/80">{textoPortesPendientes(resumen.proveedoresPortePendiente)}: {frasesPortePendiente(resumen.portesPendientes).confirma}</div>}
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link to={`/socio/solicitudes/${encodeURIComponent(s.id)}`} replace className="inline-flex items-center rounded-md bg-white px-4 py-2 text-sm font-semibold text-marca-oscuro hover:bg-planta-soft">
                  Ver seguimiento
                </Link>
                <Link to="/socio" className="inline-flex items-center rounded-md border border-white/40 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">
                  Seguir comprando
                </Link>
              </div>
            </div>
          </div>
        </section>
        <div className="space-y-5">
          {seguimiento}
          <details className="group rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-base font-semibold text-marca-oscuro [&::-webkit-details-marker]:hidden">
              Detalle de la solicitud
              <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-texto-suave transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-4">{detalle}</div>
          </details>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Cabecera
        titulo={s.numero}
        migas={[{ etiqueta: 'Inicio', to: '/socio' }, { etiqueta: 'Mis solicitudes', to: '/socio/solicitudes' }, { etiqueta: s.numero }]}
        descripcion={
          <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
            <EstadoYPorte solicitud={s} />
            <span className="cifras">Enviada el {formatFecha(s.creadaEl)}</span>
            <span>{garden?.nombre}</span>
          </span>
        }
        acciones={
          <>
            <Link to={`/socio/solicitudes${s.estado === 'tramitada' ? '?pestana=historico' : ''}`} className={clasesBoton('fantasma')}>
              <ArrowLeft size={15} aria-hidden="true" /> Mis solicitudes
            </Link>
            <Boton variante="secundario" onClick={repetirPedido}>
              <Repeat size={15} aria-hidden="true" /> Repetir pedido
            </Boton>
          </>
        }
      />

      {detalle}
    </div>
  );
}
