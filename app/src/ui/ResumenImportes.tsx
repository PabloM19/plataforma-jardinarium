import type { ReactNode } from 'react';
import type { ResumenImportes as Resumen } from '../domain/carrito';
import { Importe } from './Importe';

interface Props {
  resumen: Resumen;
  /** Líneas del resumen (nº de líneas, bloques…) para dar contexto. */
  detalle?: ReactNode;
  titulo?: string;
}

/** Desglose de importes, siempre derivado de `domain/` (mercancía + portes conocidos = total). Sin IVA. */
export function ResumenImportes({ resumen, detalle, titulo = 'Resumen del pedido' }: Props) {
  return (
    <section aria-label={titulo} className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
      <h2 className="text-base text-marca-oscuro">{titulo}</h2>
      {detalle && <div className="mt-1 text-xs text-texto-suave">{detalle}</div>}
      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-texto-suave">Mercancía</dt>
          <dd><Importe cent={resumen.mercancia} className="font-medium" /></dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-texto-suave">Portes conocidos</dt>
          <dd><Importe cent={resumen.portes} className="font-medium" /></dd>
        </div>
        {resumen.portesPendientes > 0 && (
          <div className="rounded-lg bg-aviso-soft px-3 py-2 text-xs text-aviso-texto">
            {resumen.portesPendientes === 1 ? '1 porte pendiente' : `${resumen.portesPendientes} portes pendientes`}: lo confirma Central y no está sumado en el total.
          </div>
        )}
        <div className="flex items-baseline justify-between gap-3 border-t border-borde pt-3">
          <dt className="font-semibold text-texto">Total</dt>
          <dd className="text-right">
            <Importe cent={resumen.total} className="text-2xl font-bold text-marca-oscuro" data-testid="total-importes" />
            <div className="text-[11px] font-normal text-texto-suave">sin IVA</div>
          </dd>
        </div>
      </dl>
    </section>
  );
}
