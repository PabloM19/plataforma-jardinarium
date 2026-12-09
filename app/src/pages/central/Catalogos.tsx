import { ArrowRight, Camera, FilePlus2, Library, Radio, Upload } from 'lucide-react';
import { Link } from 'react-router';
import { AREAS, areaDeProveedor, areaPorId, enAmbito } from '../../domain/areas';
import { formatFecha, formatFechaHora, formatNumero } from '../../domain/fechas';
import { etiquetaVersionCorta, recuentoPorProveedor, tarifaAntigua } from '../../domain/catalogo-vista';
import { useDemo } from '../../store/demo';
import { useProductos, useProveedores } from '../../store/hooks';
import { textoFueraDeDemo } from '../../data/mapa-portal';
import { Badge } from '../../ui/Badge';
import { Cabecera } from '../../ui/Cabecera';
import { clasesBoton } from '../../ui/Boton';
import { AvisoSimulado } from '../../ui/AvisoSimulado';
import { EtiquetaLote } from '../../ui/EtiquetaLote';
import { useAhora } from '../../ui/useAhora';
import { useParamsUrl } from '../../ui/useParamsUrl';
import { versionVigente } from '../../domain/catalogo';
import { loteEnCurso } from '../../domain/lote-simulado';

const COLUMNAS = 'xl:grid xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1.1fr)_130px_minmax(0,1.5fr)_150px] xl:items-center xl:gap-4';

