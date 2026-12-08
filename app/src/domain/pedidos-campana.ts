import { CAMPANAS, type Campana, type Propuesta } from '../data/campanas';
import { sumar } from './dinero';
import type { Cent, EstadoDemo, LineaPedidoCampana, PedidoCampana } from './tipos';

export type SeleccionCampana = Pick<LineaPedidoCampana, 'propuestaId' | 'formato' | 'cantidad'>;

export function campanaPorId(id: string): Campana | undefined {
  return CAMPANAS.find((c) => c.id === id);
}

export function propuestaPorId(campanaId: string, propuestaId: string): Propuesta | undefined {
  return campanaPorId(campanaId)?.propuestas.find((x) => x.id === propuestaId);
}

/** `CAM-2026-0003`: correlativo por pedido, con el año del envío (igual que `SOL-…`). */
export function numeroPedidoCampana(el: string, orden: number): string {
  return `CAM-${new Date(el).getUTCFullYear()}-${String(orden).padStart(4, '0')}`;
}

/** Importe de una línea con precio (céntimos); `null` si el importe está por confirmar. */
export function importeLinea(l: Pick<LineaPedidoCampana, 'precio' | 'cantidad'>): Cent | null {
  return l.precio === null ? null : l.precio * l.cantidad;
}

/** Suma de las líneas con precio × cantidad (las de importe a confirmar no suman). */
export function importeLineas(lineas: readonly Pick<LineaPedidoCampana, 'precio' | 'cantidad'>[]): Cent {
  return sumar(lineas.map((l) => importeLinea(l) ?? 0));
}

/** Líneas con el importe por confirmar. */
export function lineasAConfirmar(lineas: readonly Pick<LineaPedidoCampana, 'precio'>[]): number {
  return lineas.filter((l) => l.precio === null).length;
}

/** Propuestas distintas del pedido. */
export function propuestasDelPedido(p: Pick<PedidoCampana, 'lineas'>): number {
  return new Set(p.lineas.map((l) => l.propuestaId)).size;
}

/** Precio por formato de una propuesta (`null` si está por confirmar o el formato no existe). */
export function precioDeFormato(propuesta: Propuesta, formato: string): Cent | null {
  return propuesta.formatos.find((f) => f.formato === formato)?.precio ?? null;
}

interface DatosPedidoCampana {
  gardenId: string;
  campanaId: string;
  lineas: readonly SeleccionCampana[];
  el: string;
}

/** Crea el pedido congelando el precio que se vio en la campaña. Valida campaña, propuestas, formatos y cantidades. */
export function crearPedidoCampana(estado: EstadoDemo, d: DatosPedidoCampana): { estado: EstadoDemo; pedido: PedidoCampana } {
  const campana = campanaPorId(d.campanaId);
  if (!campana) throw new Error('Campaña no encontrada');
  if (d.lineas.length === 0) throw new Error('El pedido de campaña está vacío');
  const lineas = d.lineas.map((l): LineaPedidoCampana => {
    const propuesta = campana.propuestas.find((x) => x.id === l.propuestaId);
    if (!propuesta?.formatos.some((f) => f.formato === l.formato)) throw new Error('Propuesta o formato no encontrado en la campaña');
    if (!Number.isInteger(l.cantidad) || l.cantidad < 1) throw new Error('La cantidad debe ser un entero de al menos 1');
    return { propuestaId: l.propuestaId, formato: l.formato, cantidad: l.cantidad, precio: precioDeFormato(propuesta, l.formato) };
  });
  const orden = estado.pedidosCampana.length + 1;
  const numero = numeroPedidoCampana(d.el, orden);
  const pedido: PedidoCampana = { id: numero, numero, gardenId: d.gardenId, campanaId: d.campanaId, creadoEl: d.el, lineas };
  return { estado: { ...estado, pedidosCampana: [...estado.pedidosCampana, pedido] }, pedido };
}

/** Pedidos de campaña de un garden, el más reciente primero: el socio solo lee lo suyo. */
export function pedidosCampanaDeGarden(estado: Pick<EstadoDemo, 'pedidosCampana'>, gardenId: string): PedidoCampana[] {
  return estado.pedidosCampana.filter((p) => p.gardenId === gardenId).sort(masReciente);
}

/** Todos los pedidos de campaña, el más reciente primero (vista de Central). */
export function pedidosCampanaCentral(estado: Pick<EstadoDemo, 'pedidosCampana'>): PedidoCampana[] {
  return [...estado.pedidosCampana].sort(masReciente);
}

const masReciente = (a: PedidoCampana, b: PedidoCampana) => b.creadoEl.localeCompare(a.creadoEl) || b.numero.localeCompare(a.numero);

export interface ResumenPedidosCampana {
  pedidos: number;
  socios: number;
  importe: Cent;
  aConfirmar: number;
}

export function resumenPedidosCampana(lista: readonly PedidoCampana[]): ResumenPedidosCampana {
  const lineas = lista.flatMap((p) => p.lineas);
  return {
    pedidos: lista.length,
    socios: new Set(lista.map((p) => p.gardenId)).size,
    importe: importeLineas(lineas),
    aConfirmar: lineasAConfirmar(lineas),
  };
}

/** Clave de una línea de la selección de una campaña: propuesta y formato. */
export const claveLineaCampana = (propuestaId: string, formato: string) => `${propuestaId}|${formato}`;

/** Líneas de una selección {clave → cantidad}, en el orden de la campaña y con el precio que muestra hoy. Ignora cantidades < 1. */
export function lineasDeSeleccion(campana: Campana, seleccion: Record<string, number>): LineaPedidoCampana[] {
  return campana.propuestas.flatMap((x) =>
    x.formatos.flatMap((f) => {
      const cantidad = seleccion[claveLineaCampana(x.id, f.formato)] ?? 0;
      return cantidad >= 1 ? [{ propuestaId: x.id, formato: f.formato, cantidad, precio: f.precio }] : [];
    }),
  );
}
