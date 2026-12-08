import { CAMPANAS } from '../data/campanas';
import { DISPONIBLES_VIVERO } from '../data/disponibles-vivero';
import { gardenPorId } from '../data/escenario-demo';
import { HISTORICO_DEMO, type MesHistorico } from '../data/historico-demo';
import type { SemillaProveedor } from '../data/esquema-semilla';
import { AREAS, type AreaId } from './areas';
import { sumar } from './dinero';
import { pedidosCampanaCentral, resumenPedidosCampana, type ResumenPedidosCampana } from './pedidos-campana';
import { pedidosAProveedor, resumenPedidos, type PedidoProveedor, type ResumenPedidos } from './pedidos-proveedor';
import type { Cent, EstadoDemo } from './tipos';

type Proveedores = Readonly<Record<string, Pick<SemillaProveedor, 'id' | 'vertical'>>>;
export type DatosCuadro = Pick<EstadoDemo, 'solicitudes' | 'seguimientoPedidos' | 'pedidosCampana' | 'disponiblesActualizadosEl'>;

/** Los pedidos a proveedores del estado: la misma lista que «Pedidos a proveedores», sin filtros. */
export function pedidosDelCuadro(estado: DatosCuadro, proveedores: Proveedores): PedidoProveedor[] {
  return pedidosAProveedor(estado, proveedores);
}

export interface IndicadoresCuadro {
  proveedores: ResumenPedidos;
  campanas: ResumenPedidosCampana;
}
/** Los seis indicadores: reutilizan los resúmenes de las dos pantallas de pedidos (mismas cifras). */
export function indicadores(estado: DatosCuadro, proveedores: Proveedores): IndicadoresCuadro {
  return {
    proveedores: resumenPedidos(pedidosDelCuadro(estado, proveedores)),
    campanas: resumenPedidosCampana(pedidosCampanaCentral(estado)),
  };
}

export interface PorActividad {
  area: AreaId;
  nombre: string;
  importe: Cent;
}
/** Reparto del importe a proveedores entre Brico, Deco y Planta viva (suma el total). */
export function distribucionActividad(pedidos: readonly PedidoProveedor[]): PorActividad[] {
  return AREAS.map((a) => ({
    area: a.id,
    nombre: a.nombre,
    importe: sumar(pedidos.filter((p) => p.area === a.id).map((p) => p.mercancia)),
  }));
}

export interface MesEvolucion {
  /** `AAAA-MM`. */
  mes: string;
  porArea: Record<AreaId, Cent>;
  total: Cent;
  /** `true` = histórico de demo (no sale del estado). */
  historico: boolean;
}

