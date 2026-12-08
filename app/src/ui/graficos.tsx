import type { ReactNode } from 'react';
import { formatEuros } from '../domain/dinero';
import { formatNumero } from '../domain/fechas';
import type { Cent } from '../domain/tipos';

/** Gráficos propios en CSS/SVG del cuadro de mando. Reciben datos ya derivados; solo escalan. */

export interface Serie {
  id: string;
  nombre: string;
  /** Color CSS (variable del tema). */
  color: string;
}

export function Leyenda({ series, extra }: { series: readonly Serie[]; extra?: ReactNode }) {
  return (
    <ul aria-label="Leyenda" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-texto-suave">
      {series.map((s) => (
        <li key={s.id} className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} /> {s.nombre}
        </li>
      ))}
      {extra}
    </ul>
  );
}

export interface ColumnaApilada {
  id: string;
  etiqueta: string;
  /** Importe por serie (mismo orden que `series`). */
  valores: Record<string, Cent>;
  total: Cent;
  /** Columna de histórico de demo: se pinta con trama. */
  atenuada?: boolean;
}

const ALTO = 200;

/** Barras verticales apiladas con esquinas redondeadas; el total va encima de cada columna. */
export function BarrasApiladas({ columnas, series, descripcion }: { columnas: readonly ColumnaApilada[]; series: readonly Serie[]; descripcion: string }) {
  const maximo = Math.max(1, ...columnas.map((c) => c.total));
  return (
    <div className="overflow-x-auto pb-1" role="img" aria-label={descripcion}>
      <div className="flex items-end gap-2 px-1 pt-2">
        {columnas.map((c) => {
          const trozos = series.filter((s) => (c.valores[s.id] ?? 0) > 0);
          return (
            <div key={c.id} data-testid="columna-mes" data-mes={c.id} className="flex min-w-[3.6rem] flex-1 flex-col items-center gap-1.5">
              <span className="cifras text-[11px] font-semibold text-texto">{formatEuros(c.total)}</span>
              <div className="flex w-full flex-col justify-end" style={{ height: ALTO }}>
                {c.total === 0 ? (
                  <div className="h-0.5 w-full rounded-full bg-borde" />
                ) : (
                  <div
                    className="flex w-full flex-col-reverse overflow-hidden rounded-t-xl"
                    style={{ height: Math.max(4, (c.total / maximo) * ALTO), opacity: c.atenuada ? 0.55 : 1, backgroundImage: c.atenuada ? 'repeating-linear-gradient(135deg, transparent 0 5px, rgb(255 255 255 / 0.35) 5px 7px)' : undefined }}
                  >
                    {trozos.map((s) => (
                      <div key={s.id} title={`${s.nombre}: ${formatEuros(c.valores[s.id] ?? 0)}`} style={{ flexGrow: c.valores[s.id], background: s.color }} />
                    ))}
                  </div>
                )}
              </div>
              <span className="text-xs font-medium capitalize text-texto-suave">{c.etiqueta}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface FilaBarra {
  id: string;
  etiqueta: string;
  detalle?: string;
  valor: Cent;
}

/** Barras horizontales ordenadas (el orden lo trae el dato), con la cifra a la derecha. */
export function BarrasHorizontales({ filas, color = 'var(--color-marca)', testid }: { filas: readonly FilaBarra[]; color?: string; testid: string }) {
  const maximo = Math.max(1, ...filas.map((f) => f.valor));
  return (
    <ul className="space-y-3.5">
      {filas.map((f) => (
        <li key={f.id} data-testid={testid} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1">
          <div className="min-w-0">
            <span className="truncate text-sm font-semibold text-texto">{f.etiqueta}</span>
            {f.detalle && <span className="cifras ml-2 text-xs text-texto-suave">{f.detalle}</span>}
          </div>
          <span className="cifras whitespace-nowrap text-sm font-bold text-marca-oscuro">{formatEuros(f.valor)}</span>
          <div className="col-span-2 h-3 overflow-hidden rounded-full bg-fondo">
            <div className="h-full rounded-full" style={{ width: `${Math.max(2, (f.valor / maximo) * 100)}%`, background: `linear-gradient(90deg, ${color}, var(--color-lima))` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export interface Porcion {
  id: string;
  nombre: string;
  valor: Cent;
  color: string;
}

/** Anillo con las porciones y el total en el centro; al lado, el desglose con su porcentaje. */
export function Anillo({ porciones, total, rotulo }: { porciones: readonly Porcion[]; total: Cent; rotulo: string }) {
  let acumulado = 0;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 42 42" className="h-full w-full -rotate-90" role="img" aria-label={rotulo}>
          <circle cx="21" cy="21" r="15.9155" fill="none" stroke="var(--color-fondo)" strokeWidth="6" />
          {total > 0 &&
            porciones.map((p) => {
              const parte = (p.valor / total) * 100;
              const el = (
                <circle key={p.id} cx="21" cy="21" r="15.9155" fill="none" stroke={p.color} strokeWidth="6" strokeDasharray={`${Math.max(0, parte - 0.8)} ${100 - Math.max(0, parte - 0.8)}`} strokeDashoffset={-acumulado} strokeLinecap="butt" />
              );
              acumulado += parte;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="cifras text-base font-bold text-marca-oscuro">{formatEuros(total)}</div>
            <div className="text-[11px] text-texto-suave">en total</div>
          </div>
        </div>
      </div>
      <ul className="min-w-0 flex-1 basis-40 space-y-2.5">
        {porciones.map((p) => (
          <li key={p.id} data-testid="porcion-actividad" className="flex items-center gap-2 text-sm">
            <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-[4px]" style={{ background: p.color }} />
            <span className="min-w-0 flex-1 truncate font-semibold text-texto">{p.nombre}</span>
            <span className="cifras whitespace-nowrap text-texto-suave">{formatEuros(p.valor)}</span>
            <span className="cifras w-12 text-right font-bold text-marca-oscuro">{total > 0 ? `${formatNumero(Math.round((p.valor / total) * 100))} %` : '—'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
