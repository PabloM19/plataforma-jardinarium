import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';

export type CambiosParams = Record<string, string | null>;

/**
 * Parámetros de la URL con cambios que no se pisan entre sí.
 * `setParams` de React Router parte de los parámetros del último render, no de la URL más reciente: si un segundo
 * cambio llega antes de que React pinte el primero, lo deshace. Aquí se recuerda lo último pedido hasta que el
 * render lo refleja. Un valor `null`, vacío o igual a `neutro` (p. ej. «todas») quita el parámetro.
 */
export function useParamsUrl(neutros: readonly string[] = []): [URLSearchParams, (cambios: CambiosParams, reemplazar?: boolean) => void] {
  const [params, setParams] = useSearchParams();
  const pedido = useRef<URLSearchParams | null>(null);
  useEffect(() => {
    if (pedido.current?.toString() === params.toString()) pedido.current = null;
  }, [params]);
  const cambiar = (cambios: CambiosParams, reemplazar = true) => {
    const p = new URLSearchParams(pedido.current ?? params);
    for (const [clave, valor] of Object.entries(cambios)) {
      if (!valor || neutros.includes(valor)) p.delete(clave);
      else p.set(clave, valor);
    }
    pedido.current = p;
    setParams(p, { replace: reemplazar });
  };
  return [params, cambiar];
}
