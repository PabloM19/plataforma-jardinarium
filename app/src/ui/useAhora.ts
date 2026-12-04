import { useEffect, useState } from 'react';

/** Reloj de pantalla: avanza cada `cadaMs` mientras `activo`. El progreso se deriva de él, no de temporizadores. */
export function useAhora(activo: boolean, cadaMs = 250): string {
  const [ahora, setAhora] = useState(() => new Date().toISOString());
  useEffect(() => {
    if (!activo) return;
    const id = window.setInterval(() => setAhora(new Date().toISOString()), cadaMs);
    return () => window.clearInterval(id);
  }, [activo, cadaMs]);
  return ahora;
}
