import type { ReactNode } from 'react';

interface Props {
  titulo: string | null;
  plegado: boolean;
  children: ReactNode;
}

/** Grupo del menú lateral: rótulo y entradas. Con el menú plegado, el rótulo pasa a ser un separador con `title`. */
export function GrupoMenu({ titulo, plegado, children }: Props) {
  if (!titulo) return <div className="flex flex-col gap-1">{children}</div>;
  return (
    <div role="group" aria-label={titulo} className="flex flex-col gap-1">
      {plegado ? (
        <div role="separator" title={titulo} className="mx-2 mb-1 mt-3 h-px bg-white/20" />
      ) : (
        <p aria-hidden="true" className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-white/60">
          {titulo}
        </p>
      )}
      {children}
    </div>
  );
}
