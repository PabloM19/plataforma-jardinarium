import type { CSSProperties } from 'react';
import { Navigate, Outlet } from 'react-router';
import { useInterfaz } from '../store/interfaz';
import { useUsuario } from '../store/hooks';
import { BarraDemo } from './BarraDemo';

/** Marco común de todo el portal: la barra de demo arriba y, debajo, la pantalla de la ruta. */
export function Raiz() {
  // Alto de la barra de demo (36 px; 20 px plegada): los elementos fijos del shell cuelgan de esta variable.
  const plegada = useInterfaz((s) => s.barraPlegada);
  return (
    <div className="flex min-h-screen flex-col" style={{ '--alto-barra': plegada ? '1.25rem' : '2.25rem' } as CSSProperties}>
      <BarraDemo />
      <div className="flex min-w-0 flex-1 flex-col">
        <Outlet />
      </div>
    </div>
  );
}

/** `/`: sin sesión, al acceso; con sesión, al inicio de su perfil. */
export function RedirigirInicio() {
  const usuario = useUsuario();
  return <Navigate to={!usuario ? '/acceso' : usuario.rol === 'central' ? '/central' : '/socio'} replace />;
}
