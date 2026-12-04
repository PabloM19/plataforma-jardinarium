import { useEffect, useState, type ReactNode } from 'react';
import { useDemo } from '../store/demo';
import type { Rol } from './sesion-temporal';

const USUARIO_POR_DEFECTO: Record<Rol, string> = { socio: 'usr-berroa', central: 'usr-central' };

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

/**
 * Carga la semilla y garantiza una sesión del rol de la ruta (SESIÓN TEMPORAL hasta la Fase 5:
 * por defecto, Berroa Garden para el socio).
 */
export function Preparacion({ rol, children }: { rol: Rol; children: ReactNode }) {
  const listo = useDemo((s) => s.listo);
  const cargarSemilla = useDemo((s) => s.cargarSemilla);
  const entrar = useDemo((s) => s.entrar);
  const usuarioId = useDemo((s) => s.estado.sesion?.usuarioId);
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (listo) return;
    let vivo = true;
    cargarSemilla().catch(() => vivo && setError(true));
    return () => {
      vivo = false;
    };
  }, [listo, cargarSemilla, intento]);

  const esDelRol = usuarioId !== undefined && (rol === 'central' ? usuarioId === 'usr-central' : usuarioId !== 'usr-central');
  useEffect(() => {
    if (listo && !esDelRol) entrar(USUARIO_POR_DEFECTO[rol]);
  }, [listo, esDelRol, rol, entrar]);

  if (!listo || !esDelRol) {
    return (
      <PantallaCarga
        error={error}
        reintentar={() => {
          setError(false);
          setIntento((i) => i + 1);
        }}
      />
    );
  }
  return <>{children}</>;
}
