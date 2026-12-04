import type { ReactNode } from 'react';

export type TonoBadge = 'neutro' | 'exito' | 'aviso' | 'error' | 'info' | 'lima';

const tonos: Record<TonoBadge, string> = {
  neutro: 'bg-fondo text-texto-suave border border-borde',
  exito: 'bg-exito-soft text-exito-texto',
  aviso: 'bg-aviso-soft text-aviso-texto',
  error: 'bg-error-soft text-error-texto',
  info: 'bg-info-soft text-info-texto',
  lima: 'bg-lima text-marca-oscuro',
};

export function Badge({ tono = 'neutro', children }: { tono?: TonoBadge; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tonos[tono]}`}>
      {children}
    </span>
  );
}
