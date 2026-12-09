import { Camera, ImageOff, Sprout } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { DISPONIBLES_VIVERO, ROTULO_DATO_PORTAL } from '../../data/disponibles-vivero';
import { AREAS } from '../../domain/areas';
import { formatFecha, formatNumero } from '../../domain/fechas';
import { articulosSinFoto, fotosPorProveedor } from '../../domain/fotografias';
import { useDemo } from '../../store/demo';
import { useProductos, useProveedores } from '../../store/hooks';
import { AccionDemo } from '../../ui/AccionDemo';
import { Badge } from '../../ui/Badge';
import { Cabecera } from '../../ui/Cabecera';
import { ImagenProducto } from '../../ui/ImagenProducto';
import { NotaDemo } from '../../ui/NotaDemo';
import { Tarjeta } from '../../ui/Tarjeta';
import { useParamsUrl } from '../../ui/useParamsUrl';

const ARTICULOS_EN_REJILLA = 12;

function Barra({ porcentaje, etiqueta }: { porcentaje: number; etiqueta: string }) {
  return (
    <div role="progressbar" aria-label={etiqueta} aria-valuemin={0} aria-valuemax={100} aria-valuenow={porcentaje} className="h-2.5 w-full overflow-hidden rounded-full bg-fondo">
      <div className={`h-full rounded-full ${porcentaje >= 100 ? 'bg-exito' : porcentaje >= 90 ? 'bg-marca' : 'bg-aviso'}`} style={{ width: `${porcentaje}%` }} />
    </div>
  );
}

