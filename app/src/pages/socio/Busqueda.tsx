import { SearchX, Store } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { buscar, buscarProveedores } from '../../domain/busqueda';
import { cantidadInicial } from '../../domain/cantidades';
import { versionVigente } from '../../domain/catalogo';
import { formatNumero } from '../../domain/fechas';
import type { Producto } from '../../domain/tipos';
import { useDemo } from '../../store/demo';
import { useFormatosEnPedido, useProductos, useProveedores } from '../../store/hooks';
import { Boton } from '../../ui/Boton';
import { Cabecera } from '../../ui/Cabecera';
import { TarjetaProducto } from '../../ui/TarjetaProducto';
import { useCantidades } from '../../ui/useCantidades';

const PAGINA = 24;
type Ambito = 'todas' | 'brico' | 'planta';
const AMBITOS: { id: Ambito; etiqueta: string }[] = [
  { id: 'todas', etiqueta: 'Todas' },
  { id: 'brico', etiqueta: 'Brico/Deco' },
  { id: 'planta', etiqueta: 'Planta Viva' },
];

export function Busqueda() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const ambitoParam = params.get('ambito');
  const ambito: Ambito = ambitoParam === 'brico' || ambitoParam === 'planta' ? ambitoParam : 'todas';
  const proveedorId = params.get('proveedor') ?? '';
  const qDiferido = useDeferredValue(q);

  const productos = useProductos();
  const proveedores = useProveedores();
  const catalogos = useDemo((s) => s.estado.catalogos);
  const anadir = useDemo((s) => s.anadirAlCarrito);
  const enPedido = useFormatosEnPedido();
  const { cantidades, fijar, olvidar } = useCantidades();
  const [mostrar, setMostrar] = useState({ clave: '', n: 0 });

  const resultados = useMemo(
    () => buscar(productos, qDiferido, proveedores, { ambito, proveedorId: proveedorId || null }),
    [productos, qDiferido, proveedores, ambito, proveedorId],
  );
  // Proveedores cuyo nombre casa con la consulta (con el mismo ámbito); no aplica si ya se filtra por uno.
  const proveedoresEncontrados = useMemo(
    () => (proveedorId ? [] : buscarProveedores(qDiferido, proveedores, { ambito })),
    [qDiferido, proveedores, ambito, proveedorId],
  );
  const textoAmbito = proveedorId
    ? (proveedores[proveedorId]?.nombre ?? 'el proveedor elegido')
    : ambito === 'todas'
      ? 'todo el catálogo'
      : (AMBITOS.find((a) => a.id === ambito)?.etiqueta ?? '');
  const clave = `${qDiferido}|${ambito}|${proveedorId}`;
  const visibles = mostrar.clave === clave ? mostrar.n : PAGINA;
  const listaProveedores = Object.values(proveedores).filter((p) => p.conArticulos && (ambito === 'todas' || p.vertical === ambito));
  const hayFiltros = ambito !== 'todas' || proveedorId !== '';

  const cambiar = (cambios: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(cambios)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    setParams(p, { replace: true });
  };
  const quitarFiltros = () => cambiar({ ambito: null, proveedor: null });
  const borrarBusqueda = () => cambiar({ q: null });
  /** La tarjeta no guarda su cantidad inicial: así solo cuenta como seleccionada la que se ha tocado. */
  const fijarTarjeta = (p: Producto, n: number) => (n === cantidadInicial(p, enPedido[p.id] ?? 0) ? olvidar(p.id) : fijar(p.id, n));

  return (
    <div>
      <Cabecera
        titulo={q.trim() ? `Resultados para «${q.trim()}»` : 'Buscar en el catálogo'}
        migas={[{ etiqueta: 'Inicio', to: '/socio' }, { etiqueta: 'Búsqueda' }]}
        descripcion="Busca por nombre, nombre botánico, referencia, EAN o proveedor."
      />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Ámbito" className="inline-flex rounded-xl border border-borde bg-white p-0.5">
          {AMBITOS.map((a) => (
            <button
              key={a.id}
              type="button"
              aria-pressed={ambito === a.id}
              onClick={() => cambiar({ ambito: a.id === 'todas' ? null : a.id, proveedor: null })}
              className={`h-9 rounded-lg px-3.5 text-sm font-semibold transition ${ambito === a.id ? 'bg-marca text-white' : 'text-texto-suave hover:bg-fondo'}`}
            >
              {a.etiqueta}
            </button>
          ))}
        </div>
        <select
          aria-label="Proveedor"
          value={proveedorId}
          onChange={(e) => cambiar({ proveedor: e.target.value || null })}
          className="h-10 rounded-xl border border-borde bg-white px-3 text-sm outline-none focus:border-marca focus:ring-4 focus:ring-marca/10"
        >
          <option value="">Todos los proveedores</option>
          {listaProveedores.map((p) => (
            <option key={p.id} value={p.id}>{p.nombre}</option>
          ))}
        </select>
        {hayFiltros && (
          <button type="button" onClick={quitarFiltros} className="h-10 rounded-xl px-3 text-sm font-semibold text-marca hover:bg-planta-soft">
            Quitar filtros
          </button>
        )}
        <p className="cifras ml-auto text-sm text-texto-suave" aria-live="polite">
          {formatNumero(resultados.length)} {resultados.length === 1 ? 'resultado' : 'resultados'}
        </p>
      </div>

      {proveedoresEncontrados.length > 0 && (
        <section aria-labelledby="t-proveedores" className="mb-6">
          <h2 id="t-proveedores" className="mb-2 text-base text-marca-oscuro">Proveedores</h2>
          <ul className="divide-y divide-borde overflow-hidden rounded-2xl border border-borde bg-superficie">
            {proveedoresEncontrados.map((p) => (
              <li key={p.id}>
                <Link to={`/socio/proveedor/${encodeURIComponent(p.id)}`} className="flex min-h-11 items-center gap-3 px-4 py-3 hover:bg-planta-soft">
                  <Store size={18} aria-hidden="true" className="shrink-0 text-marca" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-texto">{p.nombre}</span>
                  <span className="shrink-0 text-sm font-semibold text-marca">Ver catálogo</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {resultados.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-borde-fuerte bg-superficie px-6 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-planta-soft text-marca">
            <SearchX size={26} aria-hidden="true" />
          </span>
          <h2 className="break-words text-lg text-marca-oscuro">No hay resultados para “{q.trim()}” en {textoAmbito}.</h2>
          <p className="max-w-md text-sm text-texto-suave">
            Prueba con otro nombre, parte de la referencia o el EAN completo. Se ignoran mayúsculas y tildes.
          </p>
          {hayFiltros ? (
            <Boton variante="secundario" onClick={quitarFiltros}>Buscar en todo el catálogo</Boton>
          ) : (
            <Boton variante="secundario" onClick={borrarBusqueda}>Borrar búsqueda</Boton>
          )}
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {resultados.slice(0, visibles).map((p) => (
              <li key={p.id} className="aparecer">
                <TarjetaProducto
                  producto={p}
                  proveedorNombre={proveedores[p.proveedorId]?.nombre ?? ''}
                  version={versionVigente(catalogos, p.proveedorId)}
                  cantidad={cantidades[p.id] ?? cantidadInicial(p, enPedido[p.id] ?? 0)}
                  onCantidad={(n) => fijarTarjeta(p, n)}
                  onAnadir={(n) => anadir(p.id, n)}
                  enPedido={enPedido[p.id] ?? 0}
                />
              </li>
            ))}
          </ul>
          {resultados.length > visibles && (
            <div className="mt-6 flex flex-col items-center gap-2">
              <p className="cifras text-sm text-texto-suave">Mostrando {formatNumero(visibles)} de {formatNumero(resultados.length)}</p>
              <Boton variante="secundario" onClick={() => setMostrar({ clave, n: visibles + PAGINA })}>Mostrar más</Boton>
            </div>
          )}
        </>
      )}
    </div>
  );
}
