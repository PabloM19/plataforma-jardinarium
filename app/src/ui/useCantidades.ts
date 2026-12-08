import { useCallback, useState } from 'react';

/**
 * Cantidades tecleadas por artículo en una cuadrícula o tabla. Guarda el 0 explícito: una tarjeta sin
 * tocar no tiene entrada (y arranca en su cantidad inicial); una tocada a 0 sigue en 0.
 */
export function useCantidades() {
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const fijar = useCallback((id: string, n: number) => setCantidades((c) => ({ ...c, [id]: n })), []);
  /** Olvida la cantidad de un artículo (vuelve a su cantidad inicial). */
  const olvidar = useCallback(
    (id: string) =>
      setCantidades((c) => {
        const resto = { ...c };
        delete resto[id];
        return resto;
      }),
    [],
  );
  const vaciar = useCallback(() => setCantidades({}), []);
  return { cantidades, fijar, olvidar, vaciar };
}
