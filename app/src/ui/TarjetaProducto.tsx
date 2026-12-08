import { Check, ShoppingCart } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { avisoRecorte, cantidadInicial, nombreFormato, puedeAnadir, restoAnadible, textoAnadir, unidadesDisponibles } from '../domain/cantidades';
import { formatUnidades } from '../domain/fechas';
import type { Producto, VersionCatalogo } from '../domain/tipos';
import { BadgesProducto } from './BadgesProducto';
import { CampoCantidad } from './CampoCantidad';
import { ImagenProducto } from './ImagenProducto';
import { Precio } from './Precio';

interface Props {
  producto: Producto;
  proveedorNombre: string;
  version: VersionCatalogo | null;
  cantidad: number;
  onCantidad: (formatos: number) => void;
  /** Devuelve el aviso del store, si lo hay. */
  onAnadir: (formatos: number) => { aviso: string | null; anadidos: number };
  enPedido?: number;
}

export const rutaProducto = (id: string) => `/socio/producto/${encodeURIComponent(id)}`;

/** Tarjeta de cuadrícula: la foto manda; el precio y el selector de formatos están a mano. */
export function TarjetaProducto({ producto, proveedorNombre, version, cantidad: cantidadBruta, onCantidad, onAnadir, enPedido = 0 }: Props) {
  // Lo que se muestra nunca supera lo que queda por añadir (el pedido pudo cambiar desde otra pantalla).
  const cantidad = Math.min(cantidadBruta, restoAnadible(producto, enPedido));
  const [hecho, setHecho] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const temporizador = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(temporizador.current), []);

  const disp = unidadesDisponibles(producto);
  const anadir = () => {
    if (!puedeAnadir(cantidad, producto, enPedido)) return;
    const r = onAnadir(cantidad);
    setAviso(avisoRecorte(cantidad, r.anadidos, producto, r.aviso));
    onCantidad(cantidadInicial(producto, enPedido + r.anadidos));
    setHecho(r.anadidos > 0);
    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(() => setHecho(false), 1600);
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-borde bg-superficie shadow-ambiental transition duration-200 hover:-translate-y-0.5 hover:border-borde-fuerte hover:shadow-lg hover:shadow-marca/10">
      <Link to={rutaProducto(producto.id)} className="relative block border-b border-borde" aria-label={`Ver ficha de ${producto.nombre}`} tabIndex={-1}>
        <ImagenProducto ruta={producto.imagenes[0]} alt={producto.nombre} className="aspect-[4/3] w-full p-3 [&_img]:transition-transform [&_img]:duration-300 group-hover:[&_img]:scale-[1.03]" />
        <div className="absolute left-2 top-2">
          <BadgesProducto producto={producto} version={version} />
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <div className="truncate text-[11px] font-semibold uppercase tracking-wider text-marca">{proveedorNombre}</div>
          <h3 className="mt-0.5 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-texto">
            <Link to={rutaProducto(producto.id)} className="hover:text-marca hover:underline">
              {producto.nombre}
            </Link>
          </h3>
          <div className="cifras mt-0.5 text-xs text-texto-suave">Ref. {producto.referencia}</div>
          <div className="truncate text-xs text-texto-suave" title={producto.familia}>{producto.familia}</div>
        </div>
        <div className="min-h-[2.75rem]"><Precio producto={producto} compacto /></div>
        <div className="text-xs text-texto-suave">
          {Number.isFinite(disp) ? (
            <>Disponible <span className="cifras font-medium text-texto">{formatUnidades(disp)}</span></>
          ) : (
            'Disponibilidad a confirmar'
          )}
          {enPedido > 0 && (
            <span className="cifras ml-2 rounded-full bg-planta-soft px-2 py-0.5 font-semibold text-planta">
              En pedido: {enPedido} {nombreFormato(producto, enPedido)}
            </span>
          )}
        </div>
        <div className="mt-auto flex flex-col gap-2 pt-1">
          <CampoCantidad producto={producto} valor={cantidad} onChange={onCantidad} enPedido={enPedido} compacto />
          <button
            type="button"
            disabled={!puedeAnadir(cantidad, producto, enPedido)}
            onClick={anadir}
            className={`inline-flex h-9 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
              hecho ? 'bg-lima text-marca-oscuro' : 'bg-marca text-white hover:bg-marca-oscuro'
            }`}
          >
            {hecho ? <Check size={16} aria-hidden="true" /> : <ShoppingCart size={16} aria-hidden="true" />}
            {hecho ? 'Añadido al pedido' : textoAnadir(cantidad, producto, enPedido)}
          </button>
          {aviso && (
            <div role="status" className="rounded-md bg-aviso-soft px-2 py-1 text-xs text-aviso-texto">
              {aviso}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
