import { DISPONIBLES_INICIALES } from '../data/disponibles-vivero';
import {
  aplicarCondicionesDemo,
  condicionesDemo,
  gardens,
  pedidosCampanaHistoricos,
  porteConfirmadoDemo,
  solicitudesHistoricas,
  actorDe,
  usuarios,
  VERSION_ESCENARIO,
  type PlantillaLinea,
} from '../data/escenario-demo';
import type { SemillaPortal } from '../data/esquema-semilla';
import { maxFormatos } from './cantidades';
import { catalogosIniciales, construirBase } from './catalogo';
import { aCentimos } from './dinero';
import { crearPedidoCampana } from './pedidos-campana';
import { cambiarEstadoPedido, numeroPedidoProveedor } from './pedidos-proveedor';
import { ajustarLinea, anadirNota, cambiarEstado, confirmarPorte, enviarCarrito } from './solicitudes';
import type { BaseCatalogo, EstadoDemo, LineaBorrador, LineaCarrito, Producto } from './tipos';

/** Versión del esquema persistido: cualquier cambio de forma en `EstadoDemo` reinicia la demo. */
export const ESQUEMA_ESTADO = 9;

export function construirBaseDemo(semilla: SemillaPortal): BaseCatalogo {
  return construirBase(semilla, aplicarCondicionesDemo(semilla.proveedores), `esc${VERSION_ESCENARIO}|${JSON.stringify(condicionesDemo)}|${JSON.stringify(solicitudesHistoricas)}|${JSON.stringify(pedidosCampanaHistoricos)}`);
}

/** Estado todavía sin semilla (antes de cargarla o tras un reset de esquema). */
export function estadoVacio(esquema = ESQUEMA_ESTADO, modo: EstadoDemo['modo'] = 'guiado'): EstadoDemo {
  return {
    esquemaVersion: esquema,
    semillaHash: '',
    modo,
    sesion: null,
    overrides: {},
    catalogos: {},
    carritos: {},
    borradoresEscaner: {},
    solicitudes: [],
    contadorSolicitudes: 0,
    lotes: [],
    seguimientoPedidos: {},
    carritosActualizadosEl: {},
    pedidosCampana: [],
    disponiblesActualizadosEl: {},
  };
}

/** Elige el artículo de una plantilla: publicado, con disponible para los formatos pedidos. */
export function elegirArticulo(productos: Record<string, Producto>, l: PlantillaLinea): Producto {
  const candidatos = Object.values(productos)
    .filter((p) => p.proveedorId === l.proveedorId && p.publicado && maxFormatos(p) >= l.formatos)
    .sort(
      (a, b) =>
        Number(b.destacado) - Number(a.destacado) || (a.referencia < b.referencia ? -1 : a.referencia > b.referencia ? 1 : 0),
    );
  const p = candidatos[l.indice] ?? candidatos[candidatos.length - 1];
  if (!p) throw new Error(`El escenario no encuentra artículos de ${l.proveedorId}`);
  return p;
}

/** Semilla + escenario → estado inicial. El histórico usa precios de la v1 y respeta múltiplos. */
export function estadoInicial(semilla: SemillaPortal, modo: EstadoDemo['modo'] = 'guiado'): EstadoDemo {
  return estadoInicialDesdeBase(construirBaseDemo(semilla), modo);
}

export function estadoInicialDesdeBase(base: BaseCatalogo, modo: EstadoDemo['modo'] = 'guiado'): EstadoDemo {
  let estado: EstadoDemo = {
    ...estadoVacio(ESQUEMA_ESTADO, modo),
    semillaHash: base.semillaHash,
    catalogos: catalogosIniciales(base),
    carritos: Object.fromEntries(gardens.map((g) => [g.id, [] as LineaCarrito[]])),
    borradoresEscaner: Object.fromEntries(gardens.map((g) => [g.id, [] as LineaBorrador[]])),
    disponiblesActualizadosEl: { ...DISPONIBLES_INICIALES },
  };
  const central = usuarios.find((u) => u.rol === 'central');
  const ordenadas = [...solicitudesHistoricas].sort((a, b) => a.creadaEl.localeCompare(b.creadaEl));
  for (const t of ordenadas) {
    const socio = usuarios.find((u) => u.gardenId === t.gardenId);
    const lineas: LineaCarrito[] = [];
    for (const l of t.lineas) {
      const p = elegirArticulo(base.productos, l);
      const previa = lineas.find((x) => x.productoId === p.id);
      if (previa) previa.formatos += l.formatos;
      else lineas.push({ productoId: p.id, formatos: l.formatos, precioAlAnadir: p.precioNeto });
    }
    estado = { ...estado, carritos: { ...estado.carritos, [t.gardenId]: lineas } };
    const enviado = enviarCarrito(estado, {
      productos: base.productos,
      proveedores: base.proveedores,
      gardenId: t.gardenId,
      nota: t.nota,
      el: t.creadaEl,
      por: socio ? actorDe(socio) : t.gardenId,
    });
    let s = enviado.solicitud;
    const por = central ? actorDe(central) : 'Central';
    if (t.estadoFinal !== 'recibida') s = cambiarEstado(s, 'en_revision', t.revisionEl ?? t.creadaEl, por);
    // Ajustes y notas de Central durante la revisión (pasan por las mismas reglas que en la app).
    for (const a of t.ajustes ?? []) {
      const plantilla = t.lineas[a.linea];
      if (!plantilla) throw new Error(`El escenario ajusta una línea inexistente (${a.linea})`);
      s = ajustarLinea(s, base.productos, { productoId: elegirArticulo(base.productos, plantilla).id, formatos: a.formatos, motivo: a.motivo, el: a.el, por });
    }
    for (const n of t.notasCentral ?? []) s = anadirNota(s, n.texto, n.el, por);
    for (const c of t.portesConfirmados ?? []) {
      const euros = porteConfirmadoDemo[c.proveedorId];
      if (euros === undefined) throw new Error(`El escenario confirma el porte de ${c.proveedorId} sin importe de demo`);
      s = confirmarPorte(s, { proveedorId: c.proveedorId, importe: aCentimos(euros), el: c.el, por });
    }
    if (t.estadoFinal === 'tramitada') s = cambiarEstado(s, 'tramitada', t.tramitadaEl ?? t.revisionEl ?? t.creadaEl, por);
    estado = { ...enviado.estado, solicitudes: [...enviado.estado.solicitudes.slice(0, -1), s] };
    // Seguimiento de los pedidos a proveedor de la solicitud (pasa por las mismas reglas que en la app).
    for (const seg of t.seguimientoPedidos ?? []) {
      estado = cambiarEstadoPedido(estado, base.proveedores, numeroPedidoProveedor(s, seg.proveedorId), seg.estado, seg.el, por);
    }
  }
  // Pedidos de campaña ya enviados por otro garden (pasan por la misma regla que el envío del socio).
  for (const t of [...pedidosCampanaHistoricos].sort((a, b) => a.creadoEl.localeCompare(b.creadoEl))) {
    estado = crearPedidoCampana(estado, { gardenId: t.gardenId, campanaId: t.campanaId, lineas: t.lineas, el: t.creadoEl }).estado;
  }
  return estado;
}
