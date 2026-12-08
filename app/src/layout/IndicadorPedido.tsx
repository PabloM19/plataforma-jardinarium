import { ShoppingCart } from 'lucide-react';
import { Link } from 'react-router';
import { formatNumero } from '../domain/fechas';
import { useResumenCarrito } from '../store/hooks';
import { Importe } from '../ui/Importe';

/**
 * «Mi pedido» siempre apuntando a `/socio/pedido`; con líneas añade el recuento y la mercancía. El importe es la
 * mercancía sin portes (va en el título): el total con portes conocidos solo se ve en el pedido.
 */
export function IndicadorPedido() {
  const { lineas, subtotal } = useResumenCarrito();
  return (
    <Link
      to="/socio/pedido"
      aria-label={lineas === 0 ? 'Mi pedido, vacío' : `Mi pedido, ${lineas} ${lineas === 1 ? 'línea' : 'líneas'}`}
      title={lineas === 0 ? undefined : 'Importe de la mercancía, sin portes'}
      className={`inline-flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
        lineas === 0 ? 'bg-fondo text-texto-suave hover:bg-borde' : 'bg-marca text-white hover:bg-marca-oscuro'
      }`}
    >
      <span className="relative">
        <ShoppingCart size={18} aria-hidden="true" />
        {lineas > 0 && <span className="absolute -right-1.5 -top-1.5 h-2.5 w-2.5 rounded-full bg-lima ring-2 ring-marca" aria-hidden="true" />}
      </span>
      {lineas === 0 ? (
        <span className="max-sm:hidden">Mi pedido</span>
      ) : (
        <span className="flex flex-col leading-tight">
          <span data-testid="indicador-pedido" className="cifras">
            {formatNumero(lineas)}
            <span className="max-sm:hidden"> {lineas === 1 ? 'línea' : 'líneas'}</span> · <Importe cent={subtotal} />
          </span>
          <span className="text-[10px] font-medium text-white/70 max-sm:hidden">Mi pedido</span>
        </span>
      )}
    </Link>
  );
}
