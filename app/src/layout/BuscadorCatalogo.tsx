import { Search, Store, X } from 'lucide-react';
import type { Vertical } from '../data/esquema-semilla';
import { useDeferredValue, useId, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { AREAS } from '../domain/areas';
import { MAX_CONSULTA, MIN_CONSULTA_PROVEEDOR, buscar, buscarProveedores } from '../domain/busqueda';
import { formatEuros, totalLinea } from '../domain/dinero';
import { formatNumero } from '../domain/fechas';
import { useDemo } from '../store/demo';
import { useProductos, useProveedores } from '../store/hooks';
import { ImagenProducto } from '../ui/ImagenProducto';
import { rutaProducto } from '../ui/TarjetaProducto';

const MAX_SUGERENCIAS = 6;
const MAX_PROVEEDORES = 3;
/** Etiqueta y marcador del campo: lo que se promete es lo que se busca. */
export const TEXTO_BUSCADOR = 'Producto, referencia, EAN o proveedor';

export type VarianteBuscador = 'cabecera' | 'pagina';

/** Ruta del catálogo de un proveedor. */
const rutaProveedor = (id: string) => `/socio/proveedor/${encodeURIComponent(id)}`;

/**
 * Buscador del socio: sugerencias en dos grupos («Proveedores» y «Artículos») más «Ver los N resultados», todo
 * navegable con flechas, Intro y Esc (combobox con `aria-activedescendant`). La variante `cabecera` es compacta
 * (barra superior); `pagina` es el campo grande de una página.
 */
export function BuscadorCatalogo({ variante }: { variante: VarianteBuscador }) {
  const grande = variante === 'pagina';
  const idCampo = useId();
  // Solo la variante de página tiene selector de ámbito («Todo el catálogo» o un área).
  const [ambito, setAmbito] = useState<'todas' | Vertical>('todas');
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
  const diferido = useDeferredValue(texto);
  const listo = useDemo((s) => s.listo);
  const productos = useProductos();
  const proveedores = useProveedores();

  const sugerencias = useMemo(() => {
    const q = diferido.trim();
    if (!listo || q.length < MIN_CONSULTA_PROVEEDOR) return { proveedores: [], articulos: [], total: 0 };
    const r = buscar(productos, q, proveedores, { ambito });
    return {
      proveedores: buscarProveedores(q, proveedores, { ambito }).slice(0, MAX_PROVEEDORES),
      articulos: r.slice(0, MAX_SUGERENCIAS),
      total: r.length,
    };
  }, [diferido, listo, productos, proveedores, ambito]);

  const destino = (q: string) => {
    const p = new URLSearchParams(enBusqueda ? params : undefined);
    if (q) p.set('q', q);
    else p.delete('q');
    if (ambito !== 'todas') p.set('ambito', ambito);
    return `/socio/buscar?${p.toString()}`;
  };
  const mostrar = abierto && !enBusqueda && texto.trim().length >= MIN_CONSULTA_PROVEEDOR;
  // Opciones en orden de teclado: proveedores, artículos y, al final, «Ver los N resultados».
  const nProv = sugerencias.proveedores.length;
  const nArt = sugerencias.articulos.length;
  const nOpciones = nProv + nArt > 0 ? nProv + nArt + 1 : 0;
  const idOpcion = (i: number) => `${idLista}-op-${i}`;
  const rutaDe = (i: number): string | null => {
    if (i < 0 || i >= nOpciones) return null;
    if (i < nProv) return rutaProveedor(sugerencias.proveedores[i]!.id);
    if (i < nProv + nArt) return rutaProducto(sugerencias.articulos[i - nProv]!.id);
    return destino(texto.trim());
  };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setAbierto(false);
    navigate((mostrar && rutaDe(activo)) || destino(texto.trim()));
  };
  const alPulsar = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      // En un campo de búsqueda, Esc borra el texto por defecto: aquí solo cierra el desplegable.
      if (abierto) e.preventDefault();
      setActivo(-1);
      return setAbierto(false);
    }
    // Con el desplegable cerrado (Esc), la flecha abajo lo vuelve a abrir.
    if (!abierto && e.key === 'ArrowDown' && texto.trim().length >= MIN_CONSULTA_PROVEEDOR && !enBusqueda) {
      e.preventDefault();
      return setAbierto(true);
    }
    if (!mostrar || nOpciones === 0) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const abajo = e.key === 'ArrowDown';
      setActivo((a) => (abajo ? (a + 1) % nOpciones : a <= 0 ? nOpciones - 1 : a - 1));
    }
  };
  const clasesOpcion = (i: number) => `flex items-center gap-3 px-3 py-2.5 hover:bg-planta-soft ${activo === i ? 'bg-planta-soft' : ''}`;
  const alElegir = () => setAbierto(false);

  return (
    <div
      className={`relative w-full ${grande ? 'max-w-3xl' : 'max-w-2xl'}`}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setAbierto(false);
      }}
      onKeyDown={(e) => e.key === 'Escape' && setAbierto(false)}
    >
      <form role="search" onSubmit={enviar}>
        {grande && (
          <label htmlFor={idCampo} className="mb-1.5 block text-sm font-semibold text-texto">
            {TEXTO_BUSCADOR}
          </label>
        )}
        <div className="relative">
        <Search size={grande ? 20 : 17} aria-hidden="true" className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-texto-suave ${grande ? 'left-4' : 'left-3.5'}`} />
        <input
          id={idCampo}
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={mostrar}
          aria-controls={mostrar && nOpciones > 0 ? idLista : undefined}
          aria-activedescendant={mostrar && activo >= 0 ? idOpcion(activo) : undefined}
          onKeyDown={alPulsar}
          value={texto}
          maxLength={MAX_CONSULTA}
          onFocus={() => setAbierto(true)}
          onChange={(e) => {
            const v = e.target.value;
            setTexto(v);
            setAbierto(true);
            setActivo(-1);
            if (enBusqueda) navigate(destino(v.trim()), { replace: true });
          }}
          aria-label={grande ? undefined : TEXTO_BUSCADOR}
          placeholder={grande ? 'Ej. Bol Arrozal o 013870' : TEXTO_BUSCADOR}
          className={`w-full rounded-xl border border-borde bg-fondo text-sm outline-none transition placeholder:text-texto-suave focus:border-marca focus:bg-white focus:ring-4 focus:ring-marca/10 [&::-webkit-search-cancel-button]:hidden ${grande ? 'py-3.5 pl-12 pr-10 text-base' : 'py-2.5 pl-10 pr-9'}`}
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
        </div>
        {grande && (
          <div className="mt-2 flex gap-2">
            <select
              aria-label="Ámbito de la búsqueda"
              value={ambito}
              onChange={(e) => setAmbito(e.target.value === 'todas' ? 'todas' : AREAS.find((a) => a.id === e.target.value)?.id ?? 'todas')}
              className="h-11 min-w-0 flex-1 rounded-xl border border-borde bg-white px-3 text-sm outline-none focus:border-marca focus:ring-4 focus:ring-marca/10 sm:flex-none"
            >
              <option value="todas">Todo el catálogo</option>
              {AREAS.map((a) => (
                <option key={a.id} value={a.id}>{a.nombre}</option>
              ))}
            </select>
            <button type="submit" className="h-11 shrink-0 rounded-xl bg-marca px-6 text-sm font-bold text-white transition hover:bg-marca-oscuro">
              Buscar
            </button>
          </div>
        )}
      </form>
      {mostrar && (
        <div
          className={`aparecer absolute left-0 right-0 top-full z-40 mt-2 max-h-[min(32rem,calc(100vh-6rem))] overflow-y-auto overflow-x-hidden rounded-2xl border border-borde bg-white shadow-xl shadow-marca/10 ${grande ? '' : 'max-md:fixed max-md:inset-x-3 max-md:top-[68px] max-md:mt-0'}`}
        >
          {nOpciones === 0 ? (
            <div className="break-words px-4 py-5 text-sm text-texto-suave">
              Sin coincidencias para «<span className="font-medium text-texto">{texto.trim()}</span>». Pulsa Intro para ver opciones.
            </div>
          ) : (
            <>
              <div id={idLista} role="listbox" aria-label="Sugerencias">
                {nProv > 0 && (
                  <div role="group" aria-labelledby={`${idLista}-prov`}>
                    <div id={`${idLista}-prov`} className="bg-fondo px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-texto-suave">
                      Proveedores
                    </div>
                    {sugerencias.proveedores.map((p, i) => (
                      <div key={p.id} id={idOpcion(i)} role="option" aria-selected={activo === i}>
                        <Link to={rutaProveedor(p.id)} tabIndex={-1} onClick={alElegir} className={clasesOpcion(i)}>
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-borde bg-planta-soft text-marca">
                            <Store size={18} aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-texto">{p.nombre}</span>
                            <span className="block text-xs text-texto-suave">Ver su catálogo</span>
                          </span>
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
                {nArt > 0 && (
                  <div role="group" aria-labelledby={`${idLista}-art`}>
                    <div id={`${idLista}-art`} className="border-t border-borde bg-fondo px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-texto-suave">
                      Artículos
                    </div>
                    {sugerencias.articulos.map((p, j) => {
                      const i = nProv + j;
                      return (
                        <div key={p.id} id={idOpcion(i)} role="option" aria-selected={activo === i} className="border-b border-borde last:border-b-0">
                          <Link to={rutaProducto(p.id)} tabIndex={-1} onClick={alElegir} className={clasesOpcion(i)}>
                            <ImagenProducto ruta={p.imagenes[0]} alt="" className="h-11 w-11 shrink-0 rounded-lg border border-borde" />
                            <span className="min-w-0 flex-1">
                              <span className="line-clamp-2 break-words text-sm font-semibold leading-snug text-texto">{p.nombre}</span>
                              <span className="cifras block truncate text-xs text-texto-suave">
                                {proveedores[p.proveedorId]?.nombre} · Ref. {p.referencia}
                              </span>
                            </span>
                            <span className="cifras shrink-0 text-sm font-semibold text-texto">
                              {formatEuros(totalLinea(p.precioNeto, p.formato.unidades, 1))}
                            </span>
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div id={idOpcion(nProv + nArt)} role="option" aria-selected={activo === nProv + nArt}>
                  <Link
                    to={destino(texto.trim())}
                    tabIndex={-1}
                    onClick={alElegir}
                    className={`block border-t border-borde px-4 py-2.5 text-sm font-semibold text-marca hover:underline ${activo === nProv + nArt ? 'bg-planta-soft' : 'bg-fondo'}`}
                  >
                    Ver los {formatNumero(sugerencias.total)} resultados
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
