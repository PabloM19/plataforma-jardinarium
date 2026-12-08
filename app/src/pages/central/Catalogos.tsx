import { ArrowRight, FilePlus2, Library, Radio, Upload } from 'lucide-react';
import { Link } from 'react-router';
import { formatFecha, formatFechaHora, formatNumero } from '../../domain/fechas';
import { etiquetaVersionCorta, recuentoPorProveedor, tarifaAntigua } from '../../domain/catalogo-vista';
import { useDemo } from '../../store/demo';
import { useProductos, useProveedores } from '../../store/hooks';
import { Badge } from '../../ui/Badge';
import { Cabecera } from '../../ui/Cabecera';
import { clasesBoton } from '../../ui/Boton';
import { AvisoSimulado } from '../../ui/AvisoSimulado';
import { EtiquetaLote } from '../../ui/EtiquetaLote';
import { useAhora } from '../../ui/useAhora';
import { versionVigente } from '../../domain/catalogo';
import { loteEnCurso } from '../../domain/lote-simulado';

const COLUMNAS = 'xl:grid xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1.1fr)_130px_minmax(0,1.5fr)_150px] xl:items-center xl:gap-4';

/** Catálogos por proveedor: versión vigente, carga en curso y acceso a «Nueva carga». */
export function Catalogos() {
  const estado = useDemo((s) => s.estado);
  const proveedores = Object.values(useProveedores());
  const productos = useProductos();
  const publicados = recuentoPorProveedor(productos);
  const enCurso = (id: string) => loteEnCurso(estado.lotes, id);
  const ahora = useAhora(estado.lotes.some((l) => l.estado === 'procesando'));
  const historial = estado.lotes.filter((l) => l.estado === 'publicado' || l.estado === 'descartado').slice().reverse();
  const nombre = (id: string) => proveedores.find((p) => p.id === id)?.nombre ?? id;

  return (
    <div className="space-y-6">
      <Cabecera
        titulo="Catálogos"
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Catálogos' }]}
        descripcion="Tarifas vigentes por proveedor y cargas en curso. Sube un documento y Central lo revisa en lugar de teclearlo."
        acciones={
          <Link to="/central/catalogos/nueva-carga" className={clasesBoton('primario', 'bg-central-oscuro hover:bg-marca-oscuro')}>
            <FilePlus2 size={16} aria-hidden="true" /> Nueva carga
          </Link>
        }
      />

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
                    <Badge tono={p.vertical === 'brico' ? 'neutro' : 'exito'}>{p.vertical === 'brico' ? 'Brico/Deco' : 'Planta Viva'}</Badge>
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

      <AvisoSimulado />
    </div>
  );
}
