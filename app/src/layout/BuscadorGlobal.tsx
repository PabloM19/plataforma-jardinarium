import { Search } from 'lucide-react';

/** Fase 0: inactivo. La Fase 3 implementa la búsqueda. */
export function BuscadorGlobal() {
  return (
    <div className="relative w-full max-w-xl">
      <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-texto-suave" />
      <input
        type="search"
        disabled
        aria-label="Buscar producto, referencia, EAN o proveedor"
        placeholder="Buscar producto, referencia, EAN o proveedor..."
        className="w-full rounded-lg border border-borde bg-fondo py-2 pl-9 pr-3 text-sm placeholder:text-texto-suave disabled:cursor-not-allowed"
      />
    </div>
  );
}
