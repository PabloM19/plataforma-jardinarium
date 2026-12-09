import type { SemillaProveedor } from './esquema-semilla';
import type { EstadoSolicitud } from '../domain/tipos';

/**
 * Escenario de demo, escrito a mano y SIN importes: el histórico elige artículos de la semilla con un
 * criterio determinista y sus precios/totales se calculan al construir el estado.
 * Subir este número al cambiar el escenario fuerza el reinicio de lo persistido.
 */
export const VERSION_ESCENARIO = 5;

/** Dirección de envío FICTICIA de un garden (dato de escenario: la demo no usa direcciones reales). */
export interface DireccionEnvio {
  id: string;
  etiqueta: string;
  linea: string;
  predeterminada: boolean;
}
export interface Garden {
  id: string;
  nombre: string;
  direcciones: DireccionEnvio[];
}
export interface UsuarioDemo {
  id: string;
  rol: 'socio' | 'central';
  gardenId: string | null;
  /** Correo ficticio (dominio .example) para el formulario de acceso de la demo. */
  email: string;
  /** Etiqueta corta del perfil (selector de la barra de demo y botones de acceso). */
  etiqueta: string;
  /** Cargo del usuario en su organización (los usuarios se identifican por organización y cargo, no por nombre). */
  cargo: string;
}

export const gardens: Garden[] = [
  {
    id: 'berroa',
    nombre: 'Berroa Garden',
    direcciones: [
      { id: 'tienda', etiqueta: 'Tienda', linea: 'Calle de la Demo 12 · 00001 Ciudad de Ejemplo', predeterminada: true },
      { id: 'almacen', etiqueta: 'Almacén', linea: 'Polígono Ficticio, nave 4 · 00001 Ciudad de Ejemplo', predeterminada: false },
    ],
  },
  {
    id: 'cornella',
    nombre: 'Jardinarium Garden Cornellà',
    direcciones: [{ id: 'tienda', etiqueta: 'Tienda', linea: 'Avenida de Prueba 3 · 00002 Villa de Muestra', predeterminada: true }],
  },
];

export const usuarios: UsuarioDemo[] = [
  { id: 'usr-berroa', etiqueta: 'Berroa', rol: 'socio', gardenId: 'berroa', email: 'compras@berroagarden.example', cargo: 'Responsable de compras' },
  { id: 'usr-cornella', etiqueta: 'Cornellà', rol: 'socio', gardenId: 'cornella', email: 'planta@gardencornella.example', cargo: 'Jefe de sección de planta' },
  { id: 'usr-central', etiqueta: 'Central', rol: 'central', gardenId: null, email: 'central@jardinarium.example', cargo: 'Compras y tramitación' },
];

/**
 * Proveedores que el portal real publica en Deco (el resto de los que no son viveros va a Brico). A validar con Jardinarium:
 * la semilla solo distingue «brico» y «planta», así que la pertenencia a Deco es un dato del escenario.
 */
export const proveedoresDeco: readonly string[] = ['fansa-deroma'];

/** Proveedor de la tarifa del guion (modo guiado). */
export const proveedorGuion = 'fansa-deroma';

/** Garden del guion (el que pide la referencia publicada). */
export const gardenGuion = 'berroa';

/**
 * Selecciona el artículo de la semilla: publicado, con disponible suficiente, ordenado por
 * (destacado primero, referencia) y tomado en la posición `indice`. Funciona con cualquier semilla.
 */
export interface PlantillaLinea {
  proveedorId: string;
  indice: number;
  formatos: number;
}
export interface PlantillaSolicitud {
  gardenId: string;
  creadaEl: string;
  revisionEl?: string;
  tramitadaEl?: string;
  estadoFinal: EstadoSolicitud;
  lineas: PlantillaLinea[];
  nota: string | null;
  /** Ajustes de Central durante la revisión; `linea` es la posición en `lineas`. */
  ajustes?: { linea: number; formatos: number; motivo: string; el: string }[];
  /** Notas de Central al socio durante la revisión. */
  notasCentral?: { texto: string; el: string }[];
  /** Portes que Central confirma en la revisión (importe en `porteConfirmadoDemo`). */
  portesConfirmados?: { proveedorId: string; el: string }[];
  /** Seguimiento del pedido a proveedor de cada bloque, una vez tramitada (el pedido nace «Enviado al proveedor»). */
  seguimientoPedidos?: { proveedorId: string; estado: 'confirmado' | 'servido'; el: string }[];
}

