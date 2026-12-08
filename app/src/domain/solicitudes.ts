import { agruparPorProveedor, type ResumenImportes } from './carrito';
import { ajustarAPermitido, maxFormatos } from './cantidades';
import { formatPrecio, porteEfectivo, sumar, totalLinea } from './dinero';
import type {
  BloqueSolicitud,
  Cent,
  EstadoDemo,
  EstadoPorte,
  EstadoSolicitud,
  EventoSolicitud,
  LineaCarrito,
  LineaSolicitud,
  Producto,
  Solicitud,
} from './tipos';
import type { SemillaProveedor } from '../data/esquema-semilla';

export function totalLineaSolicitud(l: LineaSolicitud): Cent {
  return totalLinea(l.precioNetoUnidad, l.unidadesPorFormato, l.formatosActuales);
}
export function subtotalBloque(b: BloqueSolicitud): Cent {
  return sumar(b.lineas.map(totalLineaSolicitud));
}
/** Un bloque sin mercancía servida: todas sus líneas están a 0 formatos. */
export function bloqueSinMercancia(b: BloqueSolicitud): boolean {
  return b.lineas.every((l) => l.formatosActuales === 0);
}
/** Línea que Central ha dejado a 0 con su motivo. */
export function lineaNoServida(l: LineaSolicitud): boolean {
  return l.formatosActuales === 0 && l.ajuste !== null;
}
/** Única fuente de verdad del porte de un bloque: sin mercancía no aplica; si no, pendiente, gratis o con importe. */
export function estadoPorte(b: BloqueSolicitud): EstadoPorte {
  if (bloqueSinMercancia(b)) return 'no_aplica';
  if (b.porte.tipo === 'pendiente') return 'pendiente';
  return porteEfectivo(subtotalBloque(b), b.porte) === 0 ? 'gratis' : 'importe';
}
/** Porte que suma el bloque: 0 si no aplica o es gratis, `null` si está pendiente. */
export function porteBloque(b: BloqueSolicitud): Cent | null {
  const estado = estadoPorte(b);
  if (estado === 'no_aplica') return 0;
  if (estado === 'pendiente') return null;
  return porteEfectivo(subtotalBloque(b), b.porte);
}
/** Suma de subtotales de bloque + portes conocidos (los pendientes no suman: se rotulan). */
export function totalSolicitud(s: Solicitud): Cent {
  return sumar(s.bloques.map(subtotalBloque)) + sumar(s.bloques.map((b) => porteBloque(b) ?? 0));
}
export function portesPendientesSolicitud(s: Solicitud): number {
  return s.bloques.filter((b) => estadoPorte(b) === 'pendiente').length;
}

/** Lo que falta para el pedido mínimo del bloque con las cantidades ACTUALES (0 si se llega o no hay mínimo). */
export function faltaParaMinimoBloque(b: BloqueSolicitud): Cent {
  return b.pedidoMinimo === null || bloqueSinMercancia(b) ? 0 : Math.max(0, b.pedidoMinimo - subtotalBloque(b));
}
/**
 * Pedido mínimo que aplica al bloque según el estado: en una solicitud tramitada ya no hay nada que avisar
 * (Central decidió), así que no se rotula ni «faltan X» ni «alcanzado». Sin mercancía servida tampoco aplica.
 */
export function pedidoMinimoAplicable(s: Pick<Solicitud, 'estado'>, b: BloqueSolicitud): Cent | null {
  return s.estado === 'tramitada' || bloqueSinMercancia(b) ? null : b.pedidoMinimo;
}
/** Desglose de la solicitud. `total` coincide siempre con `totalSolicitud`. */
export function resumenSolicitud(s: Solicitud): ResumenImportes {
  const mercancia = sumar(s.bloques.map(subtotalBloque));
  const portes = sumar(s.bloques.map((b) => porteBloque(b) ?? 0));
  return { mercancia, portes, portesPendientes: portesPendientesSolicitud(s), total: mercancia + portes };
}
/** Líneas de la solicitud que Central ha ajustado. */
export function lineasAjustadas(s: Solicitud): number {
  return s.bloques.reduce((n, b) => n + b.lineas.filter((l) => l.ajuste !== null).length, 0);
}

export interface ParametrosCrear {
  carrito: readonly LineaCarrito[];
  productos: Record<string, Producto>;
  proveedores: Record<string, SemillaProveedor>;
  /** Versión de tarifa vigente por proveedor. */
  versiones: Record<string, number>;
  gardenId: string;
  nota: string | null;
  el: string;
  por: string;
  /** Solicitudes ya creadas (el número será contador + 1). */
  contador: number;
}

export function numeroSolicitud(el: string, orden: number): string {
  return `SOL-${new Date(el).getUTCFullYear()}-${String(orden).padStart(4, '0')}`;
}

