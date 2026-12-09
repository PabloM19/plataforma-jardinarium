import { agruparPorProveedor, descripcionPortesPendientes, type ResumenImportes } from './carrito';
import { ajustarAPermitido, maxFormatos, nombreFormatoTipo } from './cantidades';
import { formatEuros, formatPrecio, IMPORTE_MAXIMO_CENT, porteEfectivo, sumar, totalLinea } from './dinero';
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
/**
 * Regla única de «línea ajustada»: su cantidad actual difiere de la solicitada. Si Central la restaura a lo pedido
 * deja de contar (el historial de eventos se conserva tal cual).
 */
export function lineaAjustada(l: Pick<LineaSolicitud, 'formatosActuales' | 'formatosSolicitados'>): boolean {
  return l.formatosActuales !== l.formatosSolicitados;
}
/** Línea que Central ha dejado a 0 con su motivo. Única definición: la interfaz recibe este booleano. */
export function lineaNoServida(l: Pick<LineaSolicitud, 'formatosActuales' | 'ajuste'>): boolean {
  return l.formatosActuales === 0 && l.ajuste !== null;
}
/**
 * Única fuente de verdad del porte de un bloque: sin mercancía no aplica; si no, pendiente (hasta que Central lo
 * confirma), confirmado, gratis o con importe. Es independiente del estado de la solicitud.
 */
export function estadoPorte(b: BloqueSolicitud): EstadoPorte {
  if (bloqueSinMercancia(b)) return 'no_aplica';
  if (b.porte.tipo === 'pendiente') return b.porteConfirmado ? 'confirmado' : 'pendiente';
  return porteEfectivo(subtotalBloque(b), b.porte) === 0 ? 'gratis' : 'importe';
}
/** Porte que suma el bloque: 0 si no aplica o es gratis, `null` si está pendiente. */
export function porteBloque(b: BloqueSolicitud): Cent | null {
  const estado = estadoPorte(b);
  if (estado === 'no_aplica') return 0;
  if (estado === 'pendiente') return null;
  if (estado === 'confirmado') return b.porteConfirmado?.importe ?? 0;
  return porteEfectivo(subtotalBloque(b), b.porte);
}
/** Suma de subtotales de bloque + portes conocidos (los pendientes no suman: se rotulan). */
export function totalSolicitud(s: Solicitud): Cent {
  return sumar(s.bloques.map(subtotalBloque)) + sumar(s.bloques.map((b) => porteBloque(b) ?? 0));
}
export function portesPendientesSolicitud(s: Solicitud): number {
  return proveedoresConPortePendiente(s).length;
}
/** Nombres de los proveedores cuyo porte sigue pendiente (sin mercancía servida no cuenta). */
export function proveedoresConPortePendiente(s: Pick<Solicitud, 'bloques'>): string[] {
  return s.bloques.filter((b) => estadoPorte(b) === 'pendiente').map((b) => b.proveedorNombre);
}

const ETIQUETA_ESTADO: Record<EstadoSolicitud, string> = {
  recibida: 'Recibida',
  en_revision: 'En revisión',
  tramitada: 'Tramitada',
};
export function etiquetaEstado(estado: EstadoSolicitud): string {
  return ETIQUETA_ESTADO[estado];
}
/** Las dos mitades de «Tramitada · porte de COPLANT pendiente». Estado y porte son independientes: vale en cualquier estado. */
export function partesEstadoSolicitud(s: Pick<Solicitud, 'estado' | 'bloques'>): { estado: string; porte: string | null } {
  return { estado: ETIQUETA_ESTADO[s.estado], porte: descripcionPortesPendientes(proveedoresConPortePendiente(s)) };
}
/** «Tramitada · porte de COPLANT pendiente». Única fuente del rótulo. */
export function textoEstadoSolicitud(s: Pick<Solicitud, 'estado' | 'bloques'>): string {
  const { estado, porte } = partesEstadoSolicitud(s);
  return porte ? `${estado} · ${porte}` : estado;
}
/**
 * Chapa de cierre de una solicitud tramitada: «Solicitud cerrada» solo si no queda ningún porte por confirmar.
 * null si todavía no está tramitada.
 */
export function chapaCierreSolicitud(s: Pick<Solicitud, 'estado' | 'bloques'>): { texto: string; cerrada: boolean } | null {
  if (s.estado !== 'tramitada') return null;
  const pendientes = proveedoresConPortePendiente(s).length;
  if (pendientes === 0) return { texto: 'Solicitud cerrada', cerrada: true };
  return { texto: pendientes === 1 ? 'Tramitada · falta confirmar el porte' : 'Tramitada · faltan por confirmar los portes', cerrada: false };
}
/** El aviso «Disponible según vivero… Central confirma al tramitar» solo vale mientras la solicitud no está tramitada y la línea se sirve. */
export function mostrarAvisoDisponible(s: Pick<Solicitud, 'estado'>, l: Pick<LineaSolicitud, 'formatosActuales'>): boolean {
  return s.estado !== 'tramitada' && l.formatosActuales > 0;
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
  const proveedoresPortePendiente = proveedoresConPortePendiente(s);
  return { mercancia, portes, portesPendientes: proveedoresPortePendiente.length, proveedoresPortePendiente, total: mercancia + portes };
}

