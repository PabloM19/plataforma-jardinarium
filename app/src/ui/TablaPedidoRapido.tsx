import { Link } from 'react-router';
import { restoAnadible, unidadesDisponibles } from '../domain/cantidades';
import { totalLinea } from '../domain/dinero';
import { formatUnidades } from '../domain/fechas';
import type { Producto, VersionCatalogo } from '../domain/tipos';
import { BadgesProducto } from './BadgesProducto';
import { CampoCantidad } from './CampoCantidad';
import { ImagenProducto } from './ImagenProducto';
import { Importe } from './Importe';
import { Precio } from './Precio';
import { rutaProducto } from './TarjetaProducto';
import { useAnchoMd } from './useEscritorio';

interface Props {
  productos: Producto[];
  version: VersionCatalogo | null;
  cantidades: Record<string, number>;
  onCantidad: (productoId: string, formatos: number) => void;
  enPedido?: Record<string, number>;
}

/** Tabla de pedido rápido: densa, con selección múltiple y cantidades en formatos. */
export function TablaPedidoRapido({ productos, version, cantidades, onCantidad, enPedido = {} }: Props) {
  const seleccionables = productos.filter((p) => restoAnadible(p, enPedido[p.id] ?? 0) >= 1);
  const todas = seleccionables.length > 0 && seleccionables.every((p) => (cantidades[p.id] ?? 0) > 0);
  const ancho = useAnchoMd();
  return (
    <>
    {!ancho && <ul className="space-y-3" aria-label="Pedido rápido">
      {productos.map((p) => {
        const n = cantidades[p.id] ?? 0;
        const sinStock = restoAnadible(p, enPedido[p.id] ?? 0) < 1;
        const disp = unidadesDisponibles(p);
        return (
          <li key={p.id} className={`rounded-2xl border p-3 shadow-ambiental ${n > 0 ? 'border-marca/40 bg-planta-soft/60' : 'border-borde bg-superficie'}`}>
            <div className="flex gap-3">
              <input
                type="checkbox"
                disabled={sinStock}
                aria-label={`Seleccionar ${p.nombre}`}
                checked={n > 0}
                onChange={(e) => onCantidad(p.id, e.target.checked ? 1 : 0)}
                className="mt-1 h-5 w-5 shrink-0 accent-[#006341]"
              />
              <ImagenProducto ruta={p.imagenes[0]} alt={p.nombre} className="h-14 w-14 shrink-0 rounded-lg border border-borde" />
              <div className="min-w-0 flex-1">
                <Link to={rutaProducto(p.id)} className="line-clamp-2 text-sm font-semibold leading-snug hover:text-marca">{p.nombre}</Link>
                <div className="cifras text-xs text-texto-suave">Ref. {p.referencia}</div>
                <BadgesProducto producto={p} version={version} />
              </div>
            </div>
            <div className="cifras mt-2 flex items-end justify-between gap-2 text-xs text-texto-suave">
              <Precio producto={p} compacto />
              <span>{Number.isFinite(disp) ? `Disponible ${formatUnidades(disp)}` : 'Disponibilidad a confirmar'}</span>
            </div>
            <div className="mt-3 flex items-start justify-between gap-3 border-t border-borde pt-3">
              <CampoCantidad producto={p} valor={n} onChange={(v) => onCantidad(p.id, v)} enPedido={enPedido[p.id] ?? 0} compacto />
              <div className="text-right">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-texto-suave">Importe</div>
                <div className="text-base font-bold">{n > 0 ? <Importe cent={totalLinea(p.precioNeto, p.formato.unidades, n)} /> : <span className="text-texto-suave">—</span>}</div>
                {(enPedido[p.id] ?? 0) > 0 && <div className="cifras text-xs font-medium text-planta">En pedido: {enPedido[p.id]}</div>}
              </div>
            </div>
          </li>
        );
      })}
    </ul>}
    {ancho && <div className="overflow-x-auto rounded-2xl border border-borde bg-superficie shadow-ambiental">
      <table className="w-full min-w-[860px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-borde bg-fondo/70 text-xs font-semibold uppercase tracking-wide text-texto-suave">
            <th className="w-10 py-3 pl-4">
              <input
                type="checkbox"
                aria-label="Seleccionar todos los artículos de la página"
                checked={todas}
                onChange={(e) => seleccionables.forEach((p) => onCantidad(p.id, e.target.checked ? Math.max(1, cantidades[p.id] ?? 0) : 0))}
                className="h-4 w-4 accent-[#006341]"
              />
            </th>
            <th className="px-3 py-3">Artículo</th>
            <th className="px-3 py-3">Formato</th>
            <th className="px-3 py-3 text-right">Disponible</th>
            <th className="px-3 py-3 text-right">Precio neto</th>
            <th className="px-3 py-3">Cantidad</th>
            <th className="px-4 py-3 text-right">Importe</th>
          </tr>
        </thead>
        <tbody>
          {productos.map((p) => {
            const n = cantidades[p.id] ?? 0;
            const sinStock = restoAnadible(p, enPedido[p.id] ?? 0) < 1;
            const disp = unidadesDisponibles(p);
            return (
              <tr key={p.id} className={`border-b border-borde last:border-0 align-top transition-colors ${n > 0 ? 'bg-planta-soft/60' : 'hover:bg-fondo/60'}`}>
                <td className="py-3 pl-4">
                  <input
                    type="checkbox"
                    disabled={sinStock}
                    aria-label={`Seleccionar ${p.nombre}`}
                    checked={n > 0}
                    onChange={(e) => onCantidad(p.id, e.target.checked ? 1 : 0)}
                    className="mt-3 h-4 w-4 accent-[#006341]"
                  />
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-3">
                    <ImagenProducto ruta={p.imagenes[0]} alt={p.nombre} className="h-12 w-12 shrink-0 rounded-lg border border-borde" />
                    <div className="min-w-0">
                      <Link to={rutaProducto(p.id)} className="line-clamp-2 font-semibold text-texto hover:text-marca hover:underline">
                        {p.nombre}
                      </Link>
                      <div className="cifras text-xs text-texto-suave">
                        Ref. {p.referencia} · {p.familia}
                      </div>
                      <BadgesProducto producto={p} version={version} />
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-3 pt-4 text-texto-suave">{p.formato.etiqueta}</td>
                <td className="cifras whitespace-nowrap px-3 py-3 pt-4 text-right">{Number.isFinite(disp) ? formatUnidades(disp) : '—'}</td>
                <td className="cifras whitespace-nowrap px-3 py-3 pt-4 text-right">
                  <Precio producto={p} compacto />
                </td>
                <td className="px-3 py-3">
                  <CampoCantidad producto={p} valor={n} onChange={(v) => onCantidad(p.id, v)} enPedido={enPedido[p.id] ?? 0} compacto />
                  {(enPedido[p.id] ?? 0) > 0 && <div className="cifras mt-1 text-xs font-medium text-planta">En pedido: {enPedido[p.id]}</div>}
                </td>
                <td className="px-4 py-3 pt-4 text-right font-semibold">
                  {n > 0 ? <Importe cent={totalLinea(p.precioNeto, p.formato.unidades, n)} /> : <span className="text-texto-suave">—</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>}
    </>
  );
}
