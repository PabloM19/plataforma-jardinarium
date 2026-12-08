import { gardenPorId } from '../data/escenario-demo';
import type { SemillaProveedor } from '../data/esquema-semilla';
import { pedidosCampanaCentral } from './pedidos-campana';
import { pedidosAProveedor } from './pedidos-proveedor';
import type { EstadoDemo } from './tipos';

export interface EnvioCorreo {
  clave: string;
  el: string;
  /** Nombre del garden o del proveedor (nunca un correo). */
  destino: string;
  asunto: string;
  estado: 'Aceptado';
}

type Proveedores = Readonly<Record<string, Pick<SemillaProveedor, 'id' | 'vertical'>>>;

/**
 * Correos que el portal enviaría, derivados del estado: uno por solicitud recibida (al garden), uno por pedido a
 * proveedor (al proveedor) y uno por pedido de campaña (al garden). El más reciente primero.
 */
export function ultimosEnvios(estado: Pick<EstadoDemo, 'solicitudes' | 'seguimientoPedidos' | 'pedidosCampana'>, proveedores: Proveedores): EnvioCorreo[] {
  const garden = (id: string) => gardenPorId(id)?.nombre ?? id;
  const envios: EnvioCorreo[] = [
    ...estado.solicitudes.map((s) => ({
      clave: `sol-${s.id}`,
      el: s.creadaEl,
      destino: garden(s.gardenId),
      asunto: `Hemos recibido tu solicitud ${s.numero}`,
      estado: 'Aceptado' as const,
    })),
    ...pedidosAProveedor(estado, proveedores).map((p) => ({
      clave: `ped-${p.numero}`,
      el: p.creadoEl,
      destino: p.proveedorNombre,
      asunto: `Pedido ${p.numero} de Jardinarium`,
      estado: 'Aceptado' as const,
    })),
    ...pedidosCampanaCentral(estado).map((p) => ({
      clave: `cam-${p.id}`,
      el: p.creadoEl,
      destino: garden(p.gardenId),
      asunto: `Hemos recibido tu pedido de campaña ${p.numero}`,
      estado: 'Aceptado' as const,
    })),
  ];
  return envios.sort((a, b) => b.el.localeCompare(a.el) || a.clave.localeCompare(b.clave));
}
