import { formatFecha, formatNumero } from './fechas';
import type { Producto } from './tipos';

type ConFormato = Pick<Producto, 'formato' | 'disponible' | 'equivalencias'>;

/** Entero ≥ 0 (NaN, negativos y decimales no son cantidades válidas de formatos). */
export function normalizarFormatos(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.floor(n));
}

/** Unidades que hay en el formato (unidad = 1). */
export function unidades(formatos: number, p: Pick<Producto, 'formato'>): number {
  return formatos * p.formato.unidades;
}

/** Disponible expresado en unidades; `Infinity` si no hay dato (sin disponible = sin tope). */
export function unidadesDisponibles(p: ConFormato): number {
  if (!p.disponible) return Infinity;
  return p.disponible.unidad === 'cajas' ? p.disponible.cantidad * p.formato.unidades : p.disponible.cantidad;
}

/** Tope de formatos comprables: floor(disponible en unidades / unidades del formato). */
export function maxFormatos(p: ConFormato): number {
  const disp = unidadesDisponibles(p);
  return disp === Infinity ? Infinity : Math.floor(disp / p.formato.unidades);
}

/** «Disponible según vivero a DD/MM/AAAA. Central confirma al tramitar»; null si no hay dato. */
export function textoDisponible(p: Pick<Producto, 'disponible'>): string | null {
  if (!p.disponible) return null;
  return `Disponible según vivero a ${formatFecha(p.disponible.fecha)}. Central confirma al tramitar`;
}

export function ajustarAPermitido(n: number, p: ConFormato): { formatos: number; aviso: string | null } {
  const pedido = normalizarFormatos(n);
  const tope = maxFormatos(p);
  if (pedido <= tope) return { formatos: pedido, aviso: null };
  const aviso = `Solo caben ${formatNumero(tope)} ${tope === 1 ? 'formato' : 'formatos'}. ${textoDisponible(p) ?? ''}`.trim();
  return { formatos: tope, aviso };
}

const NOMBRE_FORMATO = {
  unidad: ['unidad', 'unidades'],
  pack: ['pack', 'packs'],
  caja: ['caja', 'cajas'],
  bandeja: ['bandeja', 'bandejas'],
} as const;

function plural(n: number, singular: string, pl: string): string {
  return `${formatNumero(n)} ${n === 1 ? singular : pl}`;
}

/**
 * «2 cajas = 48 ud · 0,5 pisos». Piso y carry NUNCA son formatos comprables: solo se muestran aquí.
 * Devuelve null cuando no hay nada que aclarar (unidad suelta sin logística).
 */
export function equivalencia(formatos: number, p: ConFormato): string | null {
  const n = normalizarFormatos(formatos);
  const u = unidades(n, p);
  const e = p.equivalencias;
  const partes: string[] = [];
  const [sing, pl] = NOMBRE_FORMATO[p.formato.tipo];
  if (p.formato.unidades > 1) partes.push(`${plural(n, sing, pl)} = ${formatNumero(u)} ud`);

  let pisos: number | null = null;
  if (e?.cajasPorPiso) pisos = n / e.cajasPorPiso;
  else if (e?.plantasPorPiso) pisos = u / e.plantasPorPiso;
  if (pisos !== null) partes.push(plural(pisos, 'piso', 'pisos'));

  let carries: number | null = null;
  if (e?.cajasPorPiso && e.pisosPorCarry) carries = n / e.cajasPorPiso / e.pisosPorCarry;
  else if (e?.plantasPorCarry) carries = u / e.plantasPorCarry;
  if (carries !== null) partes.push(plural(carries, 'carry', 'carries'));

  return partes.length ? partes.join(' · ') : null;
}
