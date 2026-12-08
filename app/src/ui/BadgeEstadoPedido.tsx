import { etiquetaEstadoPedido } from '../domain/pedidos-proveedor';
import type { EstadoPedidoProveedor } from '../domain/tipos';
import { Badge, type TonoBadge } from './Badge';

const TONO: Record<EstadoPedidoProveedor, TonoBadge> = {
  enviado: 'info',
  confirmado: 'aviso',
  servido: 'exito',
};

export function BadgeEstadoPedido({ estado }: { estado: EstadoPedidoProveedor }) {
  return (
    <span data-testid="estado-pedido" data-estado={estado}>
      <Badge tono={TONO[estado]}>{etiquetaEstadoPedido(estado)}</Badge>
    </span>
  );
}
