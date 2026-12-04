import { useSyncExternalStore } from 'react';

const CONSULTA = '(min-width: 1024px)';

function suscribir(alCambiar: () => void) {
  if (typeof window.matchMedia !== 'function') return () => {};
  const m = window.matchMedia(CONSULTA);
  m.addEventListener('change', alCambiar);
  return () => m.removeEventListener('change', alCambiar);
}
const instantanea = () => typeof window.matchMedia === 'function' && window.matchMedia(CONSULTA).matches;

/** true desde `lg` (1024 px): para montar un panel lateral o uno en línea, nunca los dos a la vez. */
export function useEscritorio(): boolean {
  return useSyncExternalStore(suscribir, instantanea, () => true);
}
