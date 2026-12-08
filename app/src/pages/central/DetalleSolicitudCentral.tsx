import { ArrowLeft, Check, ClipboardCheck, PackageCheck, Pencil, Send, Truck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { gardenPorId } from '../../data/escenario-demo';
import { textoDisponible } from '../../domain/cantidades';
import { formatFecha, formatFechaHora } from '../../domain/fechas';
import {
  estadoPorte,
  faltaParaMinimoBloque,
  chapaCierreSolicitud,
  lineaAjustada,
  lineaNoServida,
  mostrarAvisoDisponible,
  pedidoMinimoAplicable,
  puedeConfirmarPorte,
  lineasAjustadas,
  porteBloque,
  resumenSolicitud,
  subtotalBloque,
  totalLineaSolicitud,
  transicionesPosibles,
} from '../../domain/solicitudes';
import type { EstadoSolicitud as Estado, LineaSolicitud } from '../../domain/tipos';
import { useDemo } from '../../store/demo';
import { useProductos, useProveedores } from '../../store/hooks';
import { pedidosDeSolicitud } from '../../domain/pedidos-proveedor';
import { BadgeEstadoPedido } from '../../ui/BadgeEstadoPedido';
import { AjusteLineaModal } from '../../ui/AjusteLineaModal';
import { Aviso } from '../../ui/Aviso';
import { Badge } from '../../ui/Badge';
import { BloqueProveedor } from '../../ui/BloqueProveedor';
import { Boton, clasesBoton } from '../../ui/Boton';
import { Cabecera, Migas } from '../../ui/Cabecera';
import { ConfirmarPorteModal } from '../../ui/ConfirmarPorteModal';
import { ConfirmarTramitacionModal } from '../../ui/ConfirmarTramitacionModal';
import { EstadoYPorte } from '../../ui/EstadoYPorte';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { FilaLinea } from '../../ui/FilaLinea';
import { LineaTiempo } from '../../ui/LineaTiempo';
import { NotaSocio } from '../../ui/NotaSocio';
import { ResumenImportes } from '../../ui/ResumenImportes';

const PASOS: { estado: Estado; etiqueta: string }[] = [
  { estado: 'recibida', etiqueta: 'Recibida' },
  { estado: 'en_revision', etiqueta: 'En revisión' },
  { estado: 'tramitada', etiqueta: 'Tramitada' },
];
const TEXTO_ACCION: Record<Estado, string> = {
  recibida: '',
  en_revision: 'Pasar a En revisión',
  tramitada: 'Marcar como Tramitada',
};

/** Filtros de la bandeja con los que se llegó (en `location.state`, que el navegador conserva al recargar). */
function rutaBandeja(state: unknown): string {
  const desde = typeof state === 'object' && state !== null && 'desde' in state && typeof state.desde === 'string' ? state.desde : '';
  const origen = new URLSearchParams(desde.slice(0, 300));
  const p = new URLSearchParams();
  for (const clave of ['estado', 'garden', 'q']) {
    const v = origen.get(clave);
    if (v) p.set(clave, v);
  }
  const consulta = p.toString();
  return consulta ? `/central/solicitudes?${consulta}` : '/central/solicitudes';
}

/** Tramitación de una solicitud: estado, ajuste de líneas con motivo, nota al socio y seguimiento. */
export function DetalleSolicitudCentral() {
  const { id = '' } = useParams();
  const bandeja = rutaBandeja(useLocation().state);
  const solicitudes = useDemo((s) => s.estado.solicitudes);
  const cambiarEstado = useDemo((s) => s.cambiarEstadoSolicitud);
  const ajustar = useDemo((s) => s.ajustarLineaSolicitud);
  const anadirNota = useDemo((s) => s.anadirNotaSolicitud);
  const confirmarPorte = useDemo((s) => s.confirmarPorteSolicitud);
  const productos = useProductos();
  const proveedores = useProveedores();
  const seguimientoPedidos = useDemo((x) => x.estado.seguimientoPedidos);
  const [ajustando, setAjustando] = useState<LineaSolicitud | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tramitando, setTramitando] = useState(false);
  const [confirmandoPorte, setConfirmandoPorte] = useState<{ proveedorId: string; proveedorNombre: string } | null>(null);
  const s = useMemo(() => solicitudes.find((x) => x.id === id) ?? null, [solicitudes, id]);

  if (!s) {
    return (
      <div>
        <Migas migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Solicitudes de compra', to: bandeja }, { etiqueta: 'Detalle' }]} />
        <EstadoVacio
          titulo="Solicitud no encontrada"
          descripcion="No existe ninguna solicitud con ese enlace."
          accion={<Link to={bandeja} className={clasesBoton('secundario')}>Ir a las solicitudes</Link>}
        />
      </div>
    );
  }

  const garden = gardenPorId(s.gardenId);
  const creada = s.eventos.find((e) => e.tipo === 'creada');
  const resumen = resumenSolicitud(s);
  const lineas = s.bloques.reduce((a, b) => a + b.lineas.length, 0);
  const ajustes = lineasAjustadas(s);
  const siguiente = transicionesPosibles(s)[0] ?? null;
  const editable = s.estado === 'en_revision';
  const cierre = chapaCierreSolicitud(s);
  const indicePaso = PASOS.findIndex((p) => p.estado === s.estado);
  const pedidos = pedidosDeSolicitud(s, seguimientoPedidos, proveedores);

  const avanzar = () => {
    if (!siguiente) return;
    // Tramitar pide confirmación con un resumen; pasar a revisión no.
    if (siguiente === 'tramitada') return setTramitando(true);
    cambiar(siguiente);
  };
  const cambiar = (nuevo: Estado) => {
    try {
      cambiarEstado(s.id, nuevo);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se ha podido cambiar el estado.');
    }
  };

  return (
    <div>
      <Cabecera
        titulo={s.numero}
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Solicitudes de compra', to: bandeja }, { etiqueta: s.numero }]}
        descripcion={
          <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
            <EstadoYPorte solicitud={s} />
            <span className="font-medium text-texto">{garden?.nombre}</span>
            <span className="cifras">Enviada el {formatFecha(s.creadaEl)}</span>
          </span>
        }
        acciones={
          <>
            <Link to={bandeja} className={clasesBoton('fantasma')}>
              <ArrowLeft size={15} aria-hidden="true" /> Solicitudes
            </Link>
            {siguiente ? (
              <Boton onClick={avanzar}>
                {siguiente === 'tramitada' ? <PackageCheck size={16} aria-hidden="true" /> : <ClipboardCheck size={16} aria-hidden="true" />}
                {TEXTO_ACCION[siguiente]}
              </Boton>
            ) : (
              <Badge tono={cierre?.cerrada ? 'exito' : 'aviso'}>
                <span data-testid="chapa-cierre">{cierre?.texto}</span>
              </Badge>
            )}
          </>
        }
      />

      <ol aria-label="Progreso de la solicitud" className="mb-6 grid grid-cols-3 gap-2 rounded-2xl border border-borde bg-superficie p-3 shadow-ambiental sm:gap-4 sm:p-4">
        {PASOS.map((p, i) => {
          const hecho = i < indicePaso || (i === indicePaso && p.estado === 'tramitada');
          const actual = i === indicePaso && !hecho;
          return (
            <li key={p.estado} aria-current={i === indicePaso ? 'step' : undefined} className="flex flex-col items-center gap-1.5 text-center sm:flex-row sm:text-left">
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${
                  hecho ? 'bg-marca text-white' : actual ? 'bg-oro text-marca-oscuro ring-4 ring-oro/30' : 'bg-fondo text-texto-suave'
                }`}
              >
                {hecho ? <Check size={16} aria-hidden="true" /> : i + 1}
              </span>
              <span className={`text-xs font-semibold sm:text-sm ${actual || hecho ? 'text-texto' : 'text-texto-suave'}`}>{p.etiqueta}</span>
            </li>
          );
        })}
      </ol>

      {error && (
        <div className="mb-4">
          <Aviso tono="error">{error}</Aviso>
        </div>
      )}
      {s.estado === 'recibida' && (
        <div className="mb-4">
          <Aviso tono="info">Para ajustar líneas hay que pasar primero la solicitud a «En revisión».</Aviso>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          {s.notaSocio && (
            <section className="rounded-2xl border border-borde bg-superficie p-4 shadow-ambiental">
              <div className="text-xs font-semibold uppercase tracking-wide text-texto-suave">Nota del socio</div>
              <p className="mt-0.5 text-sm text-texto">{s.notaSocio}</p>
            </section>
          )}
          {s.bloques.map((b) => (
            <BloqueProveedor
              key={b.proveedorId}
              proveedorId={b.proveedorId}
              proveedorNombre={b.proveedorNombre}
              detalle={
                <>
                  {b.lineas.length} {b.lineas.length === 1 ? 'línea' : 'líneas'} · tarifa v{b.lineas[0]?.versionTarifa ?? 1} · precios congelados
                </>
              }
              subtotal={subtotalBloque(b)}
              pedidoMinimo={pedidoMinimoAplicable(s, b)}
              faltaParaMinimo={faltaParaMinimoBloque(b)}
              porte={b.porte}
              porteAplicado={porteBloque(b)}
              estadoPorte={estadoPorte(b)}
              porteConfirmado={b.porteConfirmado}
              accionPorte={
                puedeConfirmarPorte(s, b.proveedorId) ? (
                  <Boton variante="secundario" className="!py-1.5" aria-label={`Confirmar porte de ${b.proveedorNombre}`} onClick={() => setConfirmandoPorte({ proveedorId: b.proveedorId, proveedorNombre: b.proveedorNombre })}>
                    <Truck size={14} aria-hidden="true" /> Confirmar porte
                  </Boton>
                ) : undefined
              }
              enviada
            >
              <ul className="divide-y divide-borde">
                {b.lineas.map((l) => {
                  const p = productos[l.productoId];
                  const disponible = p && mostrarAvisoDisponible(s, l) ? textoDisponible(p) : null;
                  return (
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
                      enlace={false}
                      extra={
                        <>
                          {lineaAjustada(l) && <Badge tono="aviso">{lineaNoServida(l) ? 'No servida' : 'Ajustada'}</Badge>}
                          {disponible && <span className="text-xs text-texto-suave">{disponible}</span>}
                        </>
                      }
                      acciones={
                        editable ? (
                          <Boton variante="secundario" className="!py-1.5" aria-label={`Ajustar ${l.nombre}`} onClick={() => setAjustando(l)}>
                            <Pencil size={14} aria-hidden="true" /> Ajustar
                          </Boton>
                        ) : undefined
                      }
                    />
                  );
                })}
              </ul>
            </BloqueProveedor>
          ))}
          {pedidos.length > 0 && (
            <section aria-label="Pedidos a proveedores" data-testid="pedidos-de-solicitud" className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
              <h2 className="text-base text-marca-oscuro">Pedidos a proveedores</h2>
              <p className="mt-0.5 text-sm text-texto-suave">Al tramitar, cada proveedor con mercancía recibe su pedido.</p>
              <ul className="mt-3 divide-y divide-borde">
                {pedidos.map((p) => (
                  <li key={p.numero} data-testid="pedido-de-solicitud" className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
                    <Link to={`/central/pedidos-proveedores/${encodeURIComponent(p.numero)}`} className="cifras font-semibold text-marca-oscuro hover:underline">{p.numero}</Link>
                    <span className="min-w-0 flex-1 basis-40 truncate text-sm text-texto">{p.proveedorNombre}</span>
                    <BadgeEstadoPedido estado={p.estado} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-[calc(var(--alto-barra)+4.75rem)]">
          <ResumenImportes
            resumen={resumen}
            titulo="Importes de la solicitud"
            detalle={ajustes > 0 ? `Con ${ajustes === 1 ? '1 ajuste' : `${ajustes} ajustes`} de Central` : `${lineas} ${lineas === 1 ? 'línea' : 'líneas'}`}
          />
          <section aria-label="Datos del socio" className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
            <h2 className="text-base text-marca-oscuro">Datos del socio</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-texto-suave">Garden</dt>
                <dd className="text-right font-medium text-texto">{garden?.nombre}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-texto-suave">Enviada por</dt>
                <dd className="text-right font-medium text-texto">{creada?.por}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-texto-suave">Recibida</dt>
                <dd className="cifras text-right font-medium text-texto">{formatFechaHora(s.creadaEl)}</dd>
              </div>
            </dl>
            <p className="mt-3 flex items-start gap-2 rounded-lg bg-central-soft px-3 py-2 text-xs text-central">
              <Send size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                <strong>Condiciones internas (simuladas):</strong> pedido mínimo y porte de cada proveedor son de demo y se validarán con Jardinarium el 10/12.
              </span>
            </p>
          </section>
          {s.estado !== 'tramitada' && <NotaSocio onEnviar={(texto) => anadirNota(s.id, texto)} />}
          <section aria-label="Seguimiento" className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
            <h2 className="mb-4 text-base text-marca-oscuro">Seguimiento</h2>
            <LineaTiempo eventos={s.eventos} />
          </section>
        </aside>
      </div>

      {tramitando && (
        <ConfirmarTramitacionModal
          solicitud={s}
          onCerrar={() => setTramitando(false)}
          onConfirmar={() => {
            cambiar('tramitada');
            setTramitando(false);
          }}
        />
      )}
      {confirmandoPorte && (
        <ConfirmarPorteModal
          proveedorNombre={confirmandoPorte.proveedorNombre}
          onCerrar={() => setConfirmandoPorte(null)}
          onConfirmar={(importe) => {
            confirmarPorte(s.id, confirmandoPorte.proveedorId, importe);
            setConfirmandoPorte(null);
          }}
        />
      )}
      {ajustando && (
        <AjusteLineaModal
          linea={ajustando}
          solicitud={s}
          producto={productos[ajustando.productoId]}
          onCerrar={() => setAjustando(null)}
          onGuardar={(formatos, motivo) => {
            ajustar(s.id, ajustando.productoId, formatos, motivo);
            setAjustando(null);
          }}
        />
      )}
    </div>
  );
}
