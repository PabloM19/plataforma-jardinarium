import type { TableHTMLAttributes } from 'react';

/** Tabla con desplazamiento horizontal interno, para que no desborde la página en móvil. */
export function Tabla({ className = '', ...resto }: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="overflow-x-auto rounded-xl border border-borde bg-superficie shadow-ambiental">
      <table className={`w-full border-collapse text-left text-sm ${className}`} {...resto} />
    </div>
  );
}
