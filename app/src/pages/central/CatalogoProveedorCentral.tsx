import { FilePlus2, Info, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { versionVigente } from '../../domain/catalogo';
import { etiquetaVersion, textoCondiciones, textoResumenVersion } from '../../domain/catalogo-vista';
import { formatEuros, formatPrecio, totalLinea } from '../../domain/dinero';
import { formatFecha, formatFechaHora, formatNumero } from '../../domain/fechas';
import { loteEnCurso as loteEnCursoDe } from '../../domain/lote-simulado';
import { normalizarTexto as normalizar } from '../../domain/busqueda';
import { badgesProducto } from '../../domain/selectores';
import { useDemo } from '../../store/demo';
import { useProductos, useProveedores } from '../../store/hooks';
import { Badge } from '../../ui/Badge';
import { AvisoSimulado } from '../../ui/AvisoSimulado';
import { Boton, clasesBoton } from '../../ui/Boton';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { ImagenProducto } from '../../ui/ImagenProducto';
import { Tabla } from '../../ui/Tabla';

const POR_PAGINA = 25;

/** Catálogo vigente de un proveedor (vista de Central) e historial de versiones. */
export function CatalogoProveedorCentral() {
  const { proveedorId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const proveedor = useProveedores()[proveedorId];
  const productos = useProductos();
  const catalogo = useDemo((s) => s.estado.catalogos[proveedorId]);
  const version = useDemo((s) => versionVigente(s.estado.catalogos, proveedorId));
  const loteEnCurso = useDemo((s) => loteEnCursoDe(s.estado.lotes, proveedorId));
  const lotes = useDemo((s) => s.estado.lotes);
  const [texto, setTexto] = useState('');
  const [pagina, setPagina] = useState(0);
  const pestana = params.get('pestana') === 'historial' ? 'historial' : 'vigente';

  const filas = useMemo(() => {
    const q = normalizar(texto);
    return Object.values(productos)
      .filter((p) => p.proveedorId === proveedorId && p.publicado && (!q || normalizar(`${p.nombre} ${p.referencia} ${p.ean ?? ''}`).includes(q)))
      .map((p) => ({ p, marcas: badgesProducto(p, version) }))
      .sort((a, b) => b.marcas.length - a.marcas.length || a.p.nombre.localeCompare(b.p.nombre, 'es'));
  }, [productos, proveedorId, texto, version]);

  if (!proveedor || !catalogo) {
    return (
      <div>
        <Cabecera titulo="Catálogo no disponible" migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Catálogos', to: '/central/catalogos' }, { etiqueta: 'Proveedor' }]} />
        <EstadoVacio titulo="Sin catálogo vigente en la demo" descripcion="Este proveedor aparece en el directorio, pero no tiene artículos cargados." accion={<Link to="/central/catalogos" className="font-semibold text-marca underline">Volver a catálogos</Link>} />
      </div>
    );
  }
  const cond = textoCondiciones(proveedor);
  const paginas = Math.max(1, Math.ceil(filas.length / POR_PAGINA));
  const pag = Math.min(pagina, paginas - 1);
  const cambiarPestana = (p: 'vigente' | 'historial') => setParams(p === 'vigente' ? {} : { pestana: p }, { replace: true });
  const historial = [...catalogo.versiones].reverse();

  return (
    <div className="space-y-6">
      <Cabecera
        titulo={proveedor.nombre}
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Catálogos', to: '/central/catalogos' }, { etiqueta: proveedor.nombre }]}
        descripcion={<span data-testid="version-vigente">{etiquetaVersion(version)}</span>}
        acciones={
          loteEnCurso ? (
            <Link to={`/central/lotes/${loteEnCurso.id}`} className={clasesBoton('secundario')}>Continuar la carga en curso</Link>
          ) : (
            <Link to={`/central/catalogos/nueva-carga?proveedor=${proveedor.id}`} className={clasesBoton('primario', 'bg-central-oscuro hover:bg-marca-oscuro')}>
              <FilePlus2 size={16} aria-hidden="true" /> Nueva carga
            </Link>
          )
        }
      />

      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
        <div role="tablist" aria-label="Vista del catálogo" className="inline-flex h-fit w-fit rounded-xl border border-borde bg-superficie p-1 shadow-ambiental">
          {(
            [
              ['vigente', 'Catálogo vigente'],
              ['historial', 'Historial de versiones'],
            ] as const
          ).map(([id, etiqueta]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={pestana === id}
              onClick={() => cambiarPestana(id)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${pestana === id ? 'bg-central-oscuro text-white' : 'text-texto-suave hover:bg-fondo'}`}
            >
              {etiqueta}
            </button>
          ))}
        </div>
        <div className="max-w-sm rounded-xl bg-central-soft px-4 py-3 text-xs text-central">
          <div className="mb-0.5 flex items-center gap-1 font-bold uppercase tracking-wide text-central-oscuro">
            <Info size={12} aria-hidden="true" /> Condiciones internas (simuladas)
          </div>
          <div className="cifras">{cond.pedidoMinimo} · {cond.porte}</div>
          <p className="mt-1 text-texto-suave">Condiciones de demo: se validarán con Jardinarium el 10/12.</p>
        </div>
        </div>

        {pestana === 'vigente' ? (
          <section aria-label="Catálogo vigente" className="min-w-0 space-y-3">
            <label className="relative block max-w-md">
              <span className="sr-only">Buscar en el catálogo</span>
              <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-texto-suave" />
              <input
                type="search"
                value={texto}
                onChange={(e) => {
                  setTexto(e.target.value);
                  setPagina(0);
                }}
                placeholder="Nombre, referencia o EAN"
                className="h-10 w-full rounded-xl border border-borde bg-superficie pl-9 pr-3 text-sm outline-none focus:border-marca focus:ring-4 focus:ring-marca/10"
              />
            </label>
            {filas.length === 0 ? (
              <EstadoVacio titulo="Sin resultados" descripcion="Prueba con otro término." />
            ) : (
              <>
                <Tabla aria-label="Catálogo vigente">
                  <thead className="bg-fondo text-xs uppercase tracking-wide text-texto-suave">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Artículo</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Formato</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">Precio socio (sin IVA)</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Marcas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borde">
                    {filas.slice(pag * POR_PAGINA, (pag + 1) * POR_PAGINA).map(({ p, marcas }) => (
                      <tr key={p.id} data-testid="fila-catalogo" data-producto={p.id}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <ImagenProducto ruta={p.imagenes[0]} alt="" className="h-10 w-10 shrink-0 rounded-lg border border-borde" />
                            <div className="min-w-0">
                              <div className="max-w-[34ch] truncate font-semibold text-texto">{p.nombre}</div>
                              <div className="cifras text-xs text-texto-suave">{p.referencia}</div>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-texto-suave">{p.formato.etiqueta}</td>
                        <td className="cifras whitespace-nowrap px-4 py-3 text-right">
                          <div className="font-bold text-texto">{formatEuros(totalLinea(p.precioNeto, p.formato.unidades, 1))}</div>
                          <div className="text-xs text-texto-suave">{formatPrecio(p.precioNeto)} / ud</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {marcas.includes('novedad') && <Badge tono="lima">Novedad</Badge>}
                            {marcas.includes('nuevo_precio') && <Badge tono="info">Nuevo precio</Badge>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Tabla>
                <nav aria-label="Paginación del catálogo" className="flex items-center justify-between text-sm text-texto-suave">
                  <span className="cifras">{pag * POR_PAGINA + 1}–{Math.min(filas.length, (pag + 1) * POR_PAGINA)} de {formatNumero(filas.length)}</span>
                  <span className="flex gap-2">
                    <Boton variante="secundario" disabled={pag === 0} onClick={() => setPagina(pag - 1)}>Anterior</Boton>
                    <Boton variante="secundario" disabled={pag >= paginas - 1} onClick={() => setPagina(pag + 1)}>Siguiente</Boton>
                  </span>
                </nav>
              </>
            )}
          </section>
        ) : (
          <section aria-label="Historial de versiones" className="min-w-0">
            <ol data-testid="historial-versiones" className="relative space-y-4 border-l-2 border-oro/50 pl-6">
              {historial.map((v, i) => {
                const lote = lotes.find((l) => l.id === v.loteId);
                return (
                  <li key={v.numero} data-testid="version" data-numero={v.numero} className="relative rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
                    <span aria-hidden="true" className={`absolute -left-[33px] top-6 h-4 w-4 rounded-full border-2 border-white ${i === 0 ? 'bg-oro ring-4 ring-oro/30' : 'bg-borde-fuerte'}`} />
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h3 className="font-sans text-base font-bold text-marca-oscuro">v{v.numero}</h3>
                      {i === 0 && <Badge tono="exito">Vigente</Badge>}
                      <span className="cifras text-sm text-texto-suave">{v.publicadaEl ? (v.publicadaEl.length > 10 ? formatFechaHora(v.publicadaEl) : formatFecha(v.publicadaEl)) : 'Fecha no registrada'}</span>
                      <span className="text-sm text-texto-suave">· {v.publicadaPor}</span>
                    </div>
                    <p className="cifras mt-2 text-sm text-texto">
                      {v.loteId ? textoResumenVersion(v.resumen) : 'Catálogo de partida tomado del portal.'}
                    </p>
                    {lote && (
                      <Link to={`/central/lotes/${lote.id}`} className="mt-2 inline-block text-sm font-semibold text-marca hover:underline">
                        Ver la ficha de la versión
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        )}
      </div>
      <AvisoSimulado />
    </div>
  );
}
