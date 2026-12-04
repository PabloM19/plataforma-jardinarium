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

/** «Ahora» fijado al montar el componente (para reglas por días, como la tarifa desactualizada). */
export function useHoy(): string {
  const [hoy] = useState(() => new Date().toISOString());
  return hoy;
}
