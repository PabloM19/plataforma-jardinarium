import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  titulo: string;
  descripcion?: ReactNode;
  onCerrar: () => void;
  children: ReactNode;
  /** Botones del pie (alineados a la derecha). */
  pie?: ReactNode;
}

const FOCALIZABLES = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Diálogo modal accesible: foco dentro (y devuelto al cerrar), Tab atrapado, Escape y clic en el fondo
 * lo cierran. Se monta en `document.body` para quedar por encima de cualquier barra fija.
 */
export function Modal({ titulo, descripcion, onCerrar, children, pie }: Props) {
  const idTitulo = useId();
  const caja = useRef<HTMLDivElement>(null);
  const alCerrar = useRef(onCerrar);
  useEffect(() => {
    alCerrar.current = onCerrar;
  });

  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null;
    const primero = caja.current?.querySelector<HTMLElement>('[data-autofoco]:not([disabled])') ?? caja.current?.querySelector<HTMLElement>(FOCALIZABLES);
    (primero ?? caja.current)?.focus();
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        alCerrar.current();
      }
      if (e.key !== 'Tab' || !caja.current) return;
      const f = [...caja.current.querySelectorAll<HTMLElement>(FOCALIZABLES)];
      if (f.length === 0) return;
      const primeroF = f[0]!;
      const ultimoF = f[f.length - 1]!;
      if (e.shiftKey && document.activeElement === primeroF) {
        e.preventDefault();
        ultimoF.focus();
      } else if (!e.shiftKey && document.activeElement === ultimoF) {
        e.preventDefault();
        primeroF.focus();
      }
    };
    document.addEventListener('keydown', alPulsar);
    return () => {
      document.removeEventListener('keydown', alPulsar);
      // Si el botón que abrió el modal ya no existe (p. ej. «Marcar como Tramitada» tras tramitar), el foco va al título.
      if (previo?.isConnected) previo.focus();
      else document.querySelector<HTMLElement>('main h1')?.focus();
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[100] grid place-items-center p-4">
      <button type="button" tabIndex={-1} aria-label="Cerrar" onClick={onCerrar} className="absolute inset-0 cursor-default bg-marca-oscuro/55 backdrop-blur-[2px]" />
      <div
        ref={caja}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
        className="aparecer relative flex max-h-[calc(100vh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-borde bg-superficie shadow-2xl outline-none"
      >
        <header className="flex items-start justify-between gap-4 border-b border-borde px-5 py-4">
          <div className="min-w-0">
            <h2 id={idTitulo} className="text-lg text-marca-oscuro">{titulo}</h2>
            {descripcion && <div className="mt-0.5 text-sm text-texto-suave">{descripcion}</div>}
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar diálogo" className="-mr-2 -my-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-texto-suave hover:bg-fondo">
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {pie && <footer className="flex flex-wrap justify-end gap-2 border-t border-borde bg-fondo/60 px-5 py-3">{pie}</footer>}
      </div>
    </div>,
    document.body,
  );
}
