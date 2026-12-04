import { ShoppingCart } from 'lucide-react';
import { Link } from 'react-router';

/** Fase 0: vacío. La Fase 3 lo conecta al carrito (líneas y total desde domain/). */
export function IndicadorPedido() {
  return (
    <Link
      to="/socio/pedido"
      className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-planta-soft px-3 py-2 text-sm font-semibold text-planta"
    >
      <ShoppingCart size={16} aria-hidden="true" />
      <span>Pedido vacío</span>
    </Link>
  );
}
