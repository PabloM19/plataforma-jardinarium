import { formatEuros, totalLinea } from './dinero';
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

/** Formatos que aún se pueden añadir: el tope del artículo menos lo que ya hay en el pedido. */
export function restoAnadible(p: ConFormato, enPedido = 0): number {
  return Math.max(0, maxFormatos(p) - normalizarFormatos(enPedido));
}

/** Por qué no se puede añadir nada («Sin disponible» o máximo ya cubierto); null si se puede. */
export function motivoSinCantidad(p: ConFormato, enPedido = 0): string | null {
  if (maxFormatos(p) < 1) return 'Sin disponible';
  if (restoAnadible(p, enPedido) < 1) return 'Ya tienes el máximo en tu pedido';
  return null;
}

/** Cantidad con la que arrancan ficha y tarjeta: 1 formato si queda resto por añadir; si no, 0. */
export function cantidadInicial(p: ConFormato, enPedido = 0): number {
  return restoAnadible(p, enPedido) >= 1 ? 1 : 0;
}

/** Regla única para añadir: entero entre 1 y lo que queda por añadir del artículo. */
export function puedeAnadir(formatos: number, p: ConFormato, enPedido = 0): boolean {
  return Number.isInteger(formatos) && formatos >= 1 && formatos <= restoAnadible(p, enPedido);
}

/** Texto del botón de añadir: «Añadir 1 caja · 181,10 €», «Elige una cantidad», «Sin disponible» o el máximo ya cubierto. */
export function textoAnadir(formatos: number, p: Pick<Producto, 'formato' | 'disponible' | 'equivalencias' | 'precioNeto'>, enPedido = 0): string {
  const motivo = motivoSinCantidad(p, enPedido);
  if (motivo) return motivo;
  if (!puedeAnadir(formatos, p, enPedido)) return 'Elige una cantidad';
  return `Añadir ${formatNumero(formatos)} ${nombreFormato(p, formatos)} · ${formatEuros(totalLinea(p.precioNeto, p.formato.unidades, formatos))}`;
}

/** Aviso tras añadir cuando entró menos de lo pedido (o nada); null si entró todo. */
export function avisoRecorte(pedidos: number, anadidos: number, p: Pick<Producto, 'formato'>, avisoDominio: string | null): string | null {
  if (anadidos >= pedidos) return avisoDominio;
  const entro = anadidos > 0 ? `Solo se ha añadido ${formatNumero(anadidos)} ${nombreFormato(p, anadidos)}.` : 'No se ha añadido nada al pedido.';
  return `${entro} ${avisoDominio ?? ''}`.trim();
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
  const aviso = `Solo caben ${formatNumero(tope)} ${nombreFormato(p, tope)}. ${textoDisponible(p) ?? ''}`.trim();
  return { formatos: tope, aviso };
}

/** Cantidad que sale de teclear o pulsar en el campo: entera, ≥ mínimo y ≤ lo que queda por añadir; con aviso si se recorta. */
export function ajustarCantidadCampo(
  n: number,
  p: ConFormato,
  { enPedido = 0, minimo = 0, actual = 0 }: { enPedido?: number; minimo?: number; actual?: number } = {},
): { formatos: number; aviso: string | null } {
  // Reducir una cantidad que ya existe nunca se recorta ni se bloquea, aunque el disponible haya bajado.
  const pedido = Math.max(normalizarFormatos(n), minimo);
  if (pedido <= normalizarFormatos(actual)) return { formatos: pedido, aviso: null };
  const r = ajustarAPermitido(pedido, p);
  const tope = restoAnadible(p, enPedido);
  if (r.formatos <= tope) return r;
  const ya = normalizarFormatos(enPedido);
  return { formatos: tope, aviso: `Ya tienes ${formatNumero(ya)} ${nombreFormato(p, ya)} en el pedido: puedes añadir ${formatNumero(tope)} más.` };
}

/** El campo no admite escribir: no queda nada que añadir y tampoco hay una cantidad por encima del mínimo que reducir. */
export function campoBloqueado(p: ConFormato, actual: number, enPedido = 0, minimo = 0): boolean {
  return motivoSinCantidad(p, enPedido) !== null && normalizarFormatos(actual) <= minimo;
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

/** «caja» / «cajas» según el tipo de formato y la cantidad (por defecto, plural). */
export function nombreFormatoTipo(tipo: Producto['formato']['tipo'], n = 2): string {
  const [sing, pl] = NOMBRE_FORMATO[tipo];
  return n === 1 ? sing : pl;
}

/** «caja» / «cajas» según la cantidad (por defecto, plural). */
export function nombreFormato(p: Pick<Producto, 'formato'>, n = 2): string {
  return nombreFormatoTipo(p.formato.tipo, n);
}

/** «Línea no servida · 1 → 0 cajas»: lo que lee quien ve una línea que Central ha dejado a 0. */
export function textoLineaNoServida(solicitados: number, tipo: Producto['formato']['tipo']): string {
  return `Línea no servida · ${formatNumero(solicitados)} → 0 ${nombreFormatoTipo(tipo, 0)}`;
}

/** Referencia logística fija: «1 piso = 6 cajas · 1 carry = 7 pisos». null si no hay equivalencias. */
export function referenciaLogistica(p: Pick<Producto, 'equivalencias' | 'formato'>): string | null {
  const e = p.equivalencias;
  if (!e) return null;
  const partes: string[] = [];
  if (e.cajasPorPiso) partes.push(`1 piso = ${plural(e.cajasPorPiso, 'caja', 'cajas')}`);
  else if (e.plantasPorPiso) partes.push(`1 piso = ${plural(e.plantasPorPiso, 'planta', 'plantas')}`);
  if (e.cajasPorPiso && e.pisosPorCarry) partes.push(`1 carry = ${plural(e.pisosPorCarry, 'piso', 'pisos')}`);
  else if (e.plantasPorCarry) partes.push(`1 carry = ${plural(e.plantasPorCarry, 'planta', 'plantas')}`);
  return partes.length ? partes.join(' · ') : null;
}

/**
 * Equivalencia legible de una cantidad: unidades y, de la logística, solo pisos o carries COMPLETOS
 * (≥ 1). Si no llega a un piso, «menos de un piso». Nada de fracciones.
 */
export function equivalenciaCompleta(formatos: number, p: ConFormato): string | null {
  const n = normalizarFormatos(formatos);
  const u = unidades(n, p);
  const e = p.equivalencias;
  const partes: string[] = [];
  const [sing, pl] = NOMBRE_FORMATO[p.formato.tipo];
  if (p.formato.unidades > 1) partes.push(`${plural(n, sing, pl)} = ${formatNumero(u)} ud`);
  let pisos: number | null = null;
  if (e?.cajasPorPiso) pisos = n / e.cajasPorPiso;
  else if (e?.plantasPorPiso) pisos = u / e.plantasPorPiso;
  let carries: number | null = null;
  if (e?.cajasPorPiso && e.pisosPorCarry) carries = n / e.cajasPorPiso / e.pisosPorCarry;
  else if (e?.plantasPorCarry) carries = u / e.plantasPorCarry;
  const EPS = 1e-9;
  if (pisos !== null && n > 0) {
    const pisosCompletos = Math.floor(pisos + EPS);
    if (pisosCompletos < 1) partes.push('menos de un piso');
    else partes.push(`${plural(pisosCompletos, 'piso completo', 'pisos completos')}`);
  }
  if (carries !== null && carries + EPS >= 1) partes.push(plural(Math.floor(carries + EPS), 'carry completo', 'carries completos'));
  return partes.length ? partes.join(' · ') : null;
}
