import { Hammer } from 'lucide-react';
import { Link } from 'react-router';
import { clasesBoton } from '../../ui/Boton';
import { Cabecera } from '../../ui/Cabecera';

/** Pantallas de Central cuya construcción llega en la siguiente entrega (carga y publicación de tarifas). */
export function ProximamenteCentral({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div>
      <Cabecera titulo={titulo} migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: titulo }]} />
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-borde-fuerte bg-superficie px-6 py-16 text-center shadow-ambiental">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-central-soft text-central">
          <Hammer size={26} aria-hidden="true" />
        </span>
        <span className="rounded-full bg-oro/30 px-3 py-1 text-xs font-bold uppercase tracking-wide text-central">Próximamente</span>
        <p className="max-w-md text-sm text-texto-suave">{texto}</p>
        <Link to="/central/solicitudes" className={clasesBoton('secundario', 'mt-2')}>
          Ir a solicitudes de compra
        </Link>
      </div>
    </div>
  );
}