/** Congela las líneas (precio, formato y versión que se vieron). No toca el carrito: ver `enviarCarrito`. */
export function crearSolicitud(p: ParametrosCrear): Solicitud {
  const bloquesCarrito = agruparPorProveedor(p.carrito, p.productos, p.proveedores);
  if (bloquesCarrito.length === 0) throw new Error('El carrito está vacío');
  const bloques: BloqueSolicitud[] = bloquesCarrito.map((b) => ({
    proveedorId: b.proveedorId,
    proveedorNombre: b.proveedorNombre,
    pedidoMinimo: b.pedidoMinimo,
    porte: b.porte,
    lineas: b.lineas.map(({ linea, producto }): LineaSolicitud => {
      if (linea.formatos > maxFormatos(producto)) {
        throw new Error(`La línea «${producto.nombre}» supera el disponible`);
      }
      return {
        productoId: producto.id,
        referencia: producto.referencia,
        ean: producto.ean,
        nombre: producto.nombre,
        imagen: producto.imagenes[0] ?? null,
        formatoEtiqueta: producto.formato.etiqueta,
        formatoTipo: producto.formato.tipo,
        unidadesPorFormato: producto.formato.unidades,
        precioNetoUnidad: producto.precioNeto,
        pvp: producto.pvp,
        versionTarifa: p.versiones[b.proveedorId] ?? 1,
        formatosSolicitados: linea.formatos,
        formatosActuales: linea.formatos,
        ajuste: null,
      };
    }),
  }));
  const orden = p.contador + 1;
  return {
    id: `sol-${orden}`,
    numero: numeroSolicitud(p.el, orden),
    gardenId: p.gardenId,
    creadaEl: p.el,
    estado: 'recibida',
    bloques,
    notaSocio: p.nota && p.nota.trim() ? p.nota.trim() : null,
    eventos: [{ tipo: 'creada', el: p.el, por: p.por }],
  };
}

/** Precio vigente por producto, en diezmilésimas de euro por unidad (la misma resolución que «Precio actualizado»). */
export type HuellaPrecios = Record<string, number>;

export const MENSAJE_PRECIOS_CAMBIADOS = 'Revisa los precios actualizados';

/** El carrito cambió de precio desde que el socio lo revisó: el envío falla y hay que volver a revisar. */
export class PreciosCambiadosError extends Error {
  constructor(public readonly productoIds: string[]) {
    super(MENSAJE_PRECIOS_CAMBIADOS);
    this.name = 'PreciosCambiadosError';
  }
}

/** Foto de los precios vigentes de las líneas del carrito (lo que el socio ve al revisar). */
export function huellaPrecios(carrito: readonly LineaCarrito[], productos: Record<string, Producto>): HuellaPrecios {
  const h: HuellaPrecios = {};
  for (const l of carrito) {
    const p = productos[l.productoId];
    if (p && p.publicado) h[l.productoId] = Math.round(p.precioNeto * 1e4);
  }
  return h;
}

/** Líneas del carrito cuyo precio vigente ya no es el de la revisión. */
export function lineasConPrecioCambiado(
  revisados: HuellaPrecios,
  carrito: readonly LineaCarrito[],
  productos: Record<string, Producto>,
): string[] {
  const actual = huellaPrecios(carrito, productos);
  return Object.keys(actual).filter((id) => revisados[id] !== undefined && revisados[id] !== actual[id]);
}

export interface DatosEnvio extends Omit<ParametrosCrear, 'carrito' | 'contador' | 'versiones'> {
  /** Precios que el socio vio en la revisión. Si se indican y han cambiado, el envío lanza `PreciosCambiadosError`. */
  preciosRevisados?: HuellaPrecios;
}

/** Crea la solicitud desde el carrito del garden y lo vacía. */
export function enviarCarrito(
  estado: EstadoDemo,
  { preciosRevisados, ...datos }: DatosEnvio,
): { estado: EstadoDemo; solicitud: Solicitud } {
  if (preciosRevisados) {
    const cambiadas = lineasConPrecioCambiado(preciosRevisados, estado.carritos[datos.gardenId] ?? [], datos.productos);
    if (cambiadas.length > 0) throw new PreciosCambiadosError(cambiadas);
  }
  const versiones = Object.fromEntries(
    Object.values(estado.catalogos).map((c) => [c.proveedorId, c.versiones[c.versiones.length - 1]?.numero ?? 1]),
  );
  const solicitud = crearSolicitud({
    ...datos,
    carrito: estado.carritos[datos.gardenId] ?? [],
    versiones,
    contador: estado.contadorSolicitudes,
  });
  return {
    solicitud,
    estado: {
      ...estado,
      solicitudes: [...estado.solicitudes, solicitud],
      contadorSolicitudes: estado.contadorSolicitudes + 1,
      carritos: { ...estado.carritos, [datos.gardenId]: [] },
    },
  };
}

const SIGUIENTE: Record<EstadoSolicitud, EstadoSolicitud | null> = {
  recibida: 'en_revision',
  en_revision: 'tramitada',
  tramitada: null,
};

