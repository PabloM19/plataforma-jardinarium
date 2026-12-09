import { useId, useState, type ReactNode } from 'react';
import { clasesBoton, type VarianteBoton } from './Boton';

interface Props {
  /** Texto del botón. */
  children: ReactNode;
  /** Qué haría la acción en la implantación real (se completa «En la demo no se ejecuta. …»). */
  implantacion: string;
  variante?: VarianteBoton;
  className?: string;
}

/** Botón de una acción que la demo no ejecuta: al pulsarlo explica qué haría en la implantación. Nunca un control muerto. */
export function AccionDemo({ children, implantacion, variante = 'secundario', className = '' }: Props) {
  const [explicando, setExplicando] = useState(false);
  const id = useId();
  return (
    <span className="inline-flex max-w-full flex-col items-start gap-1.5">
      <button type="button" aria-expanded={explicando} aria-controls={id} onClick={() => setExplicando(true)} className={clasesBoton(variante, className)}>
        {children}
      </button>
      <span id={id} role="status" data-testid="accion-demo-aviso" className="text-xs text-texto-suave">
        {explicando ? `En la demo no se ejecuta. ${implantacion}` : ''}
      </span>
    </span>
  );
}
