import type { SemillaProveedor, Vertical } from '../data/esquema-semilla';

/** Área de compra del socio: una entrada del inicio y un ámbito del buscador. */
export interface Area {
  id: Vertical;
  nombre: string;
  ruta: string;
  /** Lo que hace el socio al entrar («Ver catálogos», «Ver disponibles»). */
  verbo: string;
}

/** Áreas actuales de la demo (Brico y Deco aún van juntos; la Fase 9 las separa). */
export const AREAS: readonly Area[] = [
  { id: 'brico', nombre: 'Brico/Deco', ruta: '/socio/brico', verbo: 'Ver catálogos' },
  { id: 'planta', nombre: 'Planta Viva', ruta: '/socio/planta', verbo: 'Ver disponibles' },
];

/** Área a la que pertenece un proveedor. */
export function areaDeProveedor(p: Pick<SemillaProveedor, 'vertical'>): Area | undefined {
  return AREAS.find((a) => a.id === p.vertical);
}
