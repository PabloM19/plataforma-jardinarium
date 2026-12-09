import type { SemillaProveedor } from '../data/esquema-semilla';
import { proveedoresDeco } from '../data/escenario-demo';

export type AreaId = 'brico' | 'deco' | 'planta';

/** Área de compra del socio: una entrada del inicio y un ámbito del buscador. */
export interface Area {
  id: AreaId;
  nombre: string;
  ruta: string;
  /** Lo que hace el socio al entrar («Ver catálogos», «Ver disponibles»). */
  verbo: string;
  /** Cómo se rotula en Central el trabajo de cargar la tarifa de un proveedor de esta área. */
  tarifa: string;
  /** Descripción del directorio del área. */
  descripcion: string;
  /** ¿Admite «Pedido por escáner»? Solo Brico y Deco: Planta Viva se pide por disponible. */
  escaner: boolean;
}

/** Las tres entradas del portal: Brico, Deco y Planta Viva. */
export const AREAS: readonly Area[] = [
  {
    id: 'brico',
    nombre: 'Brico',
    ruta: '/socio/brico',
    verbo: 'Ver catálogos',
    tarifa: 'Tarifa Brico',
    descripcion: 'Proveedores de herramienta, jardinería y accesorios. Cada tarifa lleva su fecha de actualización.',
    escaner: true,
  },
  {
    id: 'deco',
    nombre: 'Deco',
    ruta: '/socio/deco',
    verbo: 'Ver catálogos',
    tarifa: 'Tarifa Deco',
    descripcion: 'Proveedores de macetas y decoración. Cada tarifa lleva su fecha de actualización.',
    escaner: true,
  },
  {
    id: 'planta',
    nombre: 'Planta Viva',
    ruta: '/socio/planta',
    verbo: 'Ver disponibles',
    tarifa: 'Tarifa de vivero',
    descripcion: 'Viveros con disponible de planta. El disponible es una foto fechada del vivero; Central confirma al tramitar.',
    escaner: false,
  },
];

/** Área a la que pertenece un proveedor: vivero → Planta Viva; los de `proveedoresDeco` → Deco; el resto, Brico. */
export function areaDeProveedor(p: Pick<SemillaProveedor, 'id' | 'vertical'>): Area {
  const id: AreaId = p.vertical === 'planta' ? 'planta' : proveedoresDeco.includes(p.id) ? 'deco' : 'brico';
  return AREAS.find((a) => a.id === id)!;
}

/** Área por identificador (undefined si no existe). */
export function areaPorId(id: string): Area | undefined {
  return AREAS.find((a) => a.id === id);
}

/** ¿El proveedor pertenece al ámbito indicado («todas» incluye a todos)? */
export function enAmbito(p: Pick<SemillaProveedor, 'id' | 'vertical'>, ambito: 'todas' | AreaId): boolean {
  return ambito === 'todas' || areaDeProveedor(p).id === ambito;
}
