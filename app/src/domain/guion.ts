import { loteEnCurso } from './lote-simulado';
import { pasoGuion, type PasoGuion } from './selectores';
import type { EstadoDemo } from './tipos';

/** Parámetro de URL del catálogo que limita la lista a nuevo precio y novedades. */
export const PARAM_NOVEDADES = 'novedades';

export type IdPasoGuion = PasoGuion['id'];
export type EstadoPaso = 'pendiente' | 'actual' | 'hecho';
export type PerfilGuion = 'central' | 'socio';

export interface PasoDelGuion {
  id: IdPasoGuion;
  /** Posición (1–4). */
  numero: number;
  estado: EstadoPaso;
}

export interface ProgresoGuion {
  pasos: PasoDelGuion[];
  hechos: number;
  total: number;
  /** El primer paso sin hacer, o null si el guion está completo. */
  actual: IdPasoGuion | null;
}

/** Los 4 pasos con su estado: hecho (derivado de los datos), actual (el primero sin hacer) o pendiente. */
export function progresoGuion(estado: EstadoDemo, proveedorGuionId: string): ProgresoGuion {
  const derivados = pasoGuion(estado, proveedorGuionId);
  const primero = derivados.findIndex((p) => !p.hecho);
  const pasos = derivados.map((p, i): PasoDelGuion => ({
    id: p.id,
    numero: i + 1,
    estado: p.hecho ? 'hecho' : i === primero ? 'actual' : 'pendiente',
  }));
  return { pasos, hechos: derivados.filter((p) => p.hecho).length, total: derivados.length, actual: primero === -1 ? null : (derivados[primero]?.id ?? null) };
}

/** Usuario de demo que corresponde a un perfil del guion: el de Central, o el del garden del guion. */
export function usuarioDelPerfil<U extends { id: string; rol: string; gardenId: string | null }>(
  perfil: PerfilGuion,
  usuarios: readonly U[],
  gardenGuionId: string,
): U | undefined {
  return usuarios.find((u) => (perfil === 'central' ? u.rol === 'central' : u.rol === 'socio' && u.gardenId === gardenGuionId));
}

export interface DestinoPaso {
  perfil: PerfilGuion;
  ruta: string;
}

/**
 * A dónde lleva el botón «Ir» de cada paso. El guion es una sugerencia: solo elige el perfil y el punto
 * de partida más útil según lo que ya hay hecho, no impide hacer otra cosa.
 */
export function destinoPaso(id: IdPasoGuion, estado: EstadoDemo, proveedorGuionId: string): DestinoPaso {
  const nueva = `/central/catalogos/nueva-carga?proveedor=${proveedorGuionId}`;
  const lotes = estado.lotes.filter((l) => l.proveedorId === proveedorGuionId && l.estado !== 'descartado');
  const ultimoLote = lotes[lotes.length - 1];
  const enCurso = loteEnCurso(estado.lotes, proveedorGuionId);
  const lote = enCurso ?? ultimoLote;
  const rutaLote = lote ? `/central/lotes/${lote.id}` : nueva;

  switch (id) {
    case 'cargar':
    case 'publicar':
      return { perfil: 'central', ruta: rutaLote };
    case 'pedir': {
      // Con una tarifa nueva publicada, el catálogo se abre filtrado a lo que ha cambiado (nuevo precio y novedades).
      const publicada = (estado.catalogos[proveedorGuionId]?.versiones.at(-1)?.numero ?? 1) > 1;
      return { perfil: 'socio', ruta: `/socio/proveedor/${proveedorGuionId}${publicada ? `?${PARAM_NOVEDADES}=1` : ''}` };
    }
    case 'seguir': {
      const conPrecioNuevo = estado.solicitudes.filter((s) =>
        s.bloques.some((b) => b.proveedorId === proveedorGuionId && b.lineas.some((l) => l.versionTarifa > 1)),
      );
      const abierta = conPrecioNuevo.find((s) => s.estado !== 'tramitada');
      if (abierta) return { perfil: 'central', ruta: `/central/solicitudes/${abierta.id}` };
      if (conPrecioNuevo.length > 0) return { perfil: 'socio', ruta: '/socio/solicitudes?pestana=historico' };
      return { perfil: 'central', ruta: '/central/solicitudes' };
    }
  }
}
