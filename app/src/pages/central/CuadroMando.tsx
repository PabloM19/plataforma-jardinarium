import { ArrowRight, Download, FileText, Inbox, Layers, Megaphone, PackageCheck, Sprout, Truck, Users, Wallet, type LucideIcon } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  actividadReciente,
  comprasPorSocio,
  distribucionActividad,
  etiquetaMes,
  evolucionMensual,
  importePorProveedor,
  indicadores,
  pedidosDelCuadro,
  resumenPorCampana,
  type TipoActividad,
} from '../../domain/cuadro-mando';
import { formatFechaHora, formatNumero } from '../../domain/fechas';
import { useDemo } from '../../store/demo';
import { useProveedores } from '../../store/hooks';
import { AccionDemo } from '../../ui/AccionDemo';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { Importe } from '../../ui/Importe';
import { Anillo, BarrasApiladas, BarrasHorizontales, Leyenda, type Porcion, type Serie } from '../../ui/graficos';
import { Tabla } from '../../ui/Tabla';
import { useParamsUrl } from '../../ui/useParamsUrl';

const PESTANAS = [
  { id: 'resumen', nombre: 'Resumen' },
  { id: 'socios', nombre: 'Socios' },
  { id: 'proveedores', nombre: 'Proveedores' },
  { id: 'campanas', nombre: 'Campañas' },
  { id: 'actividad', nombre: 'Actividad' },
] as const;
type Pestana = (typeof PESTANAS)[number]['id'];

/** Un color por actividad: los mismos en la barra apilada y en el anillo. */
const SERIES: Serie[] = [
  { id: 'brico', nombre: 'Brico', color: 'var(--color-brico)' },
  { id: 'deco', nombre: 'Deco', color: 'var(--color-oro)' },
  { id: 'planta', nombre: 'Planta viva', color: 'var(--color-marca)' },
];

const ICONO_ACTIVIDAD: Record<TipoActividad, LucideIcon> = {
  solicitud: Inbox,
  tramitada: PackageCheck,
  'pedido-proveedor': Truck,
  'pedido-campana': Megaphone,
  disponible: Sprout,
};