/** Fechas fijas de noviembre/diciembre de 2026, ordenadas en el tiempo: fijan la numeración SOL-2026-000N. */
export const solicitudesHistoricas: PlantillaSolicitud[] = [
  {
    gardenId: 'cornella',
    creadaEl: '2026-11-05T09:30:00.000Z',
    revisionEl: '2026-11-05T14:00:00.000Z',
    tramitadaEl: '2026-11-06T10:15:00.000Z',
    estadoFinal: 'tramitada',
    lineas: [
      { proveedorId: 'fiskars-gerber', indice: 0, formatos: 2 },
      { proveedorId: 'fiskars-gerber', indice: 1, formatos: 1 },
    ],
    nota: 'Reposición de herramienta de primavera.',
    portesConfirmados: [{ proveedorId: 'fiskars-gerber', el: '2026-11-06T09:40:00.000Z' }],
    seguimientoPedidos: [{ proveedorId: 'fiskars-gerber', estado: 'servido', el: '2026-11-12T09:00:00.000Z' }],
  },
  {
    gardenId: 'berroa',
    creadaEl: '2026-11-12T08:45:00.000Z',
    revisionEl: '2026-11-12T12:20:00.000Z',
    tramitadaEl: '2026-11-13T09:00:00.000Z',
    estadoFinal: 'tramitada',
    lineas: [
      { proveedorId: 'fansa-deroma', indice: 0, formatos: 3 },
      { proveedorId: 'fansa-deroma', indice: 1, formatos: 2 },
      { proveedorId: 'coplant', indice: 0, formatos: 2 },
    ],
    nota: null,
    ajustes: [
      {
        linea: 0,
        formatos: 2,
        motivo: 'El proveedor sirve una caja menos hasta la próxima remesa.',
        el: '2026-11-12T13:05:00.000Z',
      },
    ],
    notasCentral: [
      { texto: 'Te enviamos la tercera caja con el siguiente pedido, sin coste de porte adicional.', el: '2026-11-12T13:10:00.000Z' },
    ],
    portesConfirmados: [{ proveedorId: 'coplant', el: '2026-11-12T15:30:00.000Z' }],
    seguimientoPedidos: [
      { proveedorId: 'fansa-deroma', estado: 'servido', el: '2026-11-20T10:00:00.000Z' },
      { proveedorId: 'coplant', estado: 'confirmado', el: '2026-11-14T09:30:00.000Z' },
    ],
  },
  {
    gardenId: 'berroa',
    creadaEl: '2026-11-26T10:10:00.000Z',
    revisionEl: '2026-11-27T08:30:00.000Z',
    estadoFinal: 'en_revision',
    lineas: [
      { proveedorId: 'fiskars-gerber', indice: 2, formatos: 2 },
      { proveedorId: 'fiskars-gerber', indice: 3, formatos: 1 },
    ],
    nota: 'Si no hay todo, servir lo que haya.',
  },
  {
    gardenId: 'berroa',
    creadaEl: '2026-12-02T09:20:00.000Z',
    revisionEl: '2026-12-02T11:45:00.000Z',
    tramitadaEl: '2026-12-03T08:50:00.000Z',
    estadoFinal: 'tramitada',
    lineas: [
      { proveedorId: 'coplant', indice: 1, formatos: 1 },
      { proveedorId: 'fansa-deroma', indice: 3, formatos: 2 },
    ],
    nota: 'Entrega por la mañana, por favor.',
  },
  {
    gardenId: 'cornella',
    creadaEl: '2026-12-01T11:00:00.000Z',
    estadoFinal: 'recibida',
    lineas: [
      { proveedorId: 'fansa-deroma', indice: 2, formatos: 2 },
      { proveedorId: 'fiskars-gerber', indice: 4, formatos: 1 },
    ],
    nota: null,
  },
];

