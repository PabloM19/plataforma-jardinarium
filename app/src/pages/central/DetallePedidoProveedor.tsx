import { ArrowLeft, Mail } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { gardenPorId } from '../../data/escenario-demo';
import { areaPorId } from '../../domain/areas';
import { formatNumero, formatFecha, formatFechaHora } from '../../domain/fechas';
import { formatPrecio } from '../../domain/dinero';
import {
  equivalenciaPortal,
  etiquetaEstadoPedido,
  historialPedido,
  pedidosAProveedor,
  transicionesPedido,
} from '../../domain/pedidos-proveedor';
import { totalLineaSolicitud } from '../../domain/solicitudes';
import type { EstadoPedidoProveedor } from '../../domain/tipos';
import { useDemo } from '../../store/demo';
import { useProveedores } from '../../store/hooks';
import { Aviso } from '../../ui/Aviso';
import { BadgeEstadoPedido } from '../../ui/BadgeEstadoPedido';
import { Boton, clasesBoton } from '../../ui/Boton';
import { Cabecera, Migas } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { ImagenProducto } from '../../ui/ImagenProducto';
import { Importe } from '../../ui/Importe';
import { Modal } from '../../ui/Modal';
import { NotaDemo } from '../../ui/NotaDemo';
import { Tabla } from '../../ui/Tabla';

