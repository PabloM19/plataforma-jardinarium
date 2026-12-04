import type { SemillaArticulo, SemillaPortal, SemillaPortalCompacta } from './esquema-semilla';

/** Restituye las claves que `construir-semilla.ts` omite del JSON por tamaño. */
export function hidratarSemilla(c: SemillaPortalCompacta): SemillaPortal {
  return {
    ...c,
    articulos: c.articulos.map(
      (a): SemillaArticulo => ({
        ...a,
        ean: a.ean ?? null,
        nombreBotanico: a.nombreBotanico ?? null,
        descripcion: a.descripcion ?? null,
        atributos: a.atributos ?? {},
        pvp: a.pvp ?? null,
        equivalencias: a.equivalencias ?? null,
        disponible: a.disponible ?? null,
        reservadoParaAlta: a.reservadoParaAlta ?? false,
        destacado: a.destacado ?? false,
        outlet: a.outlet ?? false,
      }),
    ),
  };
}

/**
 * Carga la semilla real (≈4.800 artículos) como chunk aparte: no entra en el bundle principal.
 * La pantalla de carga de la Fase 2 espera a esta promesa.
 */
export async function cargarSemillaPortal(): Promise<SemillaPortal> {
  const modulo = await import('./semilla-portal.json');
  return hidratarSemilla(modulo.default as unknown as SemillaPortalCompacta);
}
