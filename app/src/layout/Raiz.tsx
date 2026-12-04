import { Navigate, Outlet } from 'react-router';
import { useUsuario } from '../store/hooks';
import { BarraDemo } from './BarraDemo';

/** Marco común de todo el portal: la barra de demo arriba y, debajo, la pantalla de la ruta. */
export function Raiz() {
  return (
    <div className="flex min-h-screen flex-col">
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