export interface PlantillaPedidoCampana {
  gardenId: string;
  campanaId: string;
  creadoEl: string;
  lineas: { propuestaId: string; formato: string; cantidad: number }[];
}

/** Pedidos de campaña ya enviados. Sin importes: el precio de cada línea sale de `data/campanas.ts` al crearlos. */
export const pedidosCampanaHistoricos: PlantillaPedidoCampana[] = [
  {
    gardenId: 'cornella',
    campanaId: 'mesas-tematicas-2027',
    creadoEl: '2026-11-19T10:05:00.000Z',
    lineas: [
      { propuestaId: 'MESA 03', formato: 'Mesa', cantidad: 2 },
      { propuestaId: 'MESA 01', formato: 'Mesa', cantidad: 1 },
      { propuestaId: 'MESA 02', formato: 'Mesa', cantidad: 1 },
    ],
  },
  {
    gardenId: 'cornella',
    campanaId: 'cc-primavera-verano-2027',
    creadoEl: '2026-12-04T09:40:00.000Z',
    lineas: [
      { propuestaId: 'FEB 01', formato: '1 CC', cantidad: 2 },
      { propuestaId: 'FEB 07', formato: '1 CC', cantidad: 2 },
      { propuestaId: 'FEB 04', formato: 'CC doble', cantidad: 1 },
    ],
  },
];

/**
 * CONDICIONES DE DEMO: el portal no publica pedido mínimo ni portes. Solo se aplican donde la semilla
 * no los trae (null / pendiente), y la UI los rotula como «condiciones de demo».
 */
export const condicionesDemo: Record<string, Pick<SemillaProveedor['condiciones'], 'pedidoMinimo' | 'porte'>> = {
  'fansa-deroma': { pedidoMinimo: 300, porte: { tipo: 'conocido', importe: 45, gratisDesde: 600 } },
  'fiskars-gerber': { pedidoMinimo: 250, porte: { tipo: 'pendiente' } },
  hortalia: { pedidoMinimo: 150, porte: { tipo: 'conocido', importe: 30, gratisDesde: 400 } },
  'catral-nortene': { pedidoMinimo: 200, porte: { tipo: 'pendiente' } },
  sidipal: { pedidoMinimo: 150, porte: { tipo: 'pendiente' } },
  coplant: { pedidoMinimo: 400, porte: { tipo: 'pendiente' } },
  poleplants: { pedidoMinimo: 500, porte: { tipo: 'conocido', importe: 60, gratisDesde: 1200 } },
};

/**
 * PORTES CONFIRMADOS DE DEMO (en euros): importe que Central confirma en el histórico para los proveedores con
 * porte pendiente. La solicitud de COPLANT que no los lista (SOL-2026-0005) queda «Tramitada · porte pendiente».
 */
export const porteConfirmadoDemo: Record<string, number> = {
  'fiskars-gerber': 25,
  coplant: 35,
};

export function aplicarCondicionesDemo(proveedores: SemillaProveedor[]): SemillaProveedor[] {
  return proveedores.map((p) => {
    const demo = condicionesDemo[p.id];
    if (!demo) return p;
    return {
      ...p,
      condiciones: {
        ...p.condiciones,
        pedidoMinimo: p.condiciones.pedidoMinimo ?? demo.pedidoMinimo,
        porte: p.condiciones.porte.tipo === 'pendiente' ? demo.porte : p.condiciones.porte,
      },
    };
  });
}

/** Organización del usuario: su garden, o la Central de compras. */
export function organizacionDe(u: UsuarioDemo): string {
  return u.gardenId ? (gardenPorId(u.gardenId)?.nombre ?? '') : 'Jardinarium · Central de compras';
}
/** Cómo consta el usuario en los historiales («por …»): su garden, o «Central de compras». */
export function actorDe(u: UsuarioDemo): string {
  return u.gardenId ? (gardenPorId(u.gardenId)?.nombre ?? u.gardenId) : 'Central de compras';
}
export function usuarioPorId(id: string): UsuarioDemo | undefined {
  return usuarios.find((u) => u.id === id);
}
export function gardenPorId(id: string): Garden | undefined {
  return gardens.find((g) => g.id === id);
}