/** Catálogos por proveedor: versión vigente, carga en curso y acceso a «Nueva carga». */
export function Catalogos() {
  const estado = useDemo((s) => s.estado);
  const todos = Object.values(useProveedores());
  // El filtro de área vive en la URL (`?area=`): sobrevive a ir a una carga y volver. Un valor desconocido es «Todas».
  const [params, cambiarParams] = useParamsUrl(['todas']);
  const ambito = areaPorId(params.get('area') ?? '')?.id ?? 'todas';
  const proveedores = todos.filter((p) => enAmbito(p, ambito));
  const productos = useProductos();
  const publicados = recuentoPorProveedor(productos);
  const enCurso = (id: string) => loteEnCurso(estado.lotes, id);
  const ahora = useAhora(estado.lotes.some((l) => l.estado === 'procesando'));
  const historial = estado.lotes.filter((l) => l.estado === 'publicado' || l.estado === 'descartado').slice().reverse();
  const nombre = (id: string) => todos.find((p) => p.id === id)?.nombre ?? id;

  return (
    <div className="space-y-6">
      <Cabecera
        titulo="Catálogos"
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Catálogos' }]}
        descripcion="El portal actual ya importa Excel de Brico y Deco y disponibles por vivero. Aquí se reúnen los originales, se revisan solo las excepciones y se publica una versión que el socio ve al momento."
        acciones={
          <>
          <Link to="/central/fotografias" className={clasesBoton('secundario')}>
            <Camera size={16} aria-hidden="true" /> Fotografías pendientes
          </Link>
          <Link to="/central/catalogos/nueva-carga" className={clasesBoton('primario', 'bg-central-oscuro hover:bg-marca-oscuro')}>
            <FilePlus2 size={16} aria-hidden="true" /> Nueva carga
          </Link>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Área" className="inline-flex rounded-xl border border-borde bg-white p-0.5">
          {[{ id: 'todas' as const, nombre: 'Todas' }, ...AREAS].map((a) => (
            <button
              key={a.id}
              type="button"
              aria-pressed={ambito === a.id}
              onClick={() => cambiarParams({ area: a.id })}
              className={`h-9 rounded-lg px-3.5 text-sm font-semibold transition ${ambito === a.id ? 'bg-central-oscuro text-white' : 'text-texto-suave hover:bg-fondo'}`}
            >
              {a.nombre}
            </button>
          ))}
        </div>
        <p className="cifras ml-auto text-sm text-texto-suave" aria-live="polite" data-testid="recuento-proveedores">
          {formatNumero(proveedores.length)} {proveedores.length === 1 ? 'proveedor' : 'proveedores'}
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-borde bg-superficie shadow-ambiental">
        <div aria-hidden="true" className={`hidden border-b border-borde bg-fondo px-5 py-3 text-xs font-semibold uppercase tracking-wide text-texto-suave ${COLUMNAS}`}>
          <span>Proveedor</span>
          <span>Tarifa vigente</span>
          <span className="text-right">Artículos</span>
          <span>Carga en curso</span>
          <span />
        </div>
        <ul aria-label="Proveedores" className="divide-y divide-borde">
          {proveedores.map((p) => {
            const lote = enCurso(p.id);
            const version = versionVigente(estado.catalogos, p.id);
            return (
              <li key={p.id} data-testid="fila-proveedor" data-proveedor={p.id} className={`px-4 py-4 md:px-5 ${COLUMNAS}`}>
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-borde bg-white p-1">
                    {p.logo ? <img src={`/${p.logo}`} alt="" loading="lazy" className="max-h-full max-w-full object-contain" /> : <Library size={20} aria-hidden="true" className="text-texto-suave" />}
                  </span>
                  <div className="min-w-0">
                    {p.conArticulos ? (
                      <Link to={`/central/catalogos/${p.id}`} className="block truncate text-sm font-semibold text-marca-oscuro hover:underline">{p.nombre}</Link>
                    ) : (
                      <span className="block truncate text-sm font-semibold text-texto">{p.nombre}</span>
                    )}
                    <Badge tono={areaDeProveedor(p).id === 'planta' ? 'exito' : 'neutro'}>{areaDeProveedor(p).nombre}</Badge>
                  </div>
                </div>
                <div className="mt-3 text-sm xl:mt-0">
                  {p.conArticulos ? (
                    <>
                      <div className="font-semibold text-texto">{etiquetaVersionCorta(version)}</div>
                      <div className="cifras text-xs text-texto-suave">{version?.publicadaEl ? `Desde ${formatFecha(version.publicadaEl)}` : 'Fecha no registrada'}</div>
                      {tarifaAntigua(version, ahora).desactualizada && <div className="mt-1"><Badge tono="aviso">Tarifa desactualizada</Badge></div>}
                    </>
                  ) : (
                    <span className="text-texto-suave">Sin catálogo vigente en la demo</span>
                  )}
                </div>
                <div className="cifras whitespace-nowrap text-sm text-texto xl:text-right">{p.conArticulos ? `${formatNumero(publicados[p.id] ?? 0)} artículos` : '—'}</div>
                <div className="mt-2 xl:mt-0">
                  {lote ? (
                    <Link to={`/central/lotes/${lote.id}`} className="inline-block" aria-label={`Abrir la carga en curso de ${p.nombre}`}>
                      <EtiquetaLote lote={lote} ahora={ahora} />
                    </Link>
                  ) : (
                    <span className="text-xs text-texto-suave">{p.conArticulos ? 'Ninguna' : '—'}</span>
                  )}
                </div>
                <div className="mt-3 flex xl:mt-0 xl:justify-end">
                  {!p.conArticulos ? null : lote ? (
                    <Link to={`/central/lotes/${lote.id}`} className={clasesBoton('secundario', 'px-3 py-1.5 text-xs')}>
                      <Radio size={14} aria-hidden="true" /> Continuar<span className="sr-only"> la carga de {p.nombre}</span>
                    </Link>
                  ) : (
                    <Link to={`/central/catalogos/nueva-carga?proveedor=${p.id}`} className={clasesBoton('secundario', 'px-3 py-1.5 text-xs')}>
                      <Upload size={14} aria-hidden="true" /> Nueva carga<span className="sr-only"> para {p.nombre}</span>
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {historial.length > 0 && (
        <section aria-labelledby="t-historial-cargas" className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
          <h2 id="t-historial-cargas" className="mb-3 text-lg text-marca-oscuro">Cargas anteriores</h2>
          <ul className="divide-y divide-borde">
            {historial.map((l) => (
              <li key={l.id}>
                <Link to={`/central/lotes/${l.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-fondo/70 sm:px-2">
                  <span className="min-w-0 flex-1 basis-48 truncate text-sm font-semibold text-texto">{nombre(l.proveedorId)}</span>
                  <span className="cifras text-xs text-texto-suave">{formatFechaHora(l.creadoEl)} · {l.creadoPor}</span>
                  <EtiquetaLote lote={l} ahora={ahora} />
                  <ArrowRight size={14} aria-hidden="true" className="text-texto-suave" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-sm text-texto-suave" data-testid="fuera-de-demo">
        {textoFueraDeDemo()}
      </p>

      <AvisoSimulado />
    </div>
  );
}
