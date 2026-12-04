import { Home, Inbox, Library } from 'lucide-react';
import { ItemMenu } from './ItemMenu';

export function MenuCentral({ plegado }: { plegado: boolean }) {
  return (
    <nav aria-label="Menú de Central" className="flex flex-col gap-1">
      <ItemMenu to="/central" end icono={Home} etiqueta="Inicio" plegado={plegado} />
      <ItemMenu to="/central/solicitudes" icono={Inbox} etiqueta="Solicitudes de compra" plegado={plegado} />
      <ItemMenu to="/central/catalogos" icono={Library} etiqueta="Catálogos" plegado={plegado} />
    </nav>
  );
}
