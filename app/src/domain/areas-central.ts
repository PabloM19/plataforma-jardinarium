import { CAMPANAS } from '../data/campanas';
import type { SemillaProveedor } from '../data/esquema-semilla';
import { areaDeProveedor, type AreaId } from './areas';
import { versionVigente } from './catalogo';
import type { EstadoDemo } from './tipos';
import { filasVigencia, resumenVigencia } from './vigencia';

export type DatosAreasCentral = Pick<EstadoDemo, 'catalogos' | 'pedidosCampana' | 'disponiblesActualizadosEl'>;

/** Estado de Brico o Deco en Central: proveedores y la tarifa vigente más reciente (ISO) si alguna tiene fecha. */
export interface EstadoAreaTarifa {
  area: Extract<AreaId, 'brico' | 'deco'>;
  proveedores: number;
  tarifaMasRecienteEl: string | null;
}
export interface EstadoAreasCentral {
  brico: EstadoAreaTarifa;
  deco: EstadoAreaTarifa;
  /** Planta Viva: viveros con disponible y cuántos vencen pronto (aún dentro de plazo) o están fuera de plazo. */
  planta: { viveros: number; vencenPronto: number; fueraDePlazo: number };
  campanas: { campanas: number; pedidos: number };
}

/** Resumen por área para el inicio de Central; todo derivado del estado, de la semilla y de `ahora`. */
export function estadoAreasCentral(
  estado: DatosAreasCentral,
  proveedores: Readonly<Record<string, Pick<SemillaProveedor, 'id' | 'vertical'>>>,
  ahora: string,
): EstadoAreasCentral {
  const tarifa = (area: 'brico' | 'deco'): EstadoAreaTarifa => {
    const propios = Object.values(proveedores).filter((p) => areaDeProveedor(p).id === area);
    const fechas = propios.map((p) => versionVigente(estado.catalogos, p.id)?.publicadaEl).filter((f): f is string => !!f);
    return { area, proveedores: propios.length, tarifaMasRecienteEl: fechas.length ? fechas.reduce((a, b) => (a >= b ? a : b)) : null };
  };
  const filas = filasVigencia(estado, ahora);
  const r = resumenVigencia(filas);
  return {
    brico: tarifa('brico'),
    deco: tarifa('deco'),
    planta: { viveros: filas.length, vencenPronto: r.vencenPronto, fueraDePlazo: r.fueraDePlazo },
    campanas: { campanas: CAMPANAS.length, pedidos: estado.pedidosCampana.length },
  };
}
