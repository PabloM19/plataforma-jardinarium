import { useLocation } from 'react-router';

export type Rol = 'socio' | 'central';

/**
 * SESIÓN TEMPORAL de la Fase 0: deduce el rol del prefijo de la ruta para que ambos shells sean
 * navegables. La Fase 5 la sustituye por la sesión real del store.
 */
export function useSesionTemporal(): Rol | null {
  const { pathname } = useLocation();
  if (pathname.startsWith('/central')) return 'central';
  if (pathname.startsWith('/socio')) return 'socio';
  return null;
}