const mesDe = (iso: string) => iso.slice(0, 7);
const siguienteMes = (mes: string) => {
  const [a, m] = mes.split('-').map(Number) as [number, number];
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`;
};
const vacioPorArea = (): Record<AreaId, Cent> => ({ brico: 0, deco: 0, planta: 0 });
const conTotal = (mes: string, porArea: Record<AreaId, Cent>, historico: boolean): MesEvolucion => ({
  mes,
  porArea,
  total: porArea.brico + porArea.deco + porArea.planta,
  historico,
});

/** «nov 26». */
export function etiquetaMes(mes: string): string {
  return new Intl.DateTimeFormat('es-ES', { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(new Date(`${mes}-15T12:00:00Z`)).replace('.', '');
}

/**
 * Importe por mes y actividad. Los meses con pedidos salen del estado (y los huecos entre ellos, a 0); delante van
 * los del histórico de demo anteriores al primer mes con datos.
 */
export function evolucionMensual(pedidos: readonly PedidoProveedor[], historico: readonly MesHistorico[] = HISTORICO_DEMO): MesEvolucion[] {
  const meses = new Map<string, Record<AreaId, Cent>>();
  for (const p of pedidos) {
    const m = mesDe(p.creadoEl);
    const fila = meses.get(m) ?? vacioPorArea();
    fila[p.area] += p.mercancia;
    meses.set(m, fila);
  }
  const claves = [...meses.keys()].sort();
  const primero = claves[0];
  const delEstado: MesEvolucion[] = [];
  if (primero) {
    for (let m = primero; m <= claves[claves.length - 1]!; m = siguienteMes(m)) delEstado.push(conTotal(m, meses.get(m) ?? vacioPorArea(), false));
  }
  const previos = historico
    .filter((h) => !primero || h.mes < primero)
    .map((h) => conTotal(h.mes, { brico: h.brico, deco: h.deco, planta: h.planta }, true));
  return [...previos, ...delEstado];
}

export interface CompraSocio {
  gardenId: string;
  nombre: string;
  pedidos: number;
  importe: Cent;
}
/** Compras netas por socio (pedidos a proveedores), de más a menos importe. */
export function comprasPorSocio(pedidos: readonly PedidoProveedor[]): CompraSocio[] {
  const ids = [...new Set(pedidos.map((p) => p.gardenId))];
  return ids
    .map((gardenId) => {
      const suyos = pedidos.filter((p) => p.gardenId === gardenId);
      return { gardenId, nombre: gardenPorId(gardenId)?.nombre ?? gardenId, pedidos: suyos.length, importe: sumar(suyos.map((p) => p.mercancia)) };
    })
    .sort((a, b) => b.importe - a.importe || a.nombre.localeCompare(b.nombre));
}

export interface ImporteProveedor {
  proveedorId: string;
  nombre: string;
  pedidos: number;
  importe: Cent;
}
/** Importe neto por proveedor, de más a menos. */
export function importePorProveedor(pedidos: readonly PedidoProveedor[]): ImporteProveedor[] {
  const ids = [...new Set(pedidos.map((p) => p.proveedorId))];
  return ids
    .map((proveedorId) => {
      const suyos = pedidos.filter((p) => p.proveedorId === proveedorId);
      return { proveedorId, nombre: suyos[0]!.proveedorNombre, pedidos: suyos.length, importe: sumar(suyos.map((p) => p.mercancia)) };
    })
    .sort((a, b) => b.importe - a.importe || a.nombre.localeCompare(b.nombre));
}

export interface FilaCampana {
  campanaId: string;
  nombre: string;
  pedidos: number;
  socios: number;
  importe: Cent;
  /** Líneas sin precio. */
  sinPrecio: number;
}
/** Una fila por campaña, aunque aún no tenga pedidos. */
export function resumenPorCampana(estado: Pick<EstadoDemo, 'pedidosCampana'>): FilaCampana[] {
  return CAMPANAS.map((c) => {
    const r = resumenPedidosCampana(estado.pedidosCampana.filter((p) => p.campanaId === c.id));
    return { campanaId: c.id, nombre: c.nombre, pedidos: r.pedidos, socios: r.socios, importe: r.importe, sinPrecio: r.aConfirmar };
  });
}

export type TipoActividad = 'solicitud' | 'tramitada' | 'pedido-proveedor' | 'pedido-campana' | 'disponible';
export interface EventoActividad {
  clave: string;
  el: string;
  tipo: TipoActividad;
  titulo: string;
  detalle: string;
  /** Importe neto si el suceso lo tiene. */
  importe?: Cent;
}

/** Lo último que ha pasado, derivado del estado (el más reciente primero). */
export function actividadReciente(estado: DatosCuadro, proveedores: Proveedores, limite = 12): EventoActividad[] {
  const socio = (id: string) => gardenPorId(id)?.nombre ?? id;
  const eventos: EventoActividad[] = [];
  for (const s of estado.solicitudes) {
    for (const e of s.eventos) {
      if (e.tipo === 'creada') eventos.push({ clave: `sol-${s.id}`, el: e.el, tipo: 'solicitud', titulo: `Solicitud ${s.numero} enviada`, detalle: socio(s.gardenId) });
      if (e.tipo === 'estado' && e.estado === 'tramitada') eventos.push({ clave: `tra-${s.id}`, el: e.el, tipo: 'tramitada', titulo: `Solicitud ${s.numero} tramitada`, detalle: socio(s.gardenId) });
    }
  }
  for (const p of pedidosDelCuadro(estado, proveedores)) {
    eventos.push({ clave: `ped-${p.numero}`, el: p.creadoEl, tipo: 'pedido-proveedor', titulo: `Pedido ${p.numero} a ${p.proveedorNombre}`, detalle: socio(p.gardenId), importe: p.mercancia });
  }
  for (const p of pedidosCampanaCentral(estado)) {
    const importe = resumenPedidosCampana([p]).importe;
    eventos.push({ clave: `cam-${p.id}`, el: p.creadoEl, tipo: 'pedido-campana', titulo: `Pedido de campaña ${p.numero}`, detalle: socio(p.gardenId), importe });
  }
  for (const d of DISPONIBLES_VIVERO) {
    const el = estado.disponiblesActualizadosEl[d.id];
    // Solo los disponibles actualizados durante la demo: la fecha de partida del portal no es actividad de la red.
    if (el && el !== d.actualizadoEl) eventos.push({ clave: `dis-${d.id}`, el, tipo: 'disponible', titulo: `Disponible de ${d.nombre} actualizado`, detalle: d.actualizacion });
  }
  return eventos.sort((a, b) => b.el.localeCompare(a.el) || a.clave.localeCompare(b.clave)).slice(0, limite);
}
