import type { EstadoDemo, EstadoSolicitud, EventoSolicitud, Producto, Solicitud, VersionCatalogo } from './tipos';
import { versionVigente } from './catalogo';
import { esLoteEnCurso } from './lote-simulado';

export { versionVigente };

export function solicitudesDeGarden(estado: Pick<EstadoDemo, 'solicitudes'>, gardenId: string): Solicitud[] {
  return estado.solicitudes
    .filter((s) => s.gardenId === gardenId)
    .sort((a, b) => b.creadaEl.localeCompare(a.creadaEl) || b.numero.localeCompare(a.numero));
}

/** Una solicitud está abierta mientras no esté tramitada (recibida o en revisión). */
export function esAbierta(s: Pick<Solicitud, 'estado'>): boolean {
  return s.estado !== 'tramitada';
}
export function solicitudesAbiertas<T extends Pick<Solicitud, 'estado'>>(lista: readonly T[]): T[] {
  return lista.filter(esAbierta);
}

/** Una solicitud ajena responde igual que una inexistente. */
export function solicitudDeGarden(estado: Pick<EstadoDemo, 'solicitudes'>, gardenId: string, id: string): Solicitud | null {
  return estado.solicitudes.find((s) => s.id === id && s.gardenId === gardenId) ?? null;
}

export interface FiltroCentral {
  estado?: EstadoSolicitud | 'todas';
  gardenId?: string | 'todos';
}

/** Bandeja de Central: todas las solicitudes (la más reciente primero), filtradas por estado y garden. */
export function solicitudesCentral(estado: Pick<EstadoDemo, 'solicitudes'>, filtro: FiltroCentral = {}): Solicitud[] {
  return estado.solicitudes
    .filter((s) => (!filtro.estado || filtro.estado === 'todas' || s.estado === filtro.estado) && (!filtro.gardenId || filtro.gardenId === 'todos' || s.gardenId === filtro.gardenId))
    .sort((a, b) => b.creadaEl.localeCompare(a.creadaEl) || b.numero.localeCompare(a.numero));
}

/** Recuento por estado de TODA la bandeja (no depende del filtro de garden). */
export function recuentoPorEstado(estado: Pick<EstadoDemo, 'solicitudes'>): Record<EstadoSolicitud, number> {
  const r: Record<EstadoSolicitud, number> = { recibida: 0, en_revision: 0, tramitada: 0 };
  for (const s of estado.solicitudes) r[s.estado] += 1;
  return r;
}

/** Última nota registrada en la solicitud (la escribe Central), o null. */
export function ultimaNota(s: Pick<Solicitud, 'eventos'>): EventoSolicitud | null {
  return [...s.eventos].reverse().find((e) => e.tipo === 'nota') ?? null;
}

export function contadoresCentral(estado: Pick<EstadoDemo, 'solicitudes' | 'lotes'>) {
  const recibidas = estado.solicitudes.filter((s) => s.estado === 'recibida').length;
  const enRevision = estado.solicitudes.filter((s) => s.estado === 'en_revision').length;
  return {
    solicitudesPendientes: recibidas + enRevision,
    recibidas,
    lotesPorRevisar: estado.lotes.filter(esLoteEnCurso).length,
  };
}

export type BadgeProducto = 'nuevo_precio' | 'novedad';

/** «Nuevo precio» si el cambio es de la versión vigente; «Novedad» si el alta lo es y la versión es > 1. */
export function badgesProducto(p: Producto, version: VersionCatalogo | null): BadgeProducto[] {
  if (!version) return [];
  const b: BadgeProducto[] = [];
  if (p.cambioPrecioEnVersion === version.numero) b.push('nuevo_precio');
  if (p.altaEnVersion === version.numero && version.numero > 1) b.push('novedad');
  return b;
}

export interface PasoGuion {
  id: 'cargar' | 'publicar' | 'pedir' | 'seguir';
  hecho: boolean;
}

/** Los 4 pasos del guion, derivados de los datos (nunca de clics). */
export function pasoGuion(estado: EstadoDemo, proveedorGuionId: string): PasoGuion[] {
  // Un lote descartado no cuenta: la carga se tiró y no hay nada que publicar.
  const cargar = estado.lotes.some((l) => l.proveedorId === proveedorGuionId && l.estado !== 'descartado');
  const version = versionVigente(estado.catalogos, proveedorGuionId);
  const publicar = (version?.numero ?? 1) > 1;
  const pedidas = estado.solicitudes.filter((s) =>
    s.bloques.some((b) => b.proveedorId === proveedorGuionId && b.lineas.some((l) => l.versionTarifa > 1)),
  );
  return [
    { id: 'cargar', hecho: cargar },
    { id: 'publicar', hecho: cargar && publicar },
    { id: 'pedir', hecho: cargar && publicar && pedidas.length > 0 },
    { id: 'seguir', hecho: cargar && publicar && pedidas.some((s) => s.estado === 'tramitada') },
  ];
}
