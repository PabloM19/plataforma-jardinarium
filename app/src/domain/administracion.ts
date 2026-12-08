import { gardens, usuarios } from '../data/escenario-demo';
import type { EstadoDemo } from './tipos';

export interface ResumenSocio {
  gardenId: string;
  nombre: string;
  /** Persona de contacto de demo (usuario del garden), si la hay. */
  contacto: string | null;
  solicitudes: number;
  pedidosCampana: number;
  /** ISO del último movimiento del socio (solicitud, cambio de estado o pedido de campaña); `null` si no tiene. */
  ultimaActividad: string | null;
}

/** Un resumen por garden del escenario, derivado del estado. */
export function resumenSocios(estado: Pick<EstadoDemo, 'solicitudes' | 'pedidosCampana'>): ResumenSocio[] {
  return gardens.map((g) => {
    const solicitudes = estado.solicitudes.filter((s) => s.gardenId === g.id);
    const pedidos = estado.pedidosCampana.filter((p) => p.gardenId === g.id);
    const fechas = [...solicitudes.flatMap((s) => [s.creadaEl, ...s.eventos.map((e) => e.el)]), ...pedidos.map((p) => p.creadoEl)];
    return {
      gardenId: g.id,
      nombre: g.nombre,
      contacto: usuarios.find((u) => u.gardenId === g.id)?.nombre ?? null,
      solicitudes: solicitudes.length,
      pedidosCampana: pedidos.length,
      ultimaActividad: fechas.length ? fechas.reduce((a, b) => (b > a ? b : a)) : null,
    };
  });
}
