import { useLocation, useNavigate } from 'react-router';
import { gardenGuion, usuarios } from '../data/escenario-demo';
import { usuarioDelPerfil } from '../domain/guion';
import { useDemo } from './demo';

/** Estado de navegación con el que Central abre la vista del socio desde una publicación. */
export interface EstadoVistaPrevia {
  vistaPrevia: { loteId: string };
}

/** Usuario del garden del guion: el perfil con el que Central mira lo que ven los socios. */
export function usuarioVistaPrevia() {
  return usuarioDelPerfil('socio', usuarios, gardenGuion);
}

/** Usuario de Central, al que vuelve la vista previa. */
export function usuarioCentral() {
  return usuarioDelPerfil('central', usuarios, gardenGuion);
}

/**
 * Carga publicada de la que viene la vista del socio, si `location.state` la trae y todavía existe.
 * `location.state` sobrevive a recargar la página; la sesión, también (está en el estado persistido).
 */
export function useVistaPrevia(): { loteId: string; volver: () => void } | null {
  const { state } = useLocation();
  const navigate = useNavigate();
  const entrar = useDemo((s) => s.entrar);
  const crudo = typeof state === 'object' && state !== null && 'vistaPrevia' in state ? (state as { vistaPrevia: unknown }).vistaPrevia : null;
  const loteId = typeof crudo === 'object' && crudo !== null && 'loteId' in crudo && typeof crudo.loteId === 'string' ? crudo.loteId : null;
  const existe = useDemo((s) => loteId !== null && s.estado.lotes.some((l) => l.id === loteId));
  if (loteId === null || !existe) return null;
  return {
    loteId,
    volver: () => {
      const central = usuarioCentral();
      if (central) entrar(central.id);
      navigate(`/central/lotes/${encodeURIComponent(loteId)}`);
    },
  };
}