/** Solo hacia delante: recibida → en_revision → tramitada. */
export function cambiarEstado(s: Solicitud, nuevo: EstadoSolicitud, el: string, por: string): Solicitud {
  if (SIGUIENTE[s.estado] !== nuevo) {
    throw new Error(`Transición no permitida: ${s.estado} → ${nuevo}`);
  }
  return { ...s, estado: nuevo, eventos: [...s.eventos, { tipo: 'estado', estado: nuevo, el, por }] };
}

export function transicionesPosibles(s: Solicitud): EstadoSolicitud[] {
  const n = SIGUIENTE[s.estado];
  return n ? [n] : [];
}

export interface AjusteLinea {
  productoId: string;
  formatos: number;
  motivo: string;
  el: string;
  por: string;
}

/** Central ajusta una línea (en formatos enteros, ≤ disponible). Solo en `en_revision` y con motivo. */
export function ajustarLinea(s: Solicitud, productos: Record<string, Producto>, a: AjusteLinea): Solicitud {
  if (s.estado !== 'en_revision') throw new Error('Solo se puede ajustar una solicitud en revisión');
  const motivo = a.motivo.trim();
  if (!motivo) throw new Error('El ajuste exige un motivo');
  if (!Number.isInteger(a.formatos) || a.formatos < 0) {
    throw new Error('La cantidad debe ser un número entero de formatos (≥ 0)');
  }
  const actual = s.bloques.flatMap((b) => b.lineas).find((l) => l.productoId === a.productoId);
  if (actual && actual.formatosActuales === a.formatos) throw new Error('El ajuste no cambia la cantidad actual');
  let encontrada: LineaSolicitud | null = null;
  const bloques = s.bloques.map((b) => ({
    ...b,
    lineas: b.lineas.map((l) => {
      if (l.productoId !== a.productoId) return l;
      encontrada = l;
      const p = productos[l.productoId];
      if (p && ajustarAPermitido(a.formatos, p).formatos !== a.formatos) {
        throw new Error(`La cantidad supera el disponible de «${l.nombre}»`);
      }
      return { ...l, formatosActuales: a.formatos, ajuste: { motivo, por: a.por, el: a.el } };
    }),
  }));
  const linea = encontrada as LineaSolicitud | null;
  if (!linea) throw new Error('La línea no existe en la solicitud');
  const evento: EventoSolicitud = {
    tipo: 'ajuste',
    el: a.el,
    por: a.por,
    texto: `${linea.nombre}: ${linea.formatosActuales} → ${a.formatos} (${motivo})`,
  };
  return { ...s, bloques, eventos: [...s.eventos, evento] };
}

/** ¿Dejar esta línea a 0 dejaría a su proveedor sin mercancía servida? (para avisar antes de guardar el ajuste) */
export function dejariaBloqueSinMercancia(s: Pick<Solicitud, 'bloques'>, productoId: string): boolean {
  const b = s.bloques.find((x) => x.lineas.some((l) => l.productoId === productoId));
  if (!b) return false;
  return b.lineas.every((l) => l.productoId === productoId || l.formatosActuales === 0);
}

export function anadirNota(s: Solicitud, texto: string, el: string, por: string): Solicitud {
  if (s.estado === 'tramitada') throw new Error('Una solicitud tramitada no admite notas');
  const t = texto.trim();
  if (!t) throw new Error('La nota está vacía');
  return { ...s, eventos: [...s.eventos, { tipo: 'nota', el, por, texto: t }] };
}

export interface ResultadoRepetir {
  lineas: LineaCarrito[];
  avisos: string[];
}

/** Líneas para el carrito con el precio VIGENTE, ajustadas al disponible, y los avisos de cada cambio. */
export function repetirPedido(s: Solicitud, productos: Record<string, Producto>): ResultadoRepetir {
  const lineas: LineaCarrito[] = [];
  const avisos: string[] = [];
  for (const b of s.bloques) {
    for (const l of b.lineas) {
      if (l.formatosActuales === 0) continue;
      const p = productos[l.productoId];
      if (!p || !p.publicado) {
        avisos.push(`«${l.nombre}» ya no está en catálogo y se omite.`);
        continue;
      }
      const { formatos, aviso } = ajustarAPermitido(l.formatosActuales, p);
      if (formatos === 0) {
        avisos.push(`«${l.nombre}» no tiene disponible y se omite.`);
        continue;
      }
      if (aviso) avisos.push(`«${l.nombre}»: ${l.formatosActuales} → ${formatos} formatos. ${aviso}`);
      if (Math.abs(p.precioNeto - l.precioNetoUnidad) > 1e-9) {
        avisos.push(`«${l.nombre}»: el precio pasa de ${formatPrecio(l.precioNetoUnidad)} a ${formatPrecio(p.precioNeto)}.`);
      }
      lineas.push({ productoId: p.id, formatos, precioAlAnadir: p.precioNeto });
    }
  }
  return { lineas, avisos };
}

