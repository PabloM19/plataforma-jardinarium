import type { SemillaProveedor } from '../data/esquema-semilla';
import { areaDeProveedor, type AreaId } from './areas';
import { sumar } from './dinero';
import { bloqueSinMercancia, porteBloque, subtotalBloque } from './solicitudes';
import type {
  BloqueSolicitud,
  Cent,
  EstadoDemo,
  EstadoPedidoProveedor,
  EventoPedido,
  LineaSolicitud,
  Solicitud,
} from './tipos';

type Proveedores = Readonly<Record<string, Pick<SemillaProveedor, 'id' | 'vertical'>>>;
type EstadoPedidos = Pick<EstadoDemo, 'solicitudes' | 'seguimientoPedidos'>;

/** Pedido que nace de un bloque con mercancía de una solicitud tramitada. Se deriva: no se guarda. */
export interface PedidoProveedor {
  numero: string;
  solicitudId: string;
  solicitudNumero: string;
  gardenId: string;
  proveedorId: string;
  proveedorNombre: string;
  area: AreaId;
  /** Fecha de tramitación de la solicitud. */
  creadoEl: string;
  creadoPor: string;
  lineas: LineaSolicitud[];
  mercancia: Cent;
  /** `null` = porte pendiente de confirmar. */
  porte: Cent | null;
  estado: EstadoPedidoProveedor;
  eventos: EventoPedido[];
}

const ORDEN: readonly EstadoPedidoProveedor[] = ['enviado', 'confirmado', 'servido'];

const ETIQUETA: Record<EstadoPedidoProveedor, string> = {
  enviado: 'Enviado al proveedor',
  confirmado: 'Confirmado por el proveedor',
  servido: 'Servido',
};
/** Estado equivalente en el portal actual (WooCommerce). */
const EQUIVALENCIA: Record<EstadoPedidoProveedor, string> = {
  enviado: 'Procesando',
  confirmado: 'Procesando',
  servido: 'Completado',
};

export function etiquetaEstadoPedido(e: EstadoPedidoProveedor): string {
  return ETIQUETA[e];
}
export function equivalenciaPortal(e: EstadoPedidoProveedor): string {
  return EQUIVALENCIA[e];
}
/** Estados a los que puede pasar un pedido: solo hacia delante. */
export function transicionesPedido(e: EstadoPedidoProveedor): EstadoPedidoProveedor[] {
  return ORDEN.slice(ORDEN.indexOf(e) + 1);
}

/** `PED-` + parte numérica de la solicitud (`2026-0002`) + posición del bloque (empezando en 1). */
export function numeroPedidoProveedor(s: Pick<Solicitud, 'numero' | 'bloques'>, proveedorId: string): string {
  const posicion = s.bloques.findIndex((b) => b.proveedorId === proveedorId);
  if (posicion < 0) throw new Error(`La solicitud ${s.numero} no tiene bloque de ${proveedorId}`);
  return `PED-${s.numero.replace(/^SOL-/, '')}-${posicion + 1}`;
}

function estadoDe(eventos: readonly EventoPedido[]): EstadoPedidoProveedor {
  return [...eventos].reverse().find((e) => e.tipo === 'estado' && e.estado)?.estado ?? 'enviado';
}

function pedidoDeBloque(s: Solicitud, b: BloqueSolicitud, seguimiento: EstadoDemo['seguimientoPedidos'], proveedores: Proveedores): PedidoProveedor {
  const proveedor = proveedores[b.proveedorId];
  if (!proveedor) throw new Error(`Proveedor desconocido: ${b.proveedorId}`);
  const numero = numeroPedidoProveedor(s, b.proveedorId);
  const tramitada = [...s.eventos].reverse().find((e) => e.tipo === 'estado' && e.estado === 'tramitada');
  const eventos = seguimiento[numero] ?? [];
  return {
    numero,
    solicitudId: s.id,
    solicitudNumero: s.numero,
    gardenId: s.gardenId,
    proveedorId: b.proveedorId,
    proveedorNombre: b.proveedorNombre,
    area: areaDeProveedor(proveedor).id,
    creadoEl: tramitada?.el ?? s.creadaEl,
    creadoPor: tramitada?.por ?? '',
    lineas: b.lineas.filter((l) => l.formatosActuales > 0),
    mercancia: subtotalBloque(b),
    porte: porteBloque(b),
    estado: estadoDe(eventos),
    eventos,
  };
}