/** Lo que Central ve antes de tramitar: qué líneas se sirven, qué falta y con qué importe (parcial o total). */
export interface ResumenTramitacion {
  lineas: number;
  servidas: number;
  ajustadas: number;
  noServidas: number;
  /** Ninguna línea se sirve: se puede tramitar, pero el resumen lo dice. */
  sinMercancia: boolean;
  portesPendientes: string[];
  importes: ResumenImportes;
}
export function resumenTramitacion(s: Solicitud): ResumenTramitacion {
  const todas = s.bloques.flatMap((b) => b.lineas);
  const servidas = todas.filter((l) => l.formatosActuales > 0).length;
  const importes = resumenSolicitud(s);
  return {
    lineas: todas.length,
    servidas,
    ajustadas: lineasAjustadas(s),
    noServidas: todas.filter(lineaNoServida).length,
    sinMercancia: servidas === 0,
    portesPendientes: importes.proveedoresPortePendiente,
    importes,
  };
}
/** Líneas de la solicitud cuya cantidad actual difiere de la solicitada (`lineaAjustada`). */
export function lineasAjustadas(s: Solicitud): number {
  return s.bloques.reduce((n, b) => n + b.lineas.filter(lineaAjustada).length, 0);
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
    porteConfirmado: null,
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
  if (actual && a.formatos > actual.formatosSolicitados) throw new Error(textoSuperaSolicitado(actual));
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

/** «No puede superar lo solicitado por el socio: 3 cajas». Central ajusta a la baja. */
export function textoSuperaSolicitado(l: Pick<LineaSolicitud, 'formatosSolicitados' | 'formatoTipo'>): string {
  return `No puede superar lo solicitado por el socio: ${l.formatosSolicitados} ${nombreFormatoTipo(l.formatoTipo, l.formatosSolicitados)}`;
}

const CANTIDAD_TEXTO = /^\d{1,12}$/;

/**
 * Cantidad tecleada en el ajuste de Central → formatos enteros. Estricta: solo dígitos (sin signo, decimales ni
 * espacios interiores), de 0 a lo que solicitó el socio. Lanza un `Error` con el motivo; el vacío nunca es un 0.
 */
export function cantidadAjusteDesdeTexto(texto: string, l: Pick<LineaSolicitud, 'formatosSolicitados' | 'formatoTipo'>): number {
  const t = texto.trim();
  if (t === '') throw new Error('Escribe la cantidad que Central servirá (0 si no se sirve).');
  if (!CANTIDAD_TEXTO.test(t)) throw new Error('Escribe un número entero de formatos (0 o más), sin decimales ni signos.');
  const n = Number(t);
  if (n > l.formatosSolicitados) throw new Error(textoSuperaSolicitado(l));
  return n;
}

/** ¿Dejar esta línea a 0 dejaría a su proveedor sin mercancía servida? (para avisar antes de guardar el ajuste) */
export function dejariaBloqueSinMercancia(s: Pick<Solicitud, 'bloques'>, productoId: string): boolean {
  const b = s.bloques.find((x) => x.lineas.some((l) => l.productoId === productoId));
  if (!b) return false;
  return b.lineas.every((l) => l.productoId === productoId || l.formatosActuales === 0);
}

/** ¿Se puede confirmar el porte de este proveedor ahora? Solo en revisión o tramitada y con el porte pendiente. */
export function puedeConfirmarPorte(s: Pick<Solicitud, 'estado' | 'bloques'>, proveedorId: string): boolean {
  if (s.estado === 'recibida') return false;
  const b = s.bloques.find((x) => x.proveedorId === proveedorId);
  return b !== undefined && estadoPorte(b) === 'pendiente';
}

export interface ConfirmacionPorte {
  proveedorId: string;
  /** Céntimos enteros, entre 0 y `IMPORTE_MAXIMO_CENT`. */
  importe: Cent;
  el: string;
  por: string;
}

/** Central confirma el porte pendiente de un proveedor. No cambia el estado: estado e importe son independientes. */
export function confirmarPorte(s: Solicitud, c: ConfirmacionPorte): Solicitud {
  if (s.estado === 'recibida') throw new Error('El porte se confirma cuando la solicitud está en revisión o tramitada');
  if (!Number.isSafeInteger(c.importe) || c.importe < 0) {
    throw new Error('El porte debe ser un importe en céntimos entero y no negativo');
  }
  if (c.importe > IMPORTE_MAXIMO_CENT) throw new Error(`El porte no puede superar ${formatEuros(IMPORTE_MAXIMO_CENT)}`);
  const bloque = s.bloques.find((b) => b.proveedorId === c.proveedorId);
  if (!bloque) throw new Error('El proveedor no está en la solicitud');
  if (!puedeConfirmarPorte(s, c.proveedorId)) {
    throw new Error(
      bloqueSinMercancia(bloque)
        ? `${bloque.proveedorNombre} no tiene mercancía servida: no hay porte que confirmar`
        : bloque.porteConfirmado
          ? `El porte de ${bloque.proveedorNombre} ya está confirmado`
          : `El porte de ${bloque.proveedorNombre} no está pendiente`,
    );
  }
  const bloques = s.bloques.map((b) =>
    b.proveedorId === c.proveedorId ? { ...b, porteConfirmado: { importe: c.importe, por: c.por, el: c.el } } : b,
  );
  const evento: EventoSolicitud = {
    tipo: 'porte',
    el: c.el,
    por: c.por,
    texto: `Porte de ${bloque.proveedorNombre} confirmado: ${formatEuros(c.importe)}`,
  };
  return { ...s, bloques, eventos: [...s.eventos, evento] };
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
      // Con recorte por disponible ya hay un aviso con la cantidad real: no se repite con otra cifra.
      if (!aviso && lineaAjustada(l)) {
        avisos.push(`${l.nombre}: se añade la cantidad tramitada (${formatos}), no la solicitada (${l.formatosSolicitados}).`);
      }
      lineas.push({ productoId: p.id, formatos, precioAlAnadir: p.precioNeto });
    }
  }
  return { lineas, avisos };
}

