import { maxFormatos } from '../domain/cantidades';
import type { Producto, VersionCatalogo } from '../domain/tipos';
import { badgesProducto } from '../domain/selectores';
import { Badge } from './Badge';

/** «Nuevo precio» y «Novedad» salen del selector; con la v1 no aparecen. */
export function BadgesProducto({ producto, version }: { producto: Producto; version: VersionCatalogo | null }) {
  const b = badgesProducto(producto, version);
  const sinStock = maxFormatos(producto) < 1;
  if (!b.length && !producto.outlet && !sinStock) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {b.includes('novedad') && <Badge tono="lima">Novedad</Badge>}
      {b.includes('nuevo_precio') && <Badge tono="info">Nuevo precio</Badge>}
      {producto.outlet && <Badge tono="aviso">Outlet</Badge>}
      {sinStock && <Badge tono="error">Sin disponible</Badge>}
    </div>
  );
}
