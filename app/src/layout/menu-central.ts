import { BarChart3, Home, Inbox, Library, Settings, type LucideIcon } from 'lucide-react';
import { matchPath } from 'react-router';

/** Qué contador lleva la entrada a la derecha (los calcula `domain/selectores`). */
export type InsigniaMenu = 'pendientes' | 'catalogos';

export interface PestanaSeccion {
  to: string;
  etiqueta: string;
  insignia?: InsigniaMenu;
}
export interface SeccionMenu {
  id: string;
  to: string;
  etiqueta: string;
  icono: LucideIcon;
  /** Activa solo en la ruta exacta (el inicio). */
  end?: boolean;
  insignia?: InsigniaMenu;
  /** Rutas de la sección: el patrón y todo lo que cuelga de él. La entrada del menú está activa en todas. */
  rutas: string[];
  /** Pestañas de la sección (vacío = sin barra de pestañas). */
  pestanas: PestanaSeccion[];
  /** Rutas de la sección donde no se pinta la barra de pestañas (flujos de revisión). */
  sinPestanas?: string[];
}

/**
 * Menú de Central: cinco secciones, una tabla. Alimenta el menú lateral y la barra de pestañas de cada sección.
 * Solo una entrada contiene «Catálogos». «Mi cuenta» (`/central/cuenta`) se abre desde el bloque del usuario.
 */
export const SECCIONES_MENU_CENTRAL: SeccionMenu[] = [
  { id: 'inicio', to: '/central', etiqueta: 'Inicio', icono: Home, end: true, rutas: [], pestanas: [] },
  {
    id: 'pedidos',
    to: '/central/solicitudes',
    etiqueta: 'Pedidos',
    icono: Inbox,
    insignia: 'pendientes',
    rutas: ['/central/solicitudes', '/central/carritos', '/central/pedidos-proveedores', '/central/pedidos-campana'],
    pestanas: [
      { to: '/central/solicitudes', etiqueta: 'Solicitudes', insignia: 'pendientes' },
      { to: '/central/carritos', etiqueta: 'Carritos guardados' },
      { to: '/central/pedidos-proveedores', etiqueta: 'A proveedores' },
      { to: '/central/pedidos-campana', etiqueta: 'De campaña' },
    ],
  },
  {
    id: 'catalogos',
    to: '/central/catalogos',
    etiqueta: 'Catálogos',
    icono: Library,
    insignia: 'catalogos',
    rutas: ['/central/catalogos', '/central/lotes', '/central/disponibles', '/central/vigencia', '/central/fotografias'],
    pestanas: [
      { to: '/central/catalogos', etiqueta: 'Tarifas' },
      { to: '/central/disponibles', etiqueta: 'Disponibles' },
      { to: '/central/fotografias', etiqueta: 'Fotografías' },
    ],
    // Revisar y publicar una tarifa es un flujo con su propia cabecera y pasos: sin pestañas encima.
    sinPestanas: ['/central/lotes', '/central/catalogos/nueva-carga'],
  },
  { id: 'cuadro-mando', to: '/central/cuadro-mando', etiqueta: 'Cuadro de mando', icono: BarChart3, rutas: ['/central/cuadro-mando'], pestanas: [] },
  {
    id: 'administracion',
    to: '/central/usuarios',
    etiqueta: 'Administración',
    icono: Settings,
    rutas: ['/central/usuarios', '/central/configuracion', '/central/rendimiento'],
    pestanas: [
      { to: '/central/usuarios', etiqueta: 'Usuarios' },
      { to: '/central/configuracion', etiqueta: 'Correo' },
      { to: '/central/rendimiento', etiqueta: 'Rendimiento' },
    ],
  },
];

const cuelga = (patron: string, pathname: string) => matchPath({ path: patron, end: false }, pathname) !== null;

/** Sección a la que pertenece una ruta de Central (`null` en «Mi cuenta» y rutas desconocidas). */
export function seccionDeRuta(pathname: string): SeccionMenu | null {
  const limpia = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (limpia === '/central') return SECCIONES_MENU_CENTRAL.find((s) => s.id === 'inicio') ?? null;
  return SECCIONES_MENU_CENTRAL.find((s) => s.rutas.some((r) => cuelga(r, limpia))) ?? null;
}

/** Sección cuya barra de pestañas toca pintar en esta ruta (`null` = ninguna). */
export function seccionConPestanas(pathname: string): SeccionMenu | null {
  const s = seccionDeRuta(pathname);
  if (!s || s.pestanas.length === 0) return null;
  return s.sinPestanas?.some((r) => cuelga(r, pathname)) ? null : s;
}
