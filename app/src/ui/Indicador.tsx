import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  icono: LucideIcon;
  titulo: string;
  children: ReactNode;
  pie?: ReactNode;
  oscuro?: boolean;
  testid: string;
  className?: string;
}

/** Indicador del cuadro de mando de Central (también las cuatro cifras de su inicio): título, cifra grande y pie. */
export function Indicador({ icono: Icono, titulo, children, pie, oscuro = false, testid, className = '' }: Props) {
  return (
    <div className={`relative overflow-hidden rounded-2xl border p-5 shadow-ambiental ${className} ${oscuro ? 'border-transparent bg-gradient-to-br from-marca-oscuro to-marca text-white' : 'border-borde bg-superficie'}`}>
      <span aria-hidden="true" className={`absolute -right-5 -top-5 h-24 w-24 rounded-full ${oscuro ? 'bg-lima/20' : 'bg-planta-soft'}`} />
      <div className={`relative flex items-center gap-2 text-sm font-medium ${oscuro ? 'text-white/80' : 'text-texto-suave'}`}>
        <Icono size={16} aria-hidden="true" /> {titulo}
      </div>
      <div data-testid={testid} className={`cifras relative mt-2 whitespace-nowrap text-3xl font-bold leading-none md:text-4xl ${oscuro ? 'text-white' : 'text-marca-oscuro'}`}>{children}</div>
      {pie && <div className={`relative mt-2 text-xs ${oscuro ? 'text-white/75' : 'text-texto-suave'}`}>{pie}</div>}
    </div>
  );
}
