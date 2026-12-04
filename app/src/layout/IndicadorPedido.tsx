import { ShoppingCart } from 'lucide-react';
import { Link } from 'react-router';
import { formatNumero } from '../domain/fechas';
import { useResumenCarrito } from '../store/hooks';
import { Importe } from '../ui/Importe';

/**
 * Líneas y mercancía del pedido del garden, siempre apuntando a `/socio/pedido`. Va rotulado «mercancía»
 * porque el total con portes (conocidos) solo se ve en el pedido: así las dos cifras no parecen incoherentes.
 */
export function IndicadorPedido() {
  const { lineas, subtotal } = useResumenCarrito();
  return (
    <Link
      to="/socio/pedido"
      aria-label={lineas === 0 ? 'Pedido vacío' : `Pedido: ${lineas} ${lineas === 1 ? 'línea' : 'líneas'}, mercancía sin portes`}
      className={`inline-flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
        lineas === 0 ? 'bg-fondo text-texto-suave hover:bg-borde' : 'bg-marca text-white hover:bg-marca-oscuro'
      }`}
    >
      <span className="relative">
        <ShoppingCart size={18} aria-hidden="true" />
        {lineas > 0 && <span className="absolute -right-1.5 -top-1.5 h-2.5 w-2.5 rounded-full bg-lima ring-2 ring-marca" aria-hidden="true" />}
      </span>
      {lineas === 0 ? (
        <span className="max-sm:hidden">Pedido vacío</span>
      ) : (
        <span className="flex flex-col leading-tight">
          <span data-testid="indicador-pedido" className="cifras">
            {formatNumero(lineas)}
            <span className="max-sm:hidden"> {lineas === 1 ? 'línea' : 'líneas'}</span> · <Importe cent={subtotal} />
          </span>
          <span className="text-[10px] font-medium text-white/70">mercancía sin portes</span>
        </span>
      )}
    </Link>
  );
}
