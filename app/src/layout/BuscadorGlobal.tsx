import { Search } from 'lucide-react';
import type { Rol } from '../domain/tipos';
import { BuscadorCatalogo } from './BuscadorCatalogo';

export function BuscadorGlobal({ rol }: { rol: Rol }) {
  if (rol === 'central') {
    return (
      <div className="relative w-full max-w-xl">
        <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-texto-suave" />
        <input
          type="search"
          disabled
          aria-label="Buscar solicitud, proveedor o lote"
          placeholder="Buscar solicitud, proveedor o lote…"
          className="w-full rounded-xl border border-borde bg-fondo py-2.5 pl-9 pr-3 text-sm placeholder:text-texto-suave disabled:cursor-not-allowed"
        />
      </div>
    );
  }
  return <BuscadorCatalogo variante="cabecera" />;
}
