import { importeLinea, importeLineas, lineasAConfirmar, propuestaPorId } from '../domain/pedidos-campana';
import type { LineaPedidoCampana, PedidoCampana } from '../domain/tipos';
import { Importe } from './Importe';

/** Importe de un conjunto de líneas (solo las que tienen precio) y, aparte, cuántas quedan por confirmar. */
export function ImporteLineasCampana({ lineas, className = '' }: { lineas: readonly LineaPedidoCampana[]; className?: string }) {
  const aConfirmar = lineasAConfirmar(lineas);
  const conPrecio = lineas.length - aConfirmar;
  return (
    <span className={`inline-flex flex-wrap items-baseline justify-end gap-x-2 ${className}`}>
      {conPrecio > 0 || aConfirmar === 0 ? <Importe cent={importeLineas(lineas)} data-testid="importe-campana" className="font-semibold" /> : <span className="text-sm text-texto-suave">Sin importe</span>}
      {aConfirmar > 0 && (
        <span data-testid="a-confirmar-campana" className="cifras whitespace-nowrap text-xs font-semibold text-aviso-texto">
          {conPrecio > 0 ? '+ ' : ''}
          {aConfirmar} a confirmar
        </span>
      )}
    </span>
  );
}

/** Líneas de un pedido de campaña: propuesta, formato × cantidad, precio visto e importe de la línea. */
export function LineasPedidoCampana({ pedido }: { pedido: PedidoCampana }) {
  return (
    <ul aria-label={`Líneas de ${pedido.numero}`} className="divide-y divide-borde rounded-xl border border-borde bg-superficie">
      {pedido.lineas.map((l) => {
        const propuesta = propuestaPorId(pedido.campanaId, l.propuestaId);
        const importe = importeLinea(l);
        return (
          <li key={`${l.propuestaId}|${l.formato}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 text-sm">
            <span className="min-w-0 flex-1 basis-56">
              <span className="cifras font-semibold text-marca-oscuro">{l.propuestaId}</span>
              <span className="text-texto-suave"> · {propuesta?.nombre}</span>
            </span>
            <span className="cifras whitespace-nowrap text-texto-suave">
              {l.cantidad} × {l.formato}
            </span>
            <span className="min-w-28 text-right">
              {importe === null ? <span className="text-xs font-semibold text-aviso-texto">Importe a confirmar</span> : <Importe cent={importe} className="font-semibold" />}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