/** Pedidos de una solicitud: solo si está tramitada, uno por bloque con mercancía servida. */
export function pedidosDeSolicitud(s: Solicitud, seguimiento: EstadoDemo['seguimientoPedidos'], proveedores: Proveedores): PedidoProveedor[] {
  if (s.estado !== 'tramitada') return [];
  return s.bloques.filter((b) => !bloqueSinMercancia(b)).map((b) => pedidoDeBloque(s, b, seguimiento, proveedores));
}

export interface FiltroPedidos {
  /** `AAAA-MM-DD`, ambos incluidos. */
  desde?: string;
  hasta?: string;
  proveedorId?: string;
  gardenId?: string;
  area?: AreaId | 'todas';
}

/** Todos los pedidos a proveedores (el más reciente primero), con los filtros indicados. */
export function pedidosAProveedor(estado: EstadoPedidos, proveedores: Proveedores, filtro: FiltroPedidos = {}): PedidoProveedor[] {
  return estado.solicitudes
    .flatMap((s) => pedidosDeSolicitud(s, estado.seguimientoPedidos, proveedores))
    .filter((p) => {
      const dia = p.creadoEl.slice(0, 10);
      return (
        (!filtro.desde || dia >= filtro.desde) &&
        (!filtro.hasta || dia <= filtro.hasta) &&
        (!filtro.proveedorId || p.proveedorId === filtro.proveedorId) &&
        (!filtro.gardenId || p.gardenId === filtro.gardenId) &&
        (!filtro.area || filtro.area === 'todas' || p.area === filtro.area)
      );
    })
    .sort((a, b) => b.creadoEl.localeCompare(a.creadoEl) || b.numero.localeCompare(a.numero));
}

/** Pedidos de un garden (cualquiera de sus solicitudes): el socio solo lee lo suyo. */
export function pedidosDeGarden(estado: EstadoPedidos, proveedores: Proveedores, gardenId: string): PedidoProveedor[] {
  return pedidosAProveedor(estado, proveedores, { gardenId });
}

export interface ResumenPedidos {
  pedidos: number;
  socios: number;
  /** Mercancía neta de los pedidos (sin portes). */
  importe: Cent;
}
export function resumenPedidos(lista: readonly PedidoProveedor[]): ResumenPedidos {
  return {
    pedidos: lista.length,
    socios: new Set(lista.map((p) => p.gardenId)).size,
    importe: sumar(lista.map((p) => p.mercancia)),
  };
}

/** Seguimiento a mostrar: el pedido nace «Enviado al proveedor» al tramitar la solicitud, y a partir de ahí, sus eventos. */
export function historialPedido(p: Pick<PedidoProveedor, 'creadoEl' | 'creadoPor' | 'eventos'>): EventoPedido[] {
  return [{ tipo: 'estado', estado: 'enviado', el: p.creadoEl, por: p.creadoPor }, ...p.eventos];
}

function buscar(estado: EstadoPedidos, proveedores: Proveedores, numero: string): PedidoProveedor {
  const p = pedidosAProveedor(estado, proveedores).find((x) => x.numero === numero);
  if (!p) throw new Error('Pedido no encontrado');
  return p;
}

/** Cambia el estado de un pedido (solo hacia delante). */
export function cambiarEstadoPedido<E extends EstadoPedidos>(
  estado: E,
  proveedores: Proveedores,
  numero: string,
  nuevo: EstadoPedidoProveedor,
  el: string,
  por: string,
): E {
  const p = buscar(estado, proveedores, numero);
  if (!transicionesPedido(p.estado).includes(nuevo)) throw new Error(`Transición no permitida: ${p.estado} → ${nuevo}`);
  const evento: EventoPedido = { tipo: 'estado', estado: nuevo, el, por };
  return { ...estado, seguimientoPedidos: { ...estado.seguimientoPedidos, [numero]: [...p.eventos, evento] } };
}

/** Anota un reenvío al proveedor. En la demo no se envía ningún correo. */
export function reenviarPedido<E extends EstadoPedidos>(estado: E, proveedores: Proveedores, numero: string, el: string, por: string): E {
  const p = buscar(estado, proveedores, numero);
  const evento: EventoPedido = { tipo: 'reenvio', el, por };
  return { ...estado, seguimientoPedidos: { ...estado.seguimientoPedidos, [numero]: [...p.eventos, evento] } };
}

/** `AAAA-MM-DD` válido (existe en el calendario) o `undefined`: sanea el filtro de fechas que llega por la URL. */
export function fechaFiltroValida(texto: string | null | undefined): string | undefined {
  if (!texto || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return undefined;
  const d = new Date(`${texto}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texto ? texto : undefined;
}
