import type { ReactNode } from 'react';

interface Props {
  titulo: string;
  descripcion?: string;
  accion?: ReactNode;
}

export function EstadoVacio({ titulo, descripcion, accion }: Props) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-borde-fuerte bg-superficie px-6 py-12 text-center">
      <h2 className="text-lg">{titulo}</h2>
      {descripcion && <p className="max-w-md text-sm text-texto-suave">{descripcion}</p>}
      {accion && <div className="mt-2">{accion}</div>}
    </div>
  );
}
