import { KeyRound } from 'lucide-react';
import { gardenPorId } from '../../data/escenario-demo';
import { useUsuario } from '../../store/hooks';
import { AccionDemo } from '../../ui/AccionDemo';
import { Avatar } from '../../ui/Avatar';
import { Badge } from '../../ui/Badge';
import { Cabecera } from '../../ui/Cabecera';
import { NotaDemo } from '../../ui/NotaDemo';
import { Tarjeta } from '../../ui/Tarjeta';

/** Mi cuenta: la ficha del usuario en sesión. Cambiar la contraseña y guardar son acciones de demo. */
export function Cuenta() {
  const usuario = useUsuario();
  if (!usuario) return null;
  const organizacion = usuario.gardenId ? (gardenPorId(usuario.gardenId)?.nombre ?? '') : 'Jardinarium · Central de compras';
  const campos = [
    { clave: 'Nombre', valor: usuario.nombre },
    { clave: 'Cargo', valor: usuario.cargo },
    { clave: 'Correo', valor: usuario.email },
    { clave: 'Organización', valor: organizacion },
  ];
  return (
    <div className="space-y-6">
      <Cabecera titulo="Mi cuenta" migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Mi cuenta' }]} descripcion="Tus datos de acceso al portal." />
      <NotaDemo>Usuario de demo con datos ficticios. La demo no guarda cambios de cuenta.</NotaDemo>
      <Tarjeta data-testid="ficha-cuenta" className="max-w-3xl space-y-5">
        <div className="flex items-center gap-4">
          <Avatar nombre={usuario.nombre} className="h-16 w-16 text-xl" />
          <div className="min-w-0">
            <div className="truncate text-xl font-bold text-marca-oscuro">{usuario.nombre}</div>
            <div className="mt-1"><Badge tono="lima">Central</Badge></div>
          </div>
        </div>
        <dl className="grid gap-3 sm:grid-cols-2">
          {campos.map((c) => (
            <div key={c.clave} className="rounded-xl bg-fondo px-3 py-2.5">
              <dt className="text-xs text-texto-suave">{c.clave}</dt>
              <dd className="break-words font-semibold text-texto">{c.valor}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-start gap-3 border-t border-borde pt-4">
          <AccionDemo variante="secundario" implantacion="Se pediría la contraseña actual y la nueva, y se cerrarían las demás sesiones.">
            <KeyRound size={16} aria-hidden="true" /> Cambiar contraseña
          </AccionDemo>
          <AccionDemo variante="primario" implantacion="Se guardarían los cambios de tu ficha.">Guardar cambios</AccionDemo>
        </div>
      </Tarjeta>
    </div>
  );
}
