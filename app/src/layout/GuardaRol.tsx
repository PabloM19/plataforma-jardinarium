import { Link, Outlet } from 'react-router';
import { EstadoVacio } from '../ui/EstadoVacio';
import { useSesionTemporal, type Rol } from './sesion-temporal';

interface Props {
  rol: Rol;
  /** Sustituye a la sesión (tests). */
  sesion?: Rol | null;
}

export function GuardaRol({ rol, sesion }: Props) {
  const temporal = useSesionTemporal();
  const actual = sesion === undefined ? temporal : sesion;
  if (actual !== rol) {
    const inicio = actual === 'central' ? '/central' : actual === 'socio' ? '/socio' : '/acceso';
    return (
      <div className="p-8">
        <EstadoVacio
          titulo="Esta sección es de otro perfil"
          descripcion="Tu sesión actual no da acceso a esta parte del portal."
          accion={
            <Link className="font-semibold text-marca underline" to={inicio}>
              Ir a mi inicio
            </Link>
          }
        />
      </div>
    );
  }
  return <Outlet />;
}
