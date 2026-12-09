import type { FechaISO, SemillaArticulo, SemillaProveedor } from '../data/esquema-semilla';

/** Importes de totales, mínimos y portes: SIEMPRE céntimos enteros. */
export type Cent = number;
export type EstadoSolicitud = 'recibida' | 'en_revision' | 'tramitada';
export type Rol = 'socio' | 'central';

/**
 * Artículo tal como lo ve el portal en la versión vigente. `precioNeto`/`pvp` siguen siendo € por unidad
 * (como la semilla, hasta 4 decimales); lo que se suma son céntimos calculados por `totalLinea`.
 */
export interface Producto extends Omit<SemillaArticulo, 'reservadoParaAlta'> {
  publicado: boolean; // false = reservado, todavía no en catálogo
  altaEnVersion: number | null; // → «Novedad» si = versión vigente > 1
  cambioPrecioEnVersion: number | null; // → «Nuevo precio» si = versión vigente
  precioAnterior: number | null;
}

/** Cambios que una publicación aplica sobre el producto base de la semilla. Es lo único que se persiste. */
export type OverrideProducto = Partial<
  Pick<
    Producto,
    | 'publicado'
    | 'precioNeto'
    | 'precioAnterior'
    | 'altaEnVersion'
    | 'cambioPrecioEnVersion'
    | 'ean'
    | 'referencia'
    | 'equivalencias'
    | 'formato'
    | 'pvp'
  >
>;

export interface VersionCatalogo {
  numero: number;
  publicadaEl: string | null; // null = «fecha no registrada» (v1 de un proveedor sin fecha)
  publicadaPor: string;
  loteId: string | null;
  resumen: { altas: number; cambios: number; pendientes: number; excluidas: number };
}
export interface CatalogoProveedor {
  proveedorId: string;
  versiones: VersionCatalogo[]; // vigente = última
}

export interface LineaCarrito {
  productoId: string;
  formatos: number;
  precioAlAnadir: number; // € por unidad que se vio al añadir
}

/** Línea del borrador del escáner: formatos leídos, todavía fuera del pedido. El precio se fija al pasar a «Mi pedido». */
export interface LineaBorrador {
  productoId: string;
  formatos: number;
}

/** FOTO CONGELADA al enviar. */
export interface LineaSolicitud {
  productoId: string;
  referencia: string;
  ean: string | null;
  nombre: string;
  imagen: string | null;
  formatoEtiqueta: string;
  /** Tipo de formato congelado al enviar (caja, pack…): da nombre a la cantidad aunque cambie la tarifa. */
  formatoTipo: Producto['formato']['tipo'];
  unidadesPorFormato: number;
  precioNetoUnidad: number; // € por unidad
  pvp: number | null;
  versionTarifa: number;
  formatosSolicitados: number;
  formatosActuales: number; // = solicitados salvo ajuste de Central
  ajuste: { motivo: string; por: string; el: string } | null;
}
/** Qué pasa con el porte de un bloque: sin mercancía servida no aplica; si no, pendiente, gratis o con importe. */
export type EstadoPorte = 'no_aplica' | 'pendiente' | 'confirmado' | 'gratis' | 'importe';
export type PorteBloque =
  | { tipo: 'conocido'; importe: Cent; gratisDesde: Cent | null }
  | { tipo: 'pendiente' };
export interface BloqueSolicitud {
  proveedorId: string;
  proveedorNombre: string;
  lineas: LineaSolicitud[];
  pedidoMinimo: Cent | null;
  porte: PorteBloque;
  /** Importe que Central ha confirmado para un porte pendiente (no sobrescribe la condición que vio el socio). */
  porteConfirmado: { importe: Cent; por: string; el: string } | null;
}
export interface EventoSolicitud {
  tipo: 'creada' | 'estado' | 'ajuste' | 'nota' | 'porte';
  el: string;
  por: string;
  estado?: EstadoSolicitud;
  texto?: string;
}
export interface Solicitud {
  id: string;
  numero: string; // SOL-2026-0001
  gardenId: string;
  creadaEl: string;
  estado: EstadoSolicitud;
  bloques: BloqueSolicitud[];
  notaSocio: string | null;
  eventos: EventoSolicitud[];
}

