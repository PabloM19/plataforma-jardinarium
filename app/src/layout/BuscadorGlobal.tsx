import { Search, X } from 'lucide-react';
import { useDeferredValue, useMemo, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { buscar } from '../domain/busqueda';
import { formatEuros, totalLinea } from '../domain/dinero';
import { formatNumero } from '../domain/fechas';
import { useDemo } from '../store/demo';
import { useProductos, useProveedores } from '../store/hooks';
import { ImagenProducto } from '../ui/ImagenProducto';
import { rutaProducto } from '../ui/TarjetaProducto';
import type { Rol } from '../domain/tipos';
import { useMovil } from './useMovil';

const MAX_SUGERENCIAS = 6;

export function BuscadorGlobal({ rol }: { rol: Rol }) {
  if (rol === 'central') {
    return (
      <div className="relative w-full max-w-xl">
        <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-texto-suave" />
        <input
          type="search"
          disabled
          aria-label="Buscar solicitud, proveedor o lote"
          placeholder="Buscar solicitud, proveedor o lote…"
          className="w-full rounded-xl border border-borde bg-fondo py-2.5 pl-9 pr-3 text-sm placeholder:text-texto-suave disabled:cursor-not-allowed"
        />
      </div>
    );
  }
  return <BuscadorSocio />;
}

function BuscadorSocio() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const enBusqueda = pathname === '/socio/buscar';
  const qUrl = enBusqueda ? (params.get('q') ?? '') : '';
  const [texto, setTexto] = useState(qUrl);
  const [vistoUrl, setVistoUrl] = useState(qUrl);
  const [abierto, setAbierto] = useState(false);
  // Si la URL cambia desde fuera (enlace, atrás), el campo la sigue.
  if (vistoUrl !== qUrl) {
    setVistoUrl(qUrl);
    setTexto(qUrl);
  }
  const movil = useMovil();
  const diferido = useDeferredValue(texto);
  const listo = useDemo((s) => s.listo);
  const productos = useProductos();
  const proveedores = useProveedores();

  const sugerencias = useMemo(() => {
    const q = diferido.trim();
    if (!listo || q.length < 2) return { items: [], total: 0 };
    const r = buscar(productos, q, proveedores);
    return { items: r.slice(0, MAX_SUGERENCIAS), total: r.length };
  }, [diferido, listo, productos, proveedores]);

  const destino = (q: string) => {
    const p = new URLSearchParams(enBusqueda ? params : undefined);
    if (q) p.set('q', q);
    else p.delete('q');
    return `/socio/buscar?${p.toString()}`;
  };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setAbierto(false);
    navigate(destino(texto.trim()));
  };
  const mostrar = abierto && !enBusqueda && texto.trim().length >= 2;

  return (
    <div
      className="relative w-full max-w-2xl"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setAbierto(false);
      }}
      onKeyDown={(e) => e.key === 'Escape' && setAbierto(false)}
    >
      <form role="search" onSubmit={enviar}>
        <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-texto-suave" />
        <input
          type="search"
          value={texto}
          onFocus={() => setAbierto(true)}
          onChange={(e) => {
            const v = e.target.value;
            setTexto(v);
            setAbierto(true);
            if (enBusqueda) navigate(destino(v.trim()), { replace: true });
          }}
          aria-label="Buscar producto, referencia, EAN o proveedor"
          placeholder={movil ? 'Buscar…' : 'Buscar producto, referencia o EAN…'}
          className="w-full rounded-xl border border-borde bg-fondo py-2.5 pl-10 pr-9 text-sm outline-none transition placeholder:text-texto-suave focus:border-marca focus:bg-white focus:ring-4 focus:ring-marca/10 [&::-webkit-search-cancel-button]:hidden"
        />
        {texto && (
          <button
            type="button"
            aria-label="Borrar búsqueda"
            onClick={() => {
              setTexto('');
              if (enBusqueda) navigate(destino(''), { replace: true });
            }}
            className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-texto-suave hover:bg-borde"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </form>
      {mostrar && (
        <div className="aparecer absolute left-0 right-0 top-full z-40 mt-2 max-md:fixed max-md:inset-x-3 max-md:top-[68px] max-md:mt-0 overflow-hidden rounded-2xl border border-borde bg-white shadow-xl shadow-marca/10">
          {sugerencias.items.length === 0 ? (
            <div className="px-4 py-5 text-sm text-texto-suave">
              Sin coincidencias para «<span className="font-medium text-texto">{texto.trim()}</span>». Pulsa Intro para ver opciones.
            </div>
          ) : (
            <>
              <ul aria-label="Sugerencias" className="divide-y divide-borde">
                {sugerencias.items.map((p) => (
                  <li key={p.id}>
                    <Link
                      to={rutaProducto(p.id)}
                      onClick={() => setAbierto(false)}
                      className="flex items-center gap-3 px-3 py-2.5 hover:bg-planta-soft focus-visible:bg-planta-soft"
                    >
                      <ImagenProducto ruta={p.imagenes[0]} alt="" className="h-11 w-11 shrink-0 rounded-lg border border-borde" />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-sm font-semibold leading-snug text-texto">{p.nombre}</span>
                        <span className="cifras block truncate text-xs text-texto-suave">
                          {proveedores[p.proveedorId]?.nombre} · Ref. {p.referencia}
                        </span>
                      </span>
                      <span className="cifras shrink-0 text-sm font-semibold text-texto">
                        {formatEuros(totalLinea(p.precioNeto, p.formato.unidades, 1))}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                to={destino(texto.trim())}
                onClick={() => setAbierto(false)}
                className="block border-t border-borde bg-fondo px-4 py-2.5 text-sm font-semibold text-marca hover:underline"
              >
                Ver los {formatNumero(sugerencias.total)} resultados
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