function Panel({ titulo, nota, children, testid }: { titulo: string; nota?: ReactNode; children: ReactNode; testid?: string }) {
  return (
    <section aria-label={titulo} data-testid={testid} className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental md:p-6">
      <h2 className="text-lg text-marca-oscuro">{titulo}</h2>
      {nota && <div className="mt-0.5 text-sm text-texto-suave">{nota}</div>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Indicador({ icono: Icono, titulo, children, pie, oscuro = false, testid }: { icono: LucideIcon; titulo: string; children: ReactNode; pie?: ReactNode; oscuro?: boolean; testid: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl border p-5 shadow-ambiental ${oscuro ? 'border-transparent bg-gradient-to-br from-marca-oscuro to-marca text-white' : 'border-borde bg-superficie'}`}>
      <span aria-hidden="true" className={`absolute -right-5 -top-5 h-24 w-24 rounded-full ${oscuro ? 'bg-lima/20' : 'bg-planta-soft'}`} />
      <div className={`relative flex items-center gap-2 text-sm font-medium ${oscuro ? 'text-white/80' : 'text-texto-suave'}`}>
        <Icono size={16} aria-hidden="true" /> {titulo}
      </div>
      <div data-testid={testid} className={`cifras relative mt-2 whitespace-nowrap text-3xl font-bold leading-none md:text-4xl ${oscuro ? 'text-white' : 'text-marca-oscuro'}`}>{children}</div>
      {pie && <div className={`relative mt-2 text-xs ${oscuro ? 'text-white/75' : 'text-texto-suave'}`}>{pie}</div>}
    </div>
  );
}

const SinDatos = ({ texto }: { texto: string }) => <EstadoVacio titulo="Todavía no hay datos" descripcion={texto} />;

/** Cuadro de mando de Central: indicadores y gráficos derivados del estado (solicitudes, pedidos y campañas). */
export function CuadroMando() {
  const estado = useDemo((s) => s.estado);
  const proveedores = useProveedores();
  const [params, cambiarParams] = useParamsUrl(['resumen']);
  const pedido = params.get('pestana');
  const pestana: Pestana = PESTANAS.find((p) => p.id === pedido)?.id ?? 'resumen';

  const pedidos = useMemo(() => pedidosDelCuadro(estado, proveedores), [estado, proveedores]);
  const ind = useMemo(() => indicadores(estado, proveedores), [estado, proveedores]);
  const meses = useMemo(() => evolucionMensual(pedidos), [pedidos]);
  const actividades = useMemo(() => distribucionActividad(pedidos), [pedidos]);
  const socios = useMemo(() => comprasPorSocio(pedidos), [pedidos]);
  const porProveedor = useMemo(() => importePorProveedor(pedidos), [pedidos]);
  const campanas = useMemo(() => resumenPorCampana(estado), [estado]);
  const actividad = useMemo(() => actividadReciente(estado, proveedores, 14), [estado, proveedores]);
  const hayHistorico = meses.some((m) => m.historico);
  const porciones: Porcion[] = SERIES.map((s) => ({ id: s.id, nombre: s.nombre, color: s.color, valor: actividades.find((a) => a.area === s.id)?.importe ?? 0 }));

  return (
    <div className="space-y-6">
      <Cabecera
        titulo="Cuadro de mando"
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Cuadro de mando' }]}
        descripcion="Cómo compra la red: importes, socios, proveedores y campañas, siempre al día con lo que ocurre en la demo."
        acciones={
          <AccionDemo implantacion="Se descargaría un CSV con estas cifras para abrirlo en Excel.">
            <Download size={16} aria-hidden="true" /> Exportar CSV (Excel)
          </AccionDemo>
        }
      />

      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div role="tablist" aria-label="Secciones del cuadro de mando" className="inline-flex min-w-max rounded-xl border border-borde bg-superficie p-1 shadow-ambiental">
          {PESTANAS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              id={`tab-${p.id}`}
              aria-selected={pestana === p.id}
              aria-controls="panel-cuadro"
              onClick={() => cambiarParams({ pestana: p.id })}
              className={`h-10 rounded-lg px-4 text-sm font-semibold transition ${pestana === p.id ? 'bg-marca text-white' : 'text-texto-suave hover:bg-fondo'}`}
            >
              {p.nombre}
            </button>
          ))}
        </div>
      </div>

      <div id="panel-cuadro" role="tabpanel" aria-labelledby={`tab-${pestana}`} className="space-y-6">
        {pestana === 'resumen' && (
          <>
            <section aria-label="Indicadores" className="space-y-3">
              <div className="grid gap-4 md:grid-cols-3">
                <Indicador oscuro icono={Wallet} titulo="Importe a proveedores" testid="kpi-importe-proveedores"><Importe cent={ind.proveedores.importe} /></Indicador>
                <Indicador oscuro icono={Truck} titulo="Pedidos cursados" testid="kpi-pedidos">{formatNumero(ind.proveedores.pedidos)}</Indicador>
                <Indicador oscuro icono={Users} titulo="Socios compradores" testid="kpi-socios">{formatNumero(ind.proveedores.socios)}</Indicador>
              </div>
              <p className="text-xs text-texto-suave">Pedidos cursados por los socios · mercancía neta, sin IVA ni portes</p>
              <div className="grid gap-4 pt-1 md:grid-cols-3">
                <Indicador
                  icono={Megaphone}
                  titulo="Importe conocido de campañas"
                  testid="kpi-importe-campanas"
                  pie={ind.campanas.aConfirmar > 0 ? `+ ${formatNumero(ind.campanas.aConfirmar)} líneas sin precio` : 'Todas las líneas tienen precio'}
                >
                  <Importe cent={ind.campanas.importe} />
                </Indicador>
                <Indicador icono={Layers} titulo="Pedidos de campaña" testid="kpi-pedidos-campana">{formatNumero(ind.campanas.pedidos)}</Indicador>
                <Indicador icono={Users} titulo="Socios en campañas" testid="kpi-socios-campana">{formatNumero(ind.campanas.socios)}</Indicador>
              </div>
            </section>

            <div className="grid gap-6 xl:grid-cols-5">
              <div className="min-w-0 xl:col-span-3">
                <Panel
                  titulo="Evolución mensual"
                  nota="Mercancía neta de los pedidos a proveedores por mes y actividad."
                  testid="grafico-evolucion"
                >
                  {meses.length === 0 ? (
                    <SinDatos texto="Los meses aparecen al tramitar solicitudes." />
                  ) : (
                    <div className="space-y-4">
                      <Leyenda
                        series={SERIES}
                        extra={hayHistorico && <li className="flex items-center gap-1.5 rounded-full bg-fondo px-2.5 py-0.5 font-medium">Barras con trama: histórico de demo</li>}
                      />
                      <BarrasApiladas
                        series={SERIES}
                        descripcion="Importe mensual a proveedores por actividad"
                        columnas={meses.map((m) => ({ id: m.mes, etiqueta: etiquetaMes(m.mes), valores: m.porArea, total: m.total, atenuada: m.historico }))}
                      />
                    </div>
                  )}
                </Panel>
              </div>
              <div className="min-w-0 xl:col-span-2">
                <Panel titulo="Distribución por actividad" nota="Reparto del importe a proveedores." testid="grafico-actividad">
                  {ind.proveedores.importe === 0 ? (
                    <SinDatos texto="El reparto aparece con el primer pedido a proveedores." />
                  ) : (
                    <Anillo porciones={porciones} total={ind.proveedores.importe} rotulo="Distribución del importe por actividad" />
                  )}
                </Panel>
              </div>
            </div>
          </>
        )}

        {pestana === 'socios' && (
          <Panel titulo="Compras por socio" nota="Pedidos cursados y mercancía neta de cada socio." testid="grafico-socios">
            {socios.length === 0 ? (
              <SinDatos texto="Las compras aparecen al tramitar solicitudes." />
            ) : (
              <BarrasHorizontales testid="fila-socio" filas={socios.map((s) => ({ id: s.gardenId, etiqueta: s.nombre, detalle: `${s.pedidos} ${s.pedidos === 1 ? 'pedido' : 'pedidos'}`, valor: s.importe }))} />
            )}
          </Panel>
        )}

        {pestana === 'proveedores' && (
          <Panel titulo="Importe por proveedor" nota="Mercancía neta pedida a cada proveedor, de más a menos." testid="grafico-proveedores">
            {porProveedor.length === 0 ? (
              <SinDatos texto="Los importes aparecen al tramitar solicitudes." />
            ) : (
              <BarrasHorizontales testid="fila-proveedor-cuadro" color="var(--color-brico)" filas={porProveedor.map((p) => ({ id: p.proveedorId, etiqueta: p.nombre, detalle: `${p.pedidos} ${p.pedidos === 1 ? 'pedido' : 'pedidos'}`, valor: p.importe }))} />
            )}
          </Panel>
        )}

        {pestana === 'campanas' && (
          <Panel
            titulo="Campañas"
            nota={<>Importe conocido: las líneas sin precio no suman. <Link to="/central/pedidos-campana" className="inline-flex items-center gap-1 font-semibold text-marca hover:underline">Ver los pedidos de campaña <ArrowRight size={14} aria-hidden="true" /></Link></>}
          >
            <Tabla aria-label="Campañas">
              <thead className="border-b border-borde bg-fondo text-xs font-semibold uppercase tracking-wide text-texto-suave">
                <tr>
                  <th scope="col" className="px-4 py-3">Campaña</th>
                  <th scope="col" className="px-4 py-3 text-right">Pedidos</th>
                  <th scope="col" className="px-4 py-3 text-right">Socios</th>
                  <th scope="col" className="px-4 py-3 text-right">Importe conocido</th>
                  <th scope="col" className="px-4 py-3 text-right">Sin precio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borde">
                {campanas.map((c) => (
                  <tr key={c.campanaId} data-testid="fila-campana-cuadro">
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-marca-oscuro">{c.nombre}</td>
                    <td className="cifras px-4 py-3 text-right">{formatNumero(c.pedidos)}</td>
                    <td className="cifras px-4 py-3 text-right">{formatNumero(c.socios)}</td>
                    <td className="px-4 py-3 text-right"><Importe cent={c.importe} className="font-semibold" /></td>
                    <td className="cifras px-4 py-3 text-right text-texto-suave">{c.sinPrecio > 0 ? `${formatNumero(c.sinPrecio)} ${c.sinPrecio === 1 ? 'línea' : 'líneas'}` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </Tabla>
          </Panel>
        )}

        {pestana === 'actividad' && (
          <Panel titulo="Actividad reciente" nota="Lo último que ha pasado en la red, del más reciente al más antiguo." testid="actividad-reciente">
            {actividad.length === 0 ? (
              <SinDatos texto="Aquí verás solicitudes, pedidos y actualizaciones según ocurran." />
            ) : (
              <ol aria-label="Actividad reciente" className="relative space-y-4 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-borde">
                {actividad.map((e) => {
                  const Icono = ICONO_ACTIVIDAD[e.tipo] ?? FileText;
                  return (
                    <li key={e.clave} data-testid="evento-actividad" data-tipo={e.tipo} className="relative flex gap-3">
                      <span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-planta-soft text-planta ring-4 ring-superficie">
                        <Icono size={15} aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                          <span className="text-sm font-semibold text-texto">{e.titulo}</span>
                          {e.importe !== undefined && <Importe cent={e.importe} className="text-sm font-semibold text-marca-oscuro" />}
                        </div>
                        <div className="cifras text-xs text-texto-suave">{formatFechaHora(e.el)} · {e.detalle}</div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>
        )}
      </div>
    </div>
  );
}
