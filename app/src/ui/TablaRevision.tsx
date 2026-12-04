import { Check, ChevronRight, Pencil, ShieldCheck, Undo2, X } from 'lucide-react';
import { formatEuros, precioPorFormato } from '../domain/dinero';
import { formatVariacion } from '../domain/fechas';
import { variacionPrecio } from '../domain/lote-simulado';
import type { DecisionFila, FilaLote, Incidencia, Producto } from '../domain/tipos';
import { Badge, type TonoBadge } from './Badge';
import { ImagenProducto } from './ImagenProducto';

export const ETIQUETA_INCIDENCIA: Record<Incidencia, string> = {
  identificador_duplicado: 'Identificador duplicado',
  formato_incompleto: 'Formato incompleto',
  variacion_precio: 'Variación de precio > 20 %',
};

const DECISION: Record<DecisionFila, { texto: string; tono: TonoBadge }> = {
  pendiente: { texto: 'Pendiente', tono: 'neutro' },
  aceptada: { texto: 'Aceptada', tono: 'exito' },
  corregida: { texto: 'Corregida', tono: 'info' },
  excluida: { texto: 'Excluida', tono: 'error' },
};

export function BadgeDecision({ decision }: { decision: DecisionFila }) {
  const d = DECISION[decision];
  return <Badge tono={d.tono}>{d.texto}</Badge>;
}

interface Props {
  filas: FilaLote[];
  productos: Record<string, Producto>;
  seleccionada: string | null;
  onSeleccionar: (filaId: string) => void;
  onDecidir: (fila: FilaLote, decision: DecisionFila) => void;
  onCorregir: (fila: FilaLote) => void;
  /** Contenido en línea bajo la fila seleccionada (panel «Original» en pantallas estrechas). */
  detalle?: (fila: FilaLote) => React.ReactNode;
}

const BOTON = 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors';

/** Cuántas acciones admite cada fila según su incidencia. «Validar precio» solo existe en la variación > 20 %. */
export function accionesFila(f: FilaLote): { aceptar: 'aceptar' | 'validar' | null; corregir: boolean } {
  if (f.incidencia === 'identificador_duplicado' || f.incidencia === 'formato_incompleto') return { aceptar: null, corregir: true };
  if (f.incidencia === 'variacion_precio') return { aceptar: 'validar', corregir: true };
  return { aceptar: 'aceptar', corregir: f.tipo === 'cambio' };
}

export function TablaRevision({ filas, productos, seleccionada, onSeleccionar, onDecidir, onCorregir, detalle }: Props) {
  return (
    <ul aria-label="Filas del lote" className="divide-y divide-borde overflow-hidden rounded-2xl border border-borde bg-superficie shadow-ambiental">
      {filas.map((f) => {
        const p = productos[f.productoId];
        if (!p) return null;
        const activa = seleccionada === f.id;
        const v = variacionPrecio(f);
        const ef = { ...f.propuesto, ...(f.correccion ?? {}) };
        const a = accionesFila(f);
        const decidida = f.decision !== 'pendiente';
        return (
          <li
            key={f.id}
            data-testid="fila-lote"
            data-fila={f.id}
            data-tipo={f.tipo}
            data-incidencia={f.incidencia ?? ''}
            data-decision={f.decision}
            className={`scroll-mt-28 ${activa ? 'bg-oro/10' : ''}`}
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 md:px-5">
              <button
                type="button"
                aria-pressed={activa}
                onClick={() => onSeleccionar(f.id)}
                className="group flex min-w-0 flex-1 basis-72 items-center gap-3 rounded-lg text-left"
              >
                <ImagenProducto ruta={p.imagenes[0]} alt="" className="h-12 w-12 shrink-0 rounded-lg border border-borde" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-texto group-hover:underline">{p.nombre}</span>
                  <span className="cifras block truncate text-xs text-texto-suave">
                    {ef.referencia ?? p.referencia} · {p.formato.etiqueta}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge tono={f.tipo === 'alta' ? 'lima' : 'info'}>{f.tipo === 'alta' ? 'Alta' : 'Cambio'}</Badge>
                    {f.incidencia && <Badge tono="aviso">{ETIQUETA_INCIDENCIA[f.incidencia]}</Badge>}
                  </span>
                </span>
                <ChevronRight size={16} aria-hidden="true" className={`shrink-0 text-texto-suave transition-transform ${activa ? 'rotate-90 text-oro' : ''}`} />
              </button>

              <div className="cifras min-w-[150px] text-sm leading-tight md:text-right">
                <div>
                  {f.tipo === 'cambio' && f.anterior?.precioNeto !== undefined ? (
                    <>
                      <span className="text-xs text-texto-suave line-through">{formatEuros(precioPorFormato(f.anterior.precioNeto, (ef.formato ?? p.formato).unidades))}</span>
                      <span className="mx-1 text-texto-suave">→</span>
                    </>
                  ) : null}
                  <span className="font-bold text-texto">{formatEuros(precioPorFormato(ef.precioNeto ?? p.precioNeto, (ef.formato ?? p.formato).unidades))}</span>
                  {v !== null && (
                    <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-bold ${Math.abs(v) > 0.2 ? 'bg-aviso-soft text-aviso-texto' : 'bg-fondo text-texto-suave'}`}>{formatVariacion(v)}</span>
                  )}
                </div>
                <div className="mt-0.5 text-[11px] text-texto-suave">{(ef.formato ?? p.formato).unidades > 1 ? `por ${(ef.formato ?? p.formato).etiqueta.toLowerCase()}` : 'por unidad'}</div>
              </div>

              <div className="flex min-w-[96px] justify-start md:justify-end">
                <BadgeDecision decision={f.decision} />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {decidida ? (
                  <button type="button" onClick={() => onDecidir(f, 'pendiente')} className={`${BOTON} text-texto-suave hover:bg-fondo`}>
                    <Undo2 size={14} aria-hidden="true" /> Deshacer<span className="sr-only"> {p.nombre}</span>
                  </button>
                ) : (
                  <>
                    {a.aceptar && (
                      <button type="button" onClick={() => onDecidir(f, 'aceptada')} className={`${BOTON} ${a.aceptar === 'validar' ? 'bg-aviso text-white hover:bg-aviso-texto' : 'bg-marca text-white hover:bg-marca-oscuro'}`}>
                        {a.aceptar === 'validar' ? <ShieldCheck size={14} aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}
                        {a.aceptar === 'validar' ? 'Validar precio' : 'Aceptar'}
                        <span className="sr-only"> {p.nombre}</span>
                      </button>
                    )}
                    {a.corregir && (
                      <button type="button" onClick={() => onCorregir(f)} className={`${BOTON} border border-borde-fuerte bg-superficie text-texto hover:bg-fondo`}>
                        <Pencil size={14} aria-hidden="true" /> Corregir<span className="sr-only"> {p.nombre}</span>
                      </button>
                    )}
                    <button type="button" onClick={() => onDecidir(f, 'excluida')} className={`${BOTON} text-texto-suave hover:bg-error-soft hover:text-error-texto`}>
                      <X size={14} aria-hidden="true" /> Excluir<span className="sr-only"> {p.nombre}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
            {activa && detalle && <div className="border-t border-borde bg-fondo/60 px-4 py-4">{detalle(f)}</div>}
          </li>
        );
      })}
    </ul>
  );
}
