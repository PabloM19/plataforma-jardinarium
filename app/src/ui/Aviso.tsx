import type { ReactNode } from 'react';

export type TonoAviso = 'info' | 'aviso' | 'error' | 'exito';

const tonos: Record<TonoAviso, string> = {
  info: 'bg-info-soft text-info-texto border-info/30',
  aviso: 'bg-aviso-soft text-aviso-texto border-aviso/30',
  error: 'bg-error-soft text-error-texto border-error/30',
  exito: 'bg-exito-soft text-exito-texto border-exito/30',
};

export function Aviso({ tono = 'info', children }: { tono?: TonoAviso; children: ReactNode }) {
  return (
    <div
      role={tono === 'error' ? 'alert' : 'status'}
      className={`rounded-lg border px-4 py-3 text-sm ${tonos[tono]}`}
    >
      {children}
    </div>
  );
}