export type EstadoArchivo = 'en_cola' | 'analizando' | 'procesado' | 'error';
export interface ArchivoLote {
  id: string;
  nombre: string;
  tamano: number;
  tipo: 'hoja' | 'pdf' | 'imagen' | 'no_admitido';
  estado: EstadoArchivo; // se re-deriva del tiempo en `procesarArchivos`
  inicioEl: string | null;
  duracionMs: number;
  error: string | null;
}
export type TipoFila = 'alta' | 'cambio';
export type Incidencia = 'identificador_duplicado' | 'formato_incompleto' | 'variacion_precio';
export type DecisionFila = 'pendiente' | 'aceptada' | 'excluida' | 'corregida';
export interface FilaLote {
  id: string;
  tipo: TipoFila;
  productoId: string;
  incidencia: Incidencia | null;
  anterior: Partial<Producto> | null;
  propuesto: Partial<Producto>;
  origen: { archivoId: string; ubicacion: string; valorLeido: string };
  decision: DecisionFila;
  correccion: Partial<Producto> | null;
}
export interface Lote {
  id: string;
  proveedorId: string;
  tipoCarga: 'tarifa' | 'disponible';
  fechaDocumento: FechaISO | null;
  creadoEl: string;
  creadoPor: string;
  estado: 'borrador' | 'procesando' | 'en_revision' | 'publicado' | 'descartado';
  archivos: ArchivoLote[];
  filas: FilaLote[];
  versionResultante: number | null;
}

/** Estados de un pedido a proveedor (de demo; el portal real usa los de WooCommerce). */
export type EstadoPedidoProveedor = 'enviado' | 'confirmado' | 'servido';
export interface EventoPedido {
  tipo: 'estado' | 'reenvio';
  estado?: EstadoPedidoProveedor;
  el: string;
  por: string;
}

/**
 * Estado MUTABLE y persistido. El catálogo base (4.759 artículos) NO está aquí: sale de la semilla
 * (`BaseCatalogo`) y el estado derivado = base + `overrides`.
 */
/** Línea de un pedido de campaña: formato elegido, cantidad y el precio que se vio (`null` = importe a confirmar). */
export interface LineaPedidoCampana {
  propuestaId: string;
  formato: string;
  cantidad: number;
  precio: Cent | null;
}

/** Pedido que un garden envía a Central desde una campaña (`CAM-AAAA-NNNN`). */
export interface PedidoCampana {
  id: string;
  numero: string;
  gardenId: string;
  campanaId: string;
  creadoEl: string;
  lineas: LineaPedidoCampana[];
}

export interface EstadoDemo {
  esquemaVersion: number;
  semillaHash: string; // '' = todavía sin construir contra una semilla
  modo: 'guiado' | 'libre';
  sesion: { usuarioId: string } | null;
  overrides: Record<string, OverrideProducto>;
  catalogos: Record<string, CatalogoProveedor>;
  carritos: Record<string, LineaCarrito[]>;
  /** Borrador del «Pedido por escáner», por garden. */
  borradoresEscaner: Record<string, LineaBorrador[]>;
  solicitudes: Solicitud[];
  contadorSolicitudes: number;
  lotes: Lote[];
  /** Seguimiento de cada pedido a proveedor (clave `PED-2026-0002-1`). El pedido en sí se deriva de la solicitud. */
  seguimientoPedidos: Record<string, EventoPedido[]>;
  /** Última vez que cada garden tocó su carrito (ISO), por gardenId. */
  carritosActualizadosEl: Record<string, string>;
  /** Pedidos de campaña enviados por los gardens, en orden de envío. */
  pedidosCampana: PedidoCampana[];
  /** Última actualización del disponible de cada vivero (ISO), por id de origen. */
  disponiblesActualizadosEl: Record<string, string>;
}

/** Catálogo base derivado de la semilla (no persistido). */
export interface BaseCatalogo {
  productos: Record<string, Producto>;
  proveedores: Record<string, SemillaProveedor>;
  semillaHash: string;
  extraidoEl: FechaISO;
}
