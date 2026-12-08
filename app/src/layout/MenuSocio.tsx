import { Home, Leaf, Megaphone, Package, ClipboardList, Sofa } from 'lucide-react';
import { ItemMenu } from './ItemMenu';

export function MenuSocio({ plegado }: { plegado: boolean }) {
  return (
    <nav aria-label="Menú del socio" className="flex flex-col gap-1">
      <ItemMenu to="/socio" end icono={Home} etiqueta="Inicio" plegado={plegado} />
      <ItemMenu to="/socio/brico" icono={Package} etiqueta="Brico" plegado={plegado} />
      <ItemMenu to="/socio/deco" icono={Sofa} etiqueta="Deco" plegado={plegado} />
      <ItemMenu to="/socio/planta" icono={Leaf} etiqueta="Planta Viva" plegado={plegado} />
      <ItemMenu to="/socio/campanas" icono={Megaphone} etiqueta="Campañas" plegado={plegado} />
      <ItemMenu to="/socio/solicitudes" icono={ClipboardList} etiqueta="Mis solicitudes" plegado={plegado} />
    </nav>
  );
}
