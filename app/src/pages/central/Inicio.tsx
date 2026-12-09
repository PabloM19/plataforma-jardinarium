import { ArrowRight, ChevronDown, FilePlus2, Inbox, Layers, Leaf, Library, Megaphone, Package, Sofa, Sprout, Truck, Users, Wallet, type LucideIcon } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import { gardenPorId } from '../../data/escenario-demo';
import { MAPA_PORTAL, rutaSinConsulta } from '../../data/mapa-portal';
import { estadoAreasCentral } from '../../domain/areas-central';
import { actividadReciente, indicadores } from '../../domain/cuadro-mando';
import { formatFecha, formatNumero } from '../../domain/fechas';
import { contadoresCentral, solicitudesCentral, tarifasPorRevisar } from '../../domain/selectores';
import { filasVigencia, resumenVigencia } from '../../domain/vigencia';
import { useDemo } from '../../store/demo';
import { useProveedores } from '../../store/hooks';
import { clasesBoton } from '../../ui/Boton';
import { Cabecera } from '../../ui/Cabecera';
import { EtiquetaLote } from '../../ui/EtiquetaLote';
import { Importe } from '../../ui/Importe';
import { Indicador } from '../../ui/Indicador';
import { ListaActividad } from '../../ui/ListaActividad';
import { useAhora } from '../../ui/useAhora';

/** Solicitudes y tarifas que se citan en una línea dentro de «Por hacer hoy». */
const MAX_CITADAS = 2;
const MAX_ACTIVIDAD = 5;

function Seccion({ id, titulo, acceso, children }: { id: string; titulo: string; acceso?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={id} className="text-lg text-marca-oscuro">{titulo}</h2>
        {acceso}
      </div>
      {children}
    </section>
  );
}

const enlaceSuave = 'inline-flex items-center gap-1 text-sm font-semibold text-marca hover:underline';

/** Una tarea pendiente: número grande, título con su contexto y los botones. */
function FilaPorHacer({ icono: Icono, titulo, id, numero, contexto, botones }: { icono: LucideIcon; titulo: string; id: string; numero: ReactNode; contexto: ReactNode; botones: ReactNode }) {
  return (
    <li>
      <article aria-labelledby={id} className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-4 md:px-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-central-soft text-central">
          <Icono size={22} aria-hidden="true" />
        </span>
        <span className="cifras w-14 shrink-0 text-center text-4xl font-bold leading-none text-marca-oscuro">{numero}</span>
        <div className="min-w-0 flex-1 basis-60">
          <h3 id={id} className="text-base text-marca-oscuro">{titulo}</h3>
          <div className="mt-0.5 text-sm text-texto-suave">{contexto}</div>
        </div>
        <div className="flex flex-wrap gap-2">{botones}</div>
      </article>
    </li>
  );
}

const Tranquilo = ({ children = 'Nada pendiente.' }: { children?: ReactNode }) => <p>{children}</p>;

