import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useDemo } from '../store/demo';

/** Pantalla de carga con la marca mientras llega el chunk del catálogo. */
export function PantallaCarga({ error, reintentar }: { error?: boolean; reintentar?: () => void }) {
  return (
    <div role="status" className="grid min-h-screen place-items-center bg-fondo px-6">
      <div className="flex flex-col items-center gap-5 text-center">
        <div className="relative">
          <span className="absolute inset-0 animate-ping rounded-full bg-lima/40" aria-hidden="true" />
          <img src="/img/marca/emblema-jardinarium.png" alt="Jardinarium" className="relative h-20 w-20 rounded-full shadow-ambiental" />
        </div>
        <div>
          <div className="font-marca text-lg font-bold tracking-[0.18em] text-marca-oscuro">JARDINARIUM</div>
          <p className="mt-1 text-sm text-texto-suave">
            {error ? 'No se ha podido cargar el catálogo.' : 'Preparando el catálogo de proveedores…'}
          </p>
        </div>
        {error ? (
          <button type="button" onClick={reintentar} className="rounded-lg bg-marca px-4 py-2 text-sm font-semibold text-white hover:bg-marca-oscuro">
            Reintentar
          </button>
        ) : (
          <div className="h-1 w-48 overflow-hidden rounded-full bg-borde" aria-hidden="true">
            <div className="h-full w-1/3 animate-[carga_1.1s_ease-in-out_infinite] rounded-full bg-marca" />
          </div>
        )}
      </div>
    </div>
  );
}

/** Carga la semilla (chunk aparte) una sola vez y expone si ya está lista. No abre ninguna sesión. */
export function useSemilla() {
  const listo = useDemo((s) => s.listo);
  const cargarSemilla = useDemo((s) => s.cargarSemilla);
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);
  const automaticos = useRef(0);

  // Un fallo puntual (red saturada, chunk que tarda) se reintenta solo hasta 3 veces antes de enseñar el error.
  useEffect(() => {
    if (listo) return;
    let vivo = true;
    let espera: number | undefined;
    cargarSemilla().catch(() => {
      if (!vivo) return;
      if (automaticos.current < 3) {
        automaticos.current += 1;
        espera = window.setTimeout(() => vivo && setIntento((i) => i + 1), 500 * automaticos.current);
      } else {
        setError(true);
      }
    });
    return () => {
      vivo = false;
      window.clearTimeout(espera);
    };
  }, [listo, cargarSemilla, intento]);

  return {
    listo,
    error,
    reintentar: () => {
      automaticos.current = 0;
      setError(false);
      setIntento((i) => i + 1);
    },
  };
}

/** Muestra la pantalla de marca hasta que la semilla está cargada. La sesión la decide `GuardaRol`. */
export function Preparacion({ children }: { children: ReactNode }) {
  const { listo, error, reintentar } = useSemilla();
  if (!listo) return <PantallaCarga error={error} reintentar={reintentar} />;
  return <>{children}</>;
}
