import type { Campana, Propuesta } from '../data/campanas';

export interface FiltroPropuestas {
  proveedor?: string;
  formato?: string;
  mes?: string;
}

const unicos = (xs: string[]) => [...new Set(xs)];

/** Valores que ofrecen los filtros de una campaña, derivados de sus propuestas (la de mes solo si hay más de un mes). */
export function opcionesFiltro(c: Campana): { proveedores: string[]; formatos: string[]; meses: string[] } {
  return {
    proveedores: unicos(c.propuestas.map((x) => x.proveedor)).sort((a, b) => a.localeCompare(b, 'es')),
    formatos: unicos(c.propuestas.flatMap((x) => x.formatos.map((f) => f.formato))),
    meses: unicos(c.propuestas.flatMap((x) => (x.mes ? [x.mes] : []))),
  };
}

export function filtrarPropuestas(c: Campana, f: FiltroPropuestas): Propuesta[] {
  return c.propuestas.filter(
    (x) =>
      (!f.proveedor || x.proveedor === f.proveedor) &&
      (!f.formato || x.formatos.some((y) => y.formato === f.formato)) &&
      (!f.mes || x.mes === f.mes),
  );
}

export interface ResumenCampana {
  propuestas: number;
  proveedores: string[];
}

export function resumenCampana(c: Campana): ResumenCampana {
  return { propuestas: c.propuestas.length, proveedores: opcionesFiltro(c).proveedores };
}

/** Si la demo trae menos propuestas que el portal, la frase que lo cuenta; si no, null. */
export function textoAlcanceDemo(c: Campana): string | null {
  if (c.enPortal <= c.propuestas.length) return null;
  const parte = c.alcanceDemo ? `solo ${c.alcanceDemo}` : 'solo una parte';
  return `La demo trae ${parte}: ${c.propuestas.length} de las ${c.enPortal} propuestas de la campaña en el portal.`;
}

/** Plantas de una composición (suma de sus pisos) y número de pisos. */
export function totalesComposicion(pisos: readonly { cantidad: number }[]): { pisos: number; plantas: number } {
  return { pisos: pisos.length, plantas: pisos.reduce((a, p) => a + p.cantidad, 0) };
}
