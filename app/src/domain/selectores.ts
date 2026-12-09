import type { SemillaProveedor } from '../data/esquema-semilla';
import type { EstadoDemo, EstadoSolicitud, EventoSolicitud, Lote, Producto, Solicitud, VersionCatalogo } from './tipos';
import { gardenPorId } from '../data/escenario-demo';
import { normalizarTexto, terminosBusqueda } from './busqueda';
import { versionVigente } from './catalogo';
import { esLoteEnCurso, recuentosLote } from './lote-simulado';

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
  /** `pendientes` = recibida o en revisión (lo que Central tiene por tramitar). */
  estado?: EstadoSolicitud | 'pendientes' | 'todas';
  gardenId?: string | 'todos';
  /** Texto libre: número, garden o proveedor, sin tildes ni mayúsculas y con coincidencia parcial. */
  texto?: string;
}

/** Texto en el que busca el filtro de Central: número, garden y proveedores de la solicitud. */
function textoSolicitud(s: Solicitud): string {
  return [s.numero, gardenPorId(s.gardenId)?.nombre ?? '', ...s.bloques.map((b) => b.proveedorNombre)].join(' ');
}

function coincideEstado(s: Pick<Solicitud, 'estado'>, estado: FiltroCentral['estado']): boolean {
  if (!estado || estado === 'todas') return true;
  return estado === 'pendientes' ? esAbierta(s) : s.estado === estado;
}

/** Bandeja de Central: todas las solicitudes (la más reciente primero), filtradas por estado, garden y texto. */
export function solicitudesCentral(estado: Pick<EstadoDemo, 'solicitudes'>, filtro: FiltroCentral = {}): Solicitud[] {
  const terminos = terminosBusqueda(filtro.texto ?? '');
  return estado.solicitudes
    .filter((s) => coincideEstado(s, filtro.estado) && (!filtro.gardenId || filtro.gardenId === 'todos' || s.gardenId === filtro.gardenId))
    .filter((s) => {
      if (terminos.length === 0) return true;
      // El tope de longitud es de la consulta, no del texto en que se busca: una solicitud con muchos proveedores no pierde el último.
      const texto = normalizarTexto(textoSolicitud(s));
      return terminos.every((t) => texto.includes(t));
    })
    .sort((a, b) => b.creadaEl.localeCompare(a.creadaEl) || b.numero.localeCompare(a.numero));
}

export interface TarifaPorRevisar {
  lote: Lote;
  proveedorNombre: string;
  incidenciasPendientes: number;
}

/** Cargas de tarifa en curso (procesando o en revisión) con su proveedor y las incidencias que faltan por decidir. */
export function tarifasPorRevisar(
  estado: Pick<EstadoDemo, 'lotes'>,
  proveedores: Readonly<Record<string, Pick<SemillaProveedor, 'nombre'>>>,
): TarifaPorRevisar[] {
  return estado.lotes.filter(esLoteEnCurso).map((lote) => ({
    lote,
    proveedorNombre: proveedores[lote.proveedorId]?.nombre ?? lote.proveedorId,
    incidenciasPendientes: recuentosLote(lote.filas).incidenciasPendientes,
  }));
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