/** Detalle de un pedido a proveedor: líneas congeladas de la solicitud, dirección de envío, seguimiento y acciones de Central. */
export function DetallePedidoProveedor() {
  const { numero = '' } = useParams();
  const estado = useDemo((s) => s.estado);
  const proveedores = useProveedores();
  const cambiarEstado = useDemo((s) => s.cambiarEstadoPedido);
  const reenviar = useDemo((s) => s.reenviarPedido);
  const [reenviando, setReenviando] = useState(false);
  const [nuevo, setNuevo] = useState<EstadoPedidoProveedor | null>(null);
  const [confirmado, setConfirmado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);
  const p = useMemo(() => pedidosAProveedor(estado, proveedores).find((x) => x.numero === numero) ?? null, [estado, proveedores, numero]);
  const migasBase = [{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Pedidos a proveedores', to: '/central/pedidos-proveedores' }];

  if (!p) {
    return (
      <div>
        <Migas migas={[...migasBase, { etiqueta: 'Detalle' }]} />
        <EstadoVacio
          titulo="Pedido no encontrado"
          descripcion="No existe ningún pedido a proveedor con ese enlace."
          accion={<Link to="/central/pedidos-proveedores" className={clasesBoton('secundario')}>Ir a los pedidos</Link>}
        />
      </div>
    );
  }

  const garden = gardenPorId(p.gardenId);
  const direccion = garden?.direcciones.find((d) => d.predeterminada) ?? garden?.direcciones[0];
  const siguientes = transicionesPedido(p.estado);
  const elegido = nuevo && siguientes.includes(nuevo) ? nuevo : null;

  const guardar = () => {
    setHecho(null);
    if (!elegido) return setError('Elige el estado al que pasa el pedido.');
    if (!confirmado) return setError('Marca «Confirmo el cambio de estado» para guardarlo.');
    try {
      cambiarEstado(p.numero, elegido);
      setError(null);
      setConfirmado(false);
      setNuevo(null);
      setHecho(`El pedido pasa a «${etiquetaEstadoPedido(elegido)}».`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se ha podido cambiar el estado.');
    }
  };

  return (
    <div>
      <Cabecera
        titulo={p.numero}
        migas={[...migasBase, { etiqueta: p.numero }]}
        descripcion={
          <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
            <BadgeEstadoPedido estado={p.estado} />
            <span className="font-medium text-texto">{p.proveedorNombre}</span>
            <span className="cifras">Creado el {formatFecha(p.creadoEl)}</span>
          </span>
        }
        acciones={
          <Link to="/central/pedidos-proveedores" className={clasesBoton('fantasma')}>
            <ArrowLeft size={15} aria-hidden="true" /> Pedidos a proveedores
          </Link>
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <Tabla aria-label="Líneas del pedido">
            <thead className="border-b border-borde bg-fondo text-xs font-semibold uppercase tracking-wide text-texto-suave">
              <tr>
                <th scope="col" className="px-4 py-3">Foto</th>
                <th scope="col" className="px-4 py-3">Referencia</th>
                <th scope="col" className="px-4 py-3">Artículo</th>
                <th scope="col" className="px-4 py-3 text-right">Cantidad</th>
                <th scope="col" className="px-4 py-3 text-right">Precio neto ud.</th>
                <th scope="col" className="px-4 py-3 text-right">Importe neto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borde">
              {p.lineas.map((l) => (
                <tr key={l.productoId} data-testid="linea-pedido-proveedor">
                  <td className="px-4 py-2">
                    <div className="overflow-hidden rounded-lg border border-borde">
                      <ImagenProducto ruta={l.imagen} alt={l.nombre} className="h-12 w-12 p-1" />
                    </div>
                  </td>
                  <td className="cifras whitespace-nowrap px-4 py-2">{l.referencia}</td>
                  <td className="min-w-48 px-4 py-2 font-medium text-texto">{l.nombre}</td>
                  <td className="cifras whitespace-nowrap px-4 py-2 text-right">
                    {formatNumero(l.formatosActuales)} <span className="text-xs text-texto-suave">× {l.formatoEtiqueta}</span>
                  </td>
                  <td className="cifras whitespace-nowrap px-4 py-2 text-right">{formatPrecio(l.precioNetoUnidad)}</td>
                  <td className="px-4 py-2 text-right"><Importe cent={totalLineaSolicitud(l)} className="font-semibold" /></td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-borde bg-fondo/60 text-sm">
              <tr>
                <th scope="row" colSpan={5} className="px-4 py-2 text-right font-medium text-texto-suave">Mercancía</th>
                <td className="px-4 py-2 text-right"><Importe cent={p.mercancia} data-testid="mercancia-pedido" className="font-bold text-marca-oscuro" /></td>
              </tr>
              <tr>
                <th scope="row" colSpan={5} className="px-4 py-2 text-right font-medium text-texto-suave">Porte</th>
                <td className="px-4 py-2 text-right" data-testid="porte-pedido">
                  {p.porte === null ? <span className="text-aviso-texto">Pendiente de confirmar</span> : p.porte === 0 ? 'Gratis' : <Importe cent={p.porte} className="font-semibold" />}
                </td>
              </tr>
            </tfoot>
          </Tabla>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-[calc(var(--alto-barra)+4.75rem)]">
          <section aria-label="Datos del pedido" className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
            <h2 className="text-base text-marca-oscuro">Datos del pedido</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-texto-suave">Pedido</dt>
                <dd data-testid="numero-pedido" className="cifras text-right font-medium text-texto">{p.numero}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-texto-suave">Solicitud</dt>
                <dd className="cifras text-right font-medium">
                  <Link to={`/central/solicitudes/${encodeURIComponent(p.solicitudId)}`} className="text-marca hover:underline">{p.solicitudNumero}</Link>
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-texto-suave">Socio</dt>
                <dd className="text-right font-medium text-texto">{garden?.nombre}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-texto-suave">Proveedor</dt>
                <dd className="text-right font-medium text-texto">{p.proveedorNombre}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-texto-suave">Área</dt>
                <dd className="text-right font-medium text-texto">{areaPorId(p.area)?.nombre}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-texto-suave">Estado</dt>
                <dd className="text-right font-medium text-texto">
                  {etiquetaEstadoPedido(p.estado)}
                  <span className="block text-xs font-normal text-texto-suave">En el portal actual: «{equivalenciaPortal(p.estado)}»</span>
                </dd>
              </div>
              {direccion && (
                <div className="flex justify-between gap-3">
                  <dt className="text-texto-suave">Envío a</dt>
                  <dd data-testid="direccion-envio" className="text-right font-medium text-texto">
                    {direccion.etiqueta}
                    <span className="block text-xs font-normal text-texto-suave">{direccion.linea}</span>
                    <span className="block text-xs font-normal text-texto-suave">Dirección ficticia de demo</span>
                  </dd>
                </div>
              )}
            </dl>
          </section>

          <section aria-label="Acciones del pedido" className="space-y-4 rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
            <h2 className="text-base text-marca-oscuro">Acciones</h2>
            <Boton variante="secundario" onClick={() => setReenviando(true)}>
              <Mail size={15} aria-hidden="true" /> Reenviar al proveedor
            </Boton>
            {siguientes.length === 0 ? (
              <p className="text-sm text-texto-suave">El pedido ya está servido: no admite más cambios de estado.</p>
            ) : (
              <form
                aria-label="Estado del pedido"
                onSubmit={(e) => {
                  e.preventDefault();
                  guardar();
                }}
                className="space-y-3"
              >
                <label className="flex flex-col gap-1 text-sm text-texto-suave">
                  Estado del pedido
                  <select
                    value={elegido ?? ''}
                    onChange={(e) => setNuevo((e.target.value || null) as EstadoPedidoProveedor | null)}
                    className="h-10 rounded-xl border border-borde bg-superficie px-3 text-sm font-medium text-texto outline-none focus:border-marca focus:ring-4 focus:ring-marca/10"
                  >
                    <option value="">{etiquetaEstadoPedido(p.estado)} (actual)</option>
                    {siguientes.map((e) => (
                      <option key={e} value={e}>{etiquetaEstadoPedido(e)}</option>
                    ))}
                  </select>
                </label>
                <label className="flex items-start gap-2 text-sm text-texto">
                  <input type="checkbox" checked={confirmado} onChange={(e) => setConfirmado(e.target.checked)} className="mt-0.5 h-4 w-4" />
                  Confirmo el cambio de estado
                </label>
                <NotaDemo>En el portal actual, cambiar el estado puede activar avisos y movimientos de stock. En la demo solo cambia el seguimiento.</NotaDemo>
                <Boton type="submit">Guardar estado</Boton>
              </form>
            )}
            {error && <Aviso tono="error">{error}</Aviso>}
            {hecho && <Aviso tono="exito">{hecho}</Aviso>}
          </section>

          <section aria-label="Seguimiento del pedido" className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
            <h2 className="mb-4 text-base text-marca-oscuro">Seguimiento</h2>
            <ol data-testid="seguimiento-pedido" className="space-y-3">
              {historialPedido(p).map((e, i) => (
                <li key={`${e.el}-${i}`} data-testid="evento-pedido" className="text-sm">
                  <div className="font-semibold text-texto">{e.tipo === 'reenvio' ? 'Reenviado al proveedor' : etiquetaEstadoPedido(e.estado!)}</div>
                  <div className="cifras text-xs text-texto-suave">{formatFechaHora(e.el)} · {e.por}</div>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>

      {reenviando && (
        <Modal
          titulo="Reenviar al proveedor"
          descripcion={`Pedido ${p.numero} · ${p.proveedorNombre}`}
          onCerrar={() => setReenviando(false)}
          pie={
            <>
              <Boton variante="secundario" onClick={() => setReenviando(false)}>Cancelar</Boton>
              <Boton
                onClick={() => {
                  reenviar(p.numero);
                  setReenviando(false);
                  setError(null);
                  setHecho('Reenvío anotado en el seguimiento.');
                }}
              >
                Reenviar
              </Boton>
            </>
          }
        >
          <p className="text-sm text-texto">Se anotará un reenvío en el seguimiento del pedido. En la demo no se envía ningún correo; en la implantación el proveedor recibiría de nuevo el pedido.</p>
        </Modal>
      )}
    </div>
  );
}
