import { Link } from 'react-router';
import { clasesBoton } from '../ui/Boton';
import { EstadoVacio } from '../ui/EstadoVacio';

export function NoEncontrado() {
  return (
    <div className="p-6">
      <EstadoVacio
        titulo="No encontrado"
        descripcion="La página que buscas no existe o ha cambiado de lugar."
        accion={
          <Link className={clasesBoton('primario')} to="/">
            Volver al inicio
          </Link>
        }
      />
    </div>
  );
}
