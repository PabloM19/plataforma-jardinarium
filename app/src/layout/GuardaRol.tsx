import { Navigate, Link, Outlet } from 'react-router';
import type { Rol } from '../domain/tipos';
import { gardenGuion, usuarios } from '../data/escenario-demo';
import { usuarioDelPerfil } from '../domain/guion';
import { useDemo } from '../store/demo';
import { useUsuario } from '../store/hooks';
import { clasesBoton } from '../ui/Boton';

interface Props {
  rol: Rol;
  /** Sustituye a la sesión del store (tests). */
  sesion?: Rol | null;
}

/** Protege `/socio/*` y `/central/*` con la sesión real: sin sesión, a `/acceso`; con otro perfil, aviso. */
export function GuardaRol({ rol, sesion }: Props) {
  const usuario = useUsuario();
  const modo = useDemo((s) => s.estado.modo);
  const entrar = useDemo((s) => s.entrar);
  const actual: Rol | null = sesion === undefined ? (usuario?.rol ?? null) : sesion;
  if (actual === null) return <Navigate to="/acceso" replace />;
  if (actual !== rol) {
    const inicio = actual === 'central' ? '/central' : '/socio';
    // En modo guiado se puede cambiar al perfil de esta sección sin salir de la página.
    const destino = modo === 'guiado' ? usuarioDelPerfil(rol === 'central' ? 'central' : 'socio', usuarios, gardenGuion) : undefined;
    return (
      <div className="grid min-h-[60vh] place-items-center p-6">
        <div className="flex max-w-md flex-col items-center gap-3 rounded-2xl border border-borde bg-superficie p-8 text-center shadow-ambiental">
          <img src="/img/marca/emblema-jardinarium.png" alt="" className="h-14 w-14 rounded-full" />
          <h1 className="text-xl text-marca-oscuro">Esta sección es de otro perfil</h1>
          <p className="text-sm text-texto-suave">
            Tu sesión actual {actual === 'central' ? '(Central de compras)' : '(socio)'} no da acceso a esta parte del portal.
          </p>
          <Link className={clasesBoton('primario', 'mt-1')} to={inicio}>
            Ir a mi inicio
          </Link>
          {destino && (
            <button type="button" onClick={() => entrar(destino.id)} className={clasesBoton('secundario')}>
              Cambiar a {destino.etiqueta}
            </button>
          )}
        </div>
      </div>
    );
  }
  return <Outlet />;
}
