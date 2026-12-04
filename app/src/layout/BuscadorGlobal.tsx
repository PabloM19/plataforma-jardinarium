import { Search, X } from 'lucide-react';
import { useDeferredValue, useId, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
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
  const [activo, setActivo] = useState(-1);
  const idLista = useId();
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
  const mostrar = abierto && !enBusqueda && texto.trim().length >= 2;
  // Opciones navegables con el teclado: las sugerencias y, al final, «Ver los N resultados».
  const nOpciones = sugerencias.items.length > 0 ? sugerencias.items.length + 1 : 0;
  const idOpcion = (i: number) => `${idLista}-op-${i}`;
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setAbierto(false);
    const elegida = mostrar && activo >= 0 ? sugerencias.items[activo] : undefined;
    navigate(elegida ? rutaProducto(elegida.id) : destino(texto.trim()));
  };
  const alPulsar = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') return setAbierto(false);
    if (!mostrar || nOpciones === 0) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const abajo = e.key === 'ArrowDown';
      setActivo((a) => (abajo ? (a + 1) % nOpciones : a <= 0 ? nOpciones - 1 : a - 1));
    }
  };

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
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={mostrar}
          aria-controls={mostrar && nOpciones > 0 ? idLista : undefined}
          aria-activedescendant={mostrar && activo >= 0 ? idOpcion(activo) : undefined}
          onKeyDown={alPulsar}
          value={texto}
          onFocus={() => setAbierto(true)}
          onChange={(e) => {
            const v = e.target.value;
            setTexto(v);
            setAbierto(true);
            setActivo(-1);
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
              <ul id={idLista} role="listbox" aria-label="Sugerencias" className="divide-y divide-borde">
                {sugerencias.items.map((p, i) => (
                  <li key={p.id} id={idOpcion(i)} role="option" aria-selected={activo === i}>
                    <Link
                      to={rutaProducto(p.id)}
                      tabIndex={-1}
                      onClick={() => setAbierto(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 hover:bg-planta-soft ${activo === i ? 'bg-planta-soft' : ''}`}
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
              <div id={idOpcion(sugerencias.items.length)} role="option" aria-selected={activo === sugerencias.items.length}>
                <Link
                  to={destino(texto.trim())}
                  tabIndex={-1}
                  onClick={() => setAbierto(false)}
                  className={`block border-t border-borde px-4 py-2.5 text-sm font-semibold text-marca hover:underline ${activo === sugerencias.items.length ? 'bg-planta-soft' : 'bg-fondo'}`}
                >
                  Ver los {formatNumero(sugerencias.total)} resultados
                </Link>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
