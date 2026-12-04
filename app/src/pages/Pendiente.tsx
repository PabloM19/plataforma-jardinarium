import { EstadoVacio } from '../ui/EstadoVacio';

/** Placeholder de ruta. Cada fase posterior lo sustituye por la pantalla real. */
export function Pendiente({ titulo, fase }: { titulo: string; fase: number }) {
  return (
    <div>
      <h1 className="mb-4 text-2xl">{titulo}</h1>
      <EstadoVacio titulo="Pantalla pendiente" descripcion={`Se construye en la Fase ${fase} del plan.`} />
    </div>
  );
}