/** Fotografías: qué artículos de los catálogos y qué disponibles de vivero siguen sin foto. */
export function Fotografias() {
  const productos = useProductos();
  const proveedores = useProveedores();
  const extraidoEl = useDemo((s) => s.base?.extraidoEl ?? null);
  const filas = useMemo(() => fotosPorProveedor(productos, proveedores), [productos, proveedores]);
  const [params, cambiarParams] = useParamsUrl();
  // Un proveedor desconocido o ausente cae en el primero con fotos pendientes (o en el primero de la lista).
  const elegido = filas.find((f) => f.proveedorId === params.get('proveedor')) ?? filas[0];
  const sinFoto = useMemo(() => (elegido ? articulosSinFoto(productos, elegido.proveedorId, ARTICULOS_EN_REJILLA) : []), [productos, elegido]);
  const maxPendientes = Math.max(1, ...DISPONIBLES_VIVERO.map((d) => d.fotosPendientes));
  const nombreArea = (id: string) => AREAS.find((a) => a.id === id)?.nombre ?? id;

  return (
    <div className="space-y-8">
      <Cabecera
        titulo="Fotografías"
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Fotografías' }]}
        descripcion="Qué artículos todavía no tienen foto en los catálogos y en los disponibles de vivero. Sin foto, el socio ve el emblema de la marca."
        acciones={
          <AccionDemo implantacion="Se lanzaría la búsqueda de las fotos que faltan en las webs de los proveedores y se adjuntarían a cada artículo.">
            <Camera size={16} aria-hidden="true" /> Completar fotos que faltan
          </AccionDemo>
        }
      />

      <section aria-labelledby="t-fotos-catalogos" className="space-y-4">
        <h2 id="t-fotos-catalogos" className="text-xl text-marca-oscuro">Catálogos de proveedor</h2>
        <NotaDemo>
          Recuento derivado de los catálogos cargados en la demo{extraidoEl ? ` (extracción del portal del ${formatFecha(extraidoEl)})` : ''}; por eso puede no coincidir con las fotos pendientes por vivero de más abajo, que son de una fecha posterior.
        </NotaDemo>
        {filas.length === 0 ? (
          <p className="text-sm text-texto-suave">No hay catálogos cargados.</p>
        ) : (
          <>
            <ul aria-label="Fotos por proveedor" className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filas.map((f) => {
                const activo = f.proveedorId === elegido?.proveedorId;
                return (
                  <li key={f.proveedorId}>
                    <button
                      type="button"
                      data-testid="proveedor-fotos"
                      data-proveedor={f.proveedorId}
                      aria-pressed={activo}
                      onClick={() => cambiarParams({ proveedor: f.proveedorId })}
                      className={`flex h-full w-full flex-col gap-3 rounded-2xl border bg-superficie p-4 text-left shadow-ambiental transition hover:border-marca ${activo ? 'border-marca ring-2 ring-marca/20' : 'border-borde'}`}
                    >
                      <span className="flex items-start justify-between gap-2">
                        <span className="min-w-0 truncate font-semibold text-marca-oscuro">{f.nombre}</span>
                        <Badge tono={f.area === 'planta' ? 'exito' : 'neutro'}>{nombreArea(f.area)}</Badge>
                      </span>
                      <Barra porcentaje={f.porcentaje} etiqueta={`Artículos con foto de ${f.nombre}`} />
                      <span className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                        <span className="cifras text-texto-suave">
                          <strong className="text-texto">{formatNumero(f.conFoto)}</strong> con foto · <strong className={f.sinFoto > 0 ? 'text-aviso-texto' : 'text-texto'}>{formatNumero(f.sinFoto)}</strong> sin foto
                        </span>
                        <span className="cifras font-bold text-marca-oscuro">{f.porcentaje} %</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {elegido && (
              <Tarjeta aria-labelledby="t-sin-foto" data-testid="sin-foto" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 id="t-sin-foto" className="flex items-center gap-2 text-lg text-marca-oscuro">
                    <ImageOff size={18} aria-hidden="true" /> Sin foto en {elegido.nombre}
                  </h3>
                  <Link to={`/central/catalogos/${elegido.proveedorId}`} className="text-sm font-semibold text-marca hover:underline">Ver su catálogo</Link>
                </div>
                {sinFoto.length === 0 ? (
                  <p className="text-sm text-texto-suave">Todos los artículos de {elegido.nombre} tienen foto.</p>
                ) : (
                  <>
                    <ul aria-label={`Artículos sin foto de ${elegido.nombre}`} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                      {sinFoto.map((p) => (
                        <li key={p.id} data-testid="articulo-sin-foto" className="overflow-hidden rounded-xl border border-borde bg-white">
                          <ImagenProducto ruta={p.imagenes[0]} alt={p.nombre} className="aspect-square w-full" />
                          <div className="p-2.5">
                            <div className="line-clamp-2 text-xs font-semibold leading-snug text-texto">{p.nombre}</div>
                            <div className="cifras mt-1 text-[11px] text-texto-suave">{p.referencia}</div>
                          </div>
                        </li>
                      ))}
                    </ul>
                    <p className="cifras text-xs text-texto-suave">
                      Primeros {formatNumero(sinFoto.length)} de {formatNumero(elegido.sinFoto)} artículos sin foto.
                    </p>
                  </>
                )}
              </Tarjeta>
            )}
          </>
        )}
      </section>

      <section aria-labelledby="t-fotos-viveros" className="space-y-4">
        <h2 id="t-fotos-viveros" className="text-xl text-marca-oscuro">Disponibles de vivero</h2>
        <NotaDemo>Fotos pendientes por vivero: {ROTULO_DATO_PORTAL}. Se actualizan desde la pantalla de Disponibles.</NotaDemo>
        <ul aria-label="Fotos pendientes por vivero" className="divide-y divide-borde overflow-hidden rounded-2xl border border-borde bg-superficie shadow-ambiental">
          {DISPONIBLES_VIVERO.map((d) => (
            <li key={d.id} data-testid="vivero-fotos" data-origen={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 md:px-5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-planta-soft text-marca"><Sprout size={18} aria-hidden="true" /></span>
              <div className="min-w-0 flex-1 basis-40">
                <div className="truncate font-semibold text-marca-oscuro">{d.nombre}</div>
                <div className="text-xs text-texto-suave">{d.formato}</div>
              </div>
              <div className="flex min-w-0 flex-1 basis-48 items-center gap-3">
                <div aria-hidden="true" className="h-2.5 flex-1 overflow-hidden rounded-full bg-fondo">
                  <div className="h-full rounded-full bg-aviso" style={{ width: `${(d.fotosPendientes / maxPendientes) * 100}%` }} />
                </div>
                <span className="cifras w-24 shrink-0 text-right text-sm text-texto-suave">
                  {d.fotosPendientes === 0 ? 'Al día' : <><strong className="text-texto">{formatNumero(d.fotosPendientes)}</strong> pendientes</>}
                </span>
              </div>
            </li>
          ))}
        </ul>
        <Link to="/central/disponibles" className="inline-block text-sm font-semibold text-marca hover:underline">Ir a Disponibles de vivero</Link>
      </section>
    </div>
  );
}
