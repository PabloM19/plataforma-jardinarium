import { useSyncExternalStore } from 'react';

const CONSULTA = '(max-width: 639px)';

function suscribir(alCambiar: () => void) {
  if (typeof window.matchMedia !== 'function') return () => {};
  const m = window.matchMedia(CONSULTA);
  m.addEventListener('change', alCambiar);
  return () => m.removeEventListener('change', alCambiar);
}
const instantanea = () => typeof window.matchMedia === 'function' && window.matchMedia(CONSULTA).matches;

/** true por debajo de `sm` (640 px). Sirve para lo que no se puede resolver solo con clases (p. ej. un placeholder). */
export function useMovil(): boolean {
  return useSyncExternalStore(suscribir, instantanea, () => false);
}
