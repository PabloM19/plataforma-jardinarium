export type Vertical = 'brico' | 'planta';
export type FechaISO = string; // 'AAAA-MM-DD'

export interface SemillaPortal {
  esquema: 1;
  fuente: 'centrojardineria.eu';
  extraidoEl: FechaISO;
  proveedores: SemillaProveedor[];
  articulos: SemillaArticulo[];
}

export interface SemillaProveedor {
  id: string; // slug estable propio: 'fansa-deroma'
  nombre: string; // nombre comercial tal como aparece
  vertical: Vertical;
  slugOrigen: string; // '/b2b/<slugOrigen>/'
  urlOrigen: string;
  fechaActualizacion: FechaISO | null; // null = «Fecha de actualización no registrada»
  logo: string | null; // 'img/proveedores/<id>.webp'
  familias: string[]; // categorías visibles en su catálogo
  totalArticulosOrigen: number | null; // recuento del portal (p. ej. 990)
  condiciones: {
    pedidoMinimo: number | null; // € sin IVA; null = no informado
    porte:
      | { tipo: 'conocido'; importe: number; gratisDesde: number | null }
      | { tipo: 'pendiente' };
    textoOrigen: string | null; // literal de condiciones si existe
  };
  conArticulos: boolean; // false = directorio sin catálogo en la demo
  // PROHIBIDO: email, teléfono, persona de contacto, dirección.
}

export interface SemillaArticulo {
  id: string; // `${proveedorId}:${referencia}`
  proveedorId: string;
  referencia: string; // SKU tal cual
  ean: string | null; // 8 o 13 dígitos; null si no consta
  nombre: string;
  nombreBotanico: string | null; // planta
  familia: string;
  descripcion: string | null;
  atributos: Record<string, string>; // 'Diámetro': '14 cm', 'Altura': '25-30 cm', 'Color'...
  /**
   * Rutas locales bajo public/ ('img/productos/<prov>/<ref>.webp') o URL absolutas
   * 'https://centrojardineria.eu/wp-content/uploads/...' (catálogo completo, carga diferida).
   */
  imagenes: string[];
  precioNeto: number; // € por unidad, sin IVA (hasta 4 decimales)
  pvp: number | null; // € por unidad, orientativo
  precioOrigenTexto: string; // literal leído: '1,25 €' / '30,00 € caja'
  formato: {
    tipo: 'unidad' | 'pack' | 'caja' | 'bandeja';
    unidades: number; // múltiplo de compra (caja de 24 → 24; unidad → 1)
    etiqueta: string; // 'Caja 24 ud'
  };
  /**
   * Logística de planta. Poleplants informa cajas por piso y pisos por carro; Coplant informa plantas por
   * piso y plantas por carry (sin forzar el modelo de cajas). Los campos que no aplican van a null.
   */
  equivalencias: {
    cajasPorPiso: number | null;
    pisosPorCarry: number | null;
    plantasPorPiso: number | null;
    plantasPorCarry: number | null;
  } | null;
  /** `origen: 'simulado'`: el portal no publica cifras de stock; se generan de forma determinista. */
  disponible: { cantidad: number; unidad: 'unidades' | 'cajas'; fecha: FechaISO; origen: 'simulado' | 'portal' } | null;
  urlOrigen: string; // trazabilidad
  reservadoParaAlta: boolean; // true = no está en v1; el lote simulado lo trae como «alta»
  destacado: boolean; // true = artículo con foto local, usado por el guion y los destacados
  outlet: boolean; // true = tiene la categoría OUTLET en el portal (para mostrar una etiqueta)
}

/**
 * Forma en disco de `semilla-portal.json` (para ocupar menos): las claves vacías se omiten y
 * `hidratarSemilla()` las restituye (ean/nombreBotanico/descripcion/pvp/equivalencias/disponible → null,
 * atributos → {}, reservadoParaAlta/destacado → false).
 */
export type SemillaArticuloCompacto = Omit<
  SemillaArticulo,
  'ean' | 'nombreBotanico' | 'descripcion' | 'atributos' | 'pvp' | 'equivalencias' | 'disponible' | 'reservadoParaAlta' | 'destacado' | 'outlet'
> &
  Partial<
    Pick<
      SemillaArticulo,
      'ean' | 'nombreBotanico' | 'descripcion' | 'atributos' | 'pvp' | 'equivalencias' | 'disponible' | 'reservadoParaAlta' | 'destacado' | 'outlet'
    >
  >;

export interface SemillaPortalCompacta extends Omit<SemillaPortal, 'articulos'> {
  articulos: SemillaArticuloCompacto[];
}
