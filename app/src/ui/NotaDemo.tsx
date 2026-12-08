import { Info } from 'lucide-react';
import type { ReactNode } from 'react';

/** Nota que explica un concepto del portal o dice qué es dato de demo. */
export function NotaDemo({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p role="note" data-testid="nota-demo" className={`flex items-start gap-2 rounded-xl border border-borde bg-fondo px-4 py-3 text-sm text-texto-suave ${className}`}>
      <Info size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-central" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
