import { Link } from 'react-router';
import { useMemo } from 'react';
import { gardenPorId, gardens } from '../../data/escenario-demo';
import { AREAS, areaPorId } from '../../domain/areas';
import { formatFecha, formatNumero } from '../../domain/fechas';
import { fechaFiltroValida, pedidosAProveedor, resumenPedidos } from '../../domain/pedidos-proveedor';
import { useDemo } from '../../store/demo';
import { useProveedores } from '../../store/hooks';
import { BadgeEstadoPedido } from '../../ui/BadgeEstadoPedido';
import { Badge } from '../../ui/Badge';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { Importe } from '../../ui/Importe';
import { NotaDemo } from '../../ui/NotaDemo';
import { Tabla } from '../../ui/Tabla';
import { useParamsUrl } from '../../ui/useParamsUrl';

const CAMPO = 'h-10 rounded-xl border border-borde bg-superficie px-3 text-sm font-medium text-texto shadow-ambiental outline-none focus:border-marca focus:ring-4 focus:ring-marca/10';

/** Pedidos a proveedores: lo que nace de cada bloque con mercancía de una solicitud tramitada. Filtros en la URL. */
export function PedidosProveedores() {
  const estado = useDemo((s) => s.estado);
  const proveedores = useProveedores();
  const [params, cambiarParams] = useParamsUrl(['todas', 'todos']);
  const conArticulos = Object.values(proveedores).filter((p) => p.conArticulos);
  // Los valores de la URL se contrastan con lo conocido: uno desconocido equivale a «todos».
  const desde = fechaFiltroValida(params.get('desde'));
  const hasta = fechaFiltroValida(params.get('hasta'));
  const proveedorId = conArticulos.find((p) => p.id === params.get('proveedor'))?.id;
  const gardenId = gardens.find((g) => g.id === params.get('garden'))?.id;
  const area = areaPorId(params.get('area') ?? '')?.id ?? 'todas';

  const lista = useMemo(
    () => pedidosAProveedor(estado, proveedores, { desde, hasta, proveedorId, gardenId, area }),
    [estado, proveedores, desde, hasta, proveedorId, gardenId, area],
  );
  const resumen = resumenPedidos(lista);
  const rangoInvertido = Boolean(desde && hasta && desde > hasta);

  return (
    <div className="space-y-6">
      <Cabecera
        titulo="Pedidos a proveedores"
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Pedidos a proveedores' }]}
        descripcion="Lo que Central pide a cada proveedor al tramitar una solicitud: un pedido por proveedor con mercancía. Importes netos, sin IVA."
      />

      <NotaDemo>
        Estados de demo. «Enviado al proveedor» y «Confirmado por el proveedor» equivalen a «Procesando» en el portal actual; «Servido» equivale a «Completado».
        El importe es la mercancía neta del pedido; el porte se ve en el detalle.
      </NotaDemo>

      <form aria-label="Filtros de pedidos" onSubmit={(e) => e.preventDefault()} className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm text-texto-suave">
          Desde
          <input type="date" value={desde ?? ''} onChange={(e) => cambiarParams({ desde: e.target.value })} className={CAMPO} />
        </label>
        <label className="flex flex-col gap-1 text-sm text-texto-suave">
          Hasta
          <input type="date" value={hasta ?? ''} onChange={(e) => cambiarParams({ hasta: e.target.value })} className={CAMPO} />
        </label>
        <label className="flex flex-col gap-1 text-sm text-texto-suave">
          Proveedor
          <select value={proveedorId ?? 'todos'} onChange={(e) => cambiarParams({ proveedor: e.target.value })} className={CAMPO}>
            <option value="todos">Todos los proveedores</option>
            {conArticulos.map((p) => (
              <option key={p.id} value={p.id}>{p.nombre}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-texto-suave">
          Socio
          <select value={gardenId ?? 'todos'} onChange={(e) => cambiarParams({ garden: e.target.value })} className={CAMPO}>
            <option value="todos">Todos los socios</option>
            {gardens.map((g) => (
              <option key={g.id} value={g.id}>{g.nombre}</option>
            ))}
          </select>
        </label>
        <div role="group" aria-label="Área" className="inline-flex rounded-xl border border-borde bg-white p-0.5">
          {[{ id: 'todas' as const, nombre: 'Todas' }, ...AREAS].map((a) => (
            <button
              key={a.id}
              type="button"
              aria-pressed={area === a.id}
              onClick={() => cambiarParams({ area: a.id })}
              className={`h-9 rounded-lg px-3.5 text-sm font-semibold transition ${area === a.id ? 'bg-central-oscuro text-white' : 'text-texto-suave hover:bg-fondo'}`}
            >
              {a.nombre}
            </button>
          ))}
        </div>
      </form>

      <section aria-label="Resumen" data-testid="resumen-pedidos" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
          <div className="text-sm text-texto-suave">Pedidos</div>
          <div data-testid="total-pedidos" className="cifras text-3xl font-bold text-marca-oscuro">{formatNumero(resumen.pedidos)}</div>
        </div>
        <div className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
          <div className="text-sm text-texto-suave">Socios</div>
          <div className="cifras text-3xl font-bold text-marca-oscuro">{formatNumero(resumen.socios)}</div>
        </div>
        <div className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
          <div className="text-sm text-texto-suave">Importe neto</div>
          <Importe cent={resumen.importe} data-testid="importe-resumen" className="text-3xl font-bold text-marca-oscuro" />
        </div>
      </section>

      {lista.length === 0 ? (
        <EstadoVacio
          titulo={rangoInvertido ? 'La fecha «Desde» es posterior a «Hasta»' : 'No hay pedidos con estos filtros'}
          descripcion={
            rangoInvertido
              ? 'Cambia las fechas para que «Desde» no sea posterior a «Hasta».'
              : 'Los pedidos aparecen al tramitar una solicitud. Prueba con otro periodo, proveedor o socio.'
          }
          accion={<Link to="/central/pedidos-proveedores" className="font-semibold text-marca underline">Quitar filtros</Link>}
        />
      ) : (
        <Tabla aria-label="Pedidos a proveedores">
          <thead className="border-b border-borde bg-fondo text-xs font-semibold uppercase tracking-wide text-texto-suave">
            <tr>
              <th scope="col" className="px-4 py-3">Pedido</th>
              <th scope="col" className="px-4 py-3">Fecha</th>
              <th scope="col" className="px-4 py-3">Socio</th>
              <th scope="col" className="px-4 py-3">Proveedor</th>
              <th scope="col" className="px-4 py-3">Área</th>
              <th scope="col" className="px-4 py-3 text-right">Importe</th>
              <th scope="col" className="px-4 py-3">Estado</th>
              <th scope="col" className="px-4 py-3">Solicitud</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borde">
            {lista.map((p) => (
              <tr key={p.numero} data-testid="fila-pedido-proveedor" data-pedido={p.numero}>
                <td className="cifras whitespace-nowrap px-4 py-3 font-semibold">
                  <Link to={`/central/pedidos-proveedores/${encodeURIComponent(p.numero)}`} className="text-marca-oscuro hover:underline">{p.numero}</Link>
                </td>
                <td className="cifras whitespace-nowrap px-4 py-3">{formatFecha(p.creadoEl)}</td>
                <td className="px-4 py-3">{gardenPorId(p.gardenId)?.nombre}</td>
                <td className="px-4 py-3">{p.proveedorNombre}</td>
                <td className="px-4 py-3"><Badge tono={p.area === 'planta' ? 'exito' : 'neutro'}>{areaPorId(p.area)?.nombre}</Badge></td>
                <td className="px-4 py-3 text-right"><Importe cent={p.mercancia} data-testid="importe-pedido" className="font-semibold" /></td>
                <td className="whitespace-nowrap px-4 py-3"><BadgeEstadoPedido estado={p.estado} /></td>
                <td className="cifras whitespace-nowrap px-4 py-3">
                  <Link to={`/central/solicitudes/${encodeURIComponent(p.solicitudId)}`} className="text-marca hover:underline">{p.solicitudNumero}</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
    </div>
  );
}
