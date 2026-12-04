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

const CONSULTA_MD = '(min-width: 768px)';
function suscribirMd(alCambiar: () => void) {
  if (typeof window.matchMedia !== 'function') return () => {};
  const m = window.matchMedia(CONSULTA_MD);
  m.addEventListener('change', alCambiar);
  return () => m.removeEventListener('change', alCambiar);
}
const instantaneaMd = () => typeof window.matchMedia !== 'function' || window.matchMedia(CONSULTA_MD).matches;

/** true desde `md` (768 px): la tabla de pedido rápido monta solo la vista que se ve (tabla o tarjetas). */
export function useAnchoMd(): boolean {
  return useSyncExternalStore(suscribirMd, instantaneaMd, () => true);
}