/** Inicio de Central: el panel de un vistazo (cifras clave, por hacer hoy, áreas y última actividad). */
export function InicioCentral() {
  const estado = useDemo((s) => s.estado);
  const proveedores = useProveedores();
  const c = contadoresCentral(estado);
  const ind = useMemo(() => indicadores(estado, proveedores), [estado, proveedores]);
  const porTramitar = solicitudesCentral(estado, { estado: 'pendientes' });
  // Las más antiguas primero: las que llevan más tiempo esperando.
  const masAntiguas = [...porTramitar].sort((a, b) => a.creadaEl.localeCompare(b.creadaEl) || a.numero.localeCompare(b.numero)).slice(0, MAX_CITADAS);
  const tarifas = tarifasPorRevisar(estado, proveedores);
  const ahora = useAhora(estado.lotes.some((l) => l.estado === 'procesando'));
  const vigencia = resumenVigencia(filasVigencia(estado, ahora));
  const disponiblesAvisados = vigencia.vencenPronto + vigencia.fueraDePlazo;
  const areas = estadoAreasCentral(estado, proveedores, ahora);
  const actividad = useMemo(() => actividadReciente(estado, proveedores, MAX_ACTIVIDAD), [estado, proveedores]);

  const tarjetasAreas: { id: string; nombre: string; icono: LucideIcon; to: string; linea: string; oscura?: boolean }[] = [
    {
      id: 'brico',
      nombre: 'Brico',
      icono: Package,
      to: '/central/catalogos?area=brico',
      linea: `${formatNumero(areas.brico.proveedores)} ${areas.brico.proveedores === 1 ? 'proveedor' : 'proveedores'} · ${areas.brico.tarifaMasRecienteEl ? `tarifa del ${formatFecha(areas.brico.tarifaMasRecienteEl)}` : 'sin fecha de tarifa'}`,
    },
    {
      id: 'deco',
      nombre: 'Deco',
      icono: Sofa,
      to: '/central/catalogos?area=deco',
      linea: `${formatNumero(areas.deco.proveedores)} ${areas.deco.proveedores === 1 ? 'proveedor' : 'proveedores'} · ${areas.deco.tarifaMasRecienteEl ? `tarifa del ${formatFecha(areas.deco.tarifaMasRecienteEl)}` : 'sin fecha de tarifa'}`,
    },
    {
      id: 'planta',
      nombre: 'Planta Viva',
      icono: Leaf,
      to: '/central/disponibles',
      linea: `${formatNumero(areas.planta.viveros)} viveros · ${
        disponiblesAvisados === 0
          ? 'todos al día'
          : [
              areas.planta.vencenPronto > 0 && `${formatNumero(areas.planta.vencenPronto)} ${areas.planta.vencenPronto === 1 ? 'vence' : 'vencen'} pronto`,
              areas.planta.fueraDePlazo > 0 && `${formatNumero(areas.planta.fueraDePlazo)} fuera de plazo`,
            ].filter(Boolean).join(' · ')
      }`,
    },
    {
      id: 'campanas',
      nombre: 'Campañas',
      icono: Megaphone,
      to: '/central/pedidos-campana',
      oscura: true,
      linea: `${formatNumero(areas.campanas.campanas)} campañas · ${formatNumero(areas.campanas.pedidos)} ${areas.campanas.pedidos === 1 ? 'pedido de campaña' : 'pedidos de campaña'}`,
    },
  ];

  return (
    <div className="space-y-8">
      <Cabecera titulo="Inicio de Central" descripcion="Cómo va la red y lo que espera una decisión hoy." />

      <Seccion
        id="t-cifras"
        titulo="Cifras clave"
        acceso={
          <Link to="/central/cuadro-mando" data-testid="acceso-cuadro-mando" className={enlaceSuave}>
            Ver cuadro de mando <ArrowRight size={14} aria-hidden="true" />
          </Link>
        }
      >
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <Indicador oscuro className="col-span-2 sm:col-span-1" icono={Wallet} titulo="Importe a proveedores" testid="inicio-kpi-importe"><Importe cent={ind.proveedores.importe} /></Indicador>
          <Indicador icono={Truck} titulo="Pedidos cursados" testid="inicio-kpi-pedidos">{formatNumero(ind.proveedores.pedidos)}</Indicador>
          <Indicador icono={Users} titulo="Socios compradores" testid="inicio-kpi-socios">{formatNumero(ind.proveedores.socios)}</Indicador>
          <Indicador className="col-span-2 sm:col-span-1" icono={Layers} titulo="Pedidos de campaña" testid="inicio-kpi-pedidos-campana">{formatNumero(ind.campanas.pedidos)}</Indicador>
        </div>
      </Seccion>

      <Seccion id="t-por-hacer" titulo="Por hacer hoy">
        <ul className="divide-y divide-borde overflow-hidden rounded-2xl border border-borde bg-superficie shadow-ambiental">
          <FilaPorHacer
            icono={Inbox}
            id="t-por-tramitar"
            titulo="Solicitudes por tramitar"
            numero={
              <Link
                to="/central/solicitudes?estado=pendientes"
                aria-label={`${c.solicitudesPendientes} ${c.solicitudesPendientes === 1 ? 'solicitud por tramitar' : 'solicitudes por tramitar'}`}
                data-testid="contador-solicitudes"
                className="hover:underline"
              >
                {c.solicitudesPendientes}
              </Link>
            }
            contexto={
              masAntiguas.length === 0 ? (
                <Tranquilo />
              ) : (
                <ul aria-label="Solicitudes por tramitar" className="space-y-0.5">
                  {masAntiguas.map((x) => (
                    <li key={x.id} className="min-w-0">
                      <Link to={`/central/solicitudes/${x.id}`} className="block truncate hover:text-marca-oscuro hover:underline">
                        <span className="cifras font-semibold text-texto">{x.numero}</span> · {gardenPorId(x.gardenId)?.nombre} · <span className="cifras">{formatFecha(x.creadaEl)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )
            }
            botones={
              <Link to="/central/solicitudes" className={clasesBoton('primario')}>
                Abrir la bandeja <ArrowRight size={16} aria-hidden="true" />
              </Link>
            }
          />
          <FilaPorHacer
            icono={Library}
            id="t-por-revisar"
            titulo="Tarifas por revisar"
            numero={<span data-testid="contador-catalogos">{c.lotesPorRevisar}</span>}
            contexto={
              tarifas.length === 0 ? (
                <Tranquilo>Nada pendiente. Sube un documento y revisa solo lo dudoso.</Tranquilo>
              ) : (
                <ul aria-label="Tarifas por revisar" className="space-y-1">
                  {tarifas.slice(0, MAX_CITADAS).map(({ lote, proveedorNombre }) => (
                    <li key={lote.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <Link to={`/central/lotes/${encodeURIComponent(lote.id)}`} className="font-semibold text-texto hover:underline">{proveedorNombre}</Link>
                      <EtiquetaLote lote={lote} ahora={ahora} />
                    </li>
                  ))}
                </ul>
              )
            }
            botones={
              <>
                <Link to="/central/catalogos/nueva-carga" className={clasesBoton('primario', 'bg-central-oscuro hover:bg-marca-oscuro')}>
                  <FilePlus2 size={16} aria-hidden="true" /> Nueva carga
                </Link>
                <Link to="/central/catalogos" className={clasesBoton('secundario')}>
                  Abrir catálogos <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </>
            }
          />
          <FilaPorHacer
            icono={Sprout}
            id="t-disponibles"
            titulo="Disponibles que vencen"
            numero={<span data-testid="contador-disponibles">{disponiblesAvisados}</span>}
            contexto={
              disponiblesAvisados === 0 ? (
                <Tranquilo />
              ) : (
                <p>
                  {[
                    vigencia.vencenPronto > 0 && `${formatNumero(vigencia.vencenPronto)} ${vigencia.vencenPronto === 1 ? 'vence' : 'vencen'} pronto`,
                    vigencia.fueraDePlazo > 0 && `${formatNumero(vigencia.fueraDePlazo)} fuera de plazo`,
                  ].filter(Boolean).join(' · ')}
                </p>
              )
            }
            botones={
              <Link to="/central/disponibles" className={clasesBoton(disponiblesAvisados > 0 ? 'primario' : 'secundario')}>
                Ver disponibles <ArrowRight size={16} aria-hidden="true" />
              </Link>
            }
          />
        </ul>
      </Seccion>

      <Seccion id="t-areas" titulo="Áreas">
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tarjetasAreas.map((a) => {
            const Icono = a.icono;
            return (
              <li key={a.id}>
                <Link
                  to={a.to}
                  data-testid={`area-${a.id}`}
                  className="group flex h-full flex-col gap-3 rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-marca/10"
                >
                  <span className={`grid h-11 w-11 place-items-center rounded-xl ${a.oscura ? 'bg-marca-oscuro text-lima' : 'bg-planta-soft text-marca'}`}>
                    <Icono size={22} aria-hidden="true" />
                  </span>
                  <span className="font-marca text-lg font-bold text-marca-oscuro">{a.nombre}</span>
                  <span className="text-sm text-texto-suave">{a.linea}</span>
                  <span className="mt-auto inline-flex items-center gap-1 pt-1 text-sm font-semibold text-marca">
                    Gestionar <ArrowRight size={14} aria-hidden="true" className="transition group-hover:translate-x-1" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Seccion>

      <Seccion
        id="t-actividad"
        titulo="Última actividad"
        acceso={
          <Link to="/central/cuadro-mando?pestana=actividad" className={enlaceSuave}>
            Ver toda la actividad <ArrowRight size={14} aria-hidden="true" />
          </Link>
        }
      >
        <div className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental md:p-6">
          {actividad.length === 0 ? (
            <p className="text-sm text-texto-suave">Aquí verás solicitudes, pedidos y actualizaciones según ocurran.</p>
          ) : (
            <ListaActividad eventos={actividad} />
          )}
        </div>
      </Seccion>

      {estado.modo === 'guiado' && (
        <details data-testid="mapa-portal" className="group rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-base font-semibold text-marca-oscuro [&::-webkit-details-marker]:hidden">
            Dónde está cada pantalla del portal actual
            <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-texto-suave transition-transform group-open:rotate-180" />
          </summary>
          <ul className="mt-4 grid gap-x-8 gap-y-2 text-sm md:grid-cols-2">
            {MAPA_PORTAL.map((x) => (
              <li key={x.id} data-testid="pantalla-portal" className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-texto">{x.nombre}</span>
                {x.ruta && x.perfil === 'central' ? (
                  <Link to={x.ruta} className="font-semibold text-marca hover:underline">
                    Abrir en la demo
                  </Link>
                ) : x.ruta ? (
                  <span className="cifras text-xs text-texto-suave">Perfil de socio · {rutaSinConsulta(x.ruta)}</span>
                ) : (
                  <span className="text-xs text-texto-suave">{x.fuera ? 'Fuera de esta demo' : 'Aún no está en la demo'}</span>
                )}
                {x.motivo && <span className="basis-full text-xs text-texto-suave">{x.motivo}</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
