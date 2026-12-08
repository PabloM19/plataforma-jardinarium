import { BarChart3, Home, Inbox, Library, Megaphone, Sprout, ShoppingCart, TimerReset, Truck, type LucideIcon } from 'lucide-react';

/** Qué contador lleva la entrada a la derecha (los calcula `domain/selectores`). */
export type InsigniaMenu = 'pendientes' | 'catalogos';

export interface EntradaMenu {
  to: string;
  etiqueta: string;
  icono: LucideIcon;
  end?: boolean;
  insignia?: InsigniaMenu;
}
export interface GrupoMenu {
  id: string;
  /** `null` = entradas sueltas, sin rótulo de grupo. */
  titulo: string | null;
  entradas: EntradaMenu[];
}

/**
 * Menú de Central: una tabla. Solo enlaza a pantallas que existen; cada fase añade sus entradas en la misma
 * fase que crea la pantalla (un grupo sin entradas no se pinta). Solo una entrada contiene «Catálogos».
 */
export const GRUPOS_MENU_CENTRAL: GrupoMenu[] = [
  { id: 'inicio', titulo: null, entradas: [{ to: '/central', etiqueta: 'Inicio', icono: Home, end: true }] },
  {
    id: 'pedidos',
    titulo: 'Pedidos',
    entradas: [
      { to: '/central/solicitudes', etiqueta: 'Solicitudes', icono: Inbox, insignia: 'pendientes' },
      { to: '/central/carritos', etiqueta: 'Carritos guardados', icono: ShoppingCart },
      { to: '/central/pedidos-proveedores', etiqueta: 'Pedidos a proveedores', icono: Truck },
      { to: '/central/pedidos-campana', etiqueta: 'Pedidos de campaña', icono: Megaphone },
    ],
  },
  {
    id: 'catalogos',
    titulo: 'Catálogos y disponibles',
    entradas: [
      { to: '/central/catalogos', etiqueta: 'Catálogos', icono: Library, insignia: 'catalogos' },
      { to: '/central/disponibles', etiqueta: 'Disponibles', icono: Sprout },
      { to: '/central/vigencia', etiqueta: 'Control de vigencia', icono: TimerReset },
    ],
  },
  {
    id: 'actividad',
    titulo: 'Actividad',
    entradas: [{ to: '/central/cuadro-mando', etiqueta: 'Cuadro de mando', icono: BarChart3 }],
  },
];
