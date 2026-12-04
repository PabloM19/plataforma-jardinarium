import { formatEuros, formatPrecio, totalLinea } from '../domain/dinero';
import type { Producto } from '../domain/tipos';

/**
 * Precio neto de un artículo. Destaca el precio de un formato de compra (caja/pack) y deja el
 * precio por unidad como apoyo. Sin IVA.
 */
export function Precio({ producto, compacto = false }: { producto: Producto; compacto?: boolean }) {
  const u = producto.formato.unidades;
  const porUnidad = formatPrecio(producto.precioNeto);
  if (u <= 1) {
    return (
      <div className="cifras leading-tight">
        <span className={`${compacto ? 'text-base' : 'text-xl'} font-bold text-texto`}>{porUnidad}</span>
        <span className="ml-1 text-xs text-texto-suave">/ ud</span>
      </div>
    );
  }
  return (
    <div className="cifras leading-tight">
      <span className={`${compacto ? 'text-base' : 'text-xl'} font-bold text-texto`}>
        {formatEuros(totalLinea(producto.precioNeto, u, 1))}
      </span>
      <span className="ml-1 text-xs text-texto-suave">/ {producto.formato.etiqueta.toLowerCase()}</span>
      <div className="text-xs text-texto-suave">{porUnidad} por unidad</div>
    </div>
  );
}
