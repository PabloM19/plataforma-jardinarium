import { ArrowRight, CalendarClock, Info, ScanBarcode, Sprout } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import type { SemillaProveedor } from '../../data/esquema-semilla';
import { areaDeProveedor, areaPorId, type AreaId } from '../../domain/areas';
import { etiquetaVersionCorta, recuentoPorProveedor, tarifaAntigua, textoActualizacion, textoCondiciones } from '../../domain/catalogo-vista';
import { formatFecha, formatNumero } from '../../domain/fechas';
import { useDemo } from '../../store/demo';
import { useProductos, useProveedores, useVersion } from '../../store/hooks';
import { useHoy } from '../../ui/useAhora';
import { Badge } from '../../ui/Badge';
import { clasesBoton } from '../../ui/Boton';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';

function TarjetaProveedor({ proveedor, articulos }: { proveedor: SemillaProveedor; articulos: number }) {
  const version = useVersion(proveedor.id);
  const disponibleEl = useDemo((s) => s.estado.disponiblesActualizadosEl[proveedor.id]);
  const antigua = tarifaAntigua(version, useHoy()).desactualizada;
  const cond = textoCondiciones(proveedor);
  const disponible = proveedor.conArticulos;
  const acento = areaDeProveedor(proveedor).id !== 'planta' ? 'text-brico bg-brico-soft' : 'text-planta bg-planta-soft';
  const contenido = (
    <>
      <div className="flex items-start gap-4">
        <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-borde bg-white p-1.5">
          {proveedor.logo ? (
            <img src={`/${proveedor.logo}`} alt={`Logotipo de ${proveedor.nombre}`} loading="lazy" className="max-h-full max-w-full object-contain" />
          ) : (
            <span className={`grid h-full w-full place-items-center rounded-lg font-marca text-lg font-bold ${acento}`}>{proveedor.nombre.slice(0, 2)}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-tight text-marca-oscuro">{proveedor.nombre}</h2>
          <p className="cifras mt-1 flex flex-wrap items-center gap-2 text-sm text-texto-suave">
            {disponible ? `${formatNumero(articulos)} artículos` : 'Sin catálogo vigente en la demo'}
            {disponible && <Badge tono="neutro">{etiquetaVersionCorta(version)}</Badge>}
            {disponible && antigua && <Badge tono="aviso">Tarifa desactualizada</Badge>}
          </p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 text-sm text-texto-suave">
        <CalendarClock size={15} aria-hidden="true" className="shrink-0" />
        <span className="cifras">
          {textoActualizacion(version)}
        </span>
      </div>
      {disponibleEl && (
        <div data-testid="disponible-actualizado-socio" className="mt-2 flex items-center gap-2 text-sm font-semibold text-planta">
          <Sprout size={15} aria-hidden="true" className="shrink-0" />
          <span className="cifras">Disponible actualizado el {formatFecha(disponibleEl)}</span>
        </div>
      )}
      {disponible && (
        <div className="mt-4 rounded-xl bg-fondo px-3 py-2.5 text-xs text-texto-suave">
          <div className="mb-0.5 flex items-center gap-1 font-semibold uppercase tracking-wide text-texto">
            <Info size={12} aria-hidden="true" /> Condiciones de demo
          </div>
          <div className="cifras">{cond.pedidoMinimo} · {cond.porte}</div>
        </div>
      )}
      {disponible && (
        <div className="mt-auto flex items-center gap-1 pt-4 text-sm font-semibold text-marca">
          Ver catálogo <ArrowRight size={16} aria-hidden="true" className="transition group-hover:translate-x-1" />
        </div>
      )}
    </>
  );
  return disponible ? (
    <Link
      to={`/socio/proveedor/${proveedor.id}`}
      className="group flex h-full flex-col rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental transition hover:-translate-y-0.5 hover:border-borde-fuerte hover:shadow-lg hover:shadow-marca/10"
    >
      {contenido}
    </Link>
  ) : (
    <div className="rounded-2xl border border-dashed border-borde-fuerte bg-superficie/60 p-5 opacity-80">{contenido}</div>
  );
}

export function Directorio({ area }: { area: AreaId }) {
  const proveedores = useProveedores();
  const productos = useProductos();
  const recuento = useMemo(() => recuentoPorProveedor(productos), [productos]);
  const lista = Object.values(proveedores).filter((p) => areaDeProveedor(p).id === area);
  const t = areaPorId(area)!;
  return (
    <div>
      <Cabecera titulo={t.nombre} descripcion={t.descripcion} migas={[{ etiqueta: 'Inicio', to: '/socio' }, { etiqueta: t.nombre }]}
        acciones={
          t.escaner && (
            <Link to="/socio/escaner" className={clasesBoton('secundario', 'min-h-11')}>
              <ScanBarcode size={16} aria-hidden="true" /> Pedido por escáner
            </Link>
          )
        }
      />
      {lista.length === 0 ? (
        <EstadoVacio titulo="Sin proveedores" descripcion="No hay proveedores en este directorio." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {lista.map((p) => (
            <TarjetaProveedor key={p.id} proveedor={p} articulos={recuento[p.id] ?? 0} />
          ))}
        </div>
      )}
    </div>
  );
}
