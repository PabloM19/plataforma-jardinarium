import { ArrowRight, CalendarClock, Info } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import type { SemillaProveedor, Vertical } from '../../data/esquema-semilla';
import { etiquetaVersionCorta, recuentoPorProveedor, tarifaAntigua, textoActualizacion, textoCondiciones } from '../../domain/catalogo-vista';
import { formatNumero } from '../../domain/fechas';
import { useProductos, useProveedores, useVersion } from '../../store/hooks';
import { useHoy } from '../../ui/useAhora';
import { Badge } from '../../ui/Badge';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';

const TEXTOS: Record<Vertical, { titulo: string; descripcion: string; ruta: string }> = {
  brico: {
    titulo: 'Brico/Deco',
    descripcion: 'Proveedores de macetas, herramienta, decoración y accesorios. Cada tarifa lleva su fecha de actualización.',
    ruta: 'Brico/Deco',
  },
  planta: {
    titulo: 'Planta Viva',
    descripcion: 'Viveros con disponible de planta. El disponible es una foto fechada del vivero; Central confirma al tramitar.',
    ruta: 'Planta Viva',
  },
};

function TarjetaProveedor({ proveedor, articulos }: { proveedor: SemillaProveedor; articulos: number }) {
  const version = useVersion(proveedor.id);
  const antigua = tarifaAntigua(version, useHoy()).desactualizada;
  const cond = textoCondiciones(proveedor);
  const disponible = proveedor.conArticulos;
  const acento = proveedor.vertical === 'brico' ? 'text-brico bg-brico-soft' : 'text-planta bg-planta-soft';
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

export function Directorio({ vertical }: { vertical: Vertical }) {
  const proveedores = useProveedores();
  const productos = useProductos();
  const recuento = useMemo(() => recuentoPorProveedor(productos), [productos]);
  const lista = Object.values(proveedores).filter((p) => p.vertical === vertical);
  const t = TEXTOS[vertical];
  return (
    <div>
      <Cabecera titulo={t.titulo} descripcion={t.descripcion} migas={[{ etiqueta: 'Inicio', to: '/socio' }, { etiqueta: t.ruta }]} />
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
