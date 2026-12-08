import { Carrot, Flower2, Home, Layers, Sprout, Sun, TreePalm, Trees, type LucideIcon } from 'lucide-react';

/**
 * Campañas de la Central: dato del portal a 08/12/2026 (nombres, entregas, formatos, precios por formato y las
 * composiciones que se pudieron leer). Los precios van en céntimos; `null` = «Importe a confirmar».
 */
export interface FormatoCampana {
  formato: string;
  precio: number | null;
}

export interface PisoComposicion {
  piso: number;
  planta: string;
  maceta: string;
  cantidad: number;
}

export interface Composicion {
  resumen: string;
  nota?: string;
  pisos: PisoComposicion[];
  condicion: string;
}

export interface Propuesta {
  id: string;
  familia: string;
  proveedor: string;
  /** «Fitoralia vía Corma»: el proveedor es Fitoralia y el pedido pasa por Corma. */
  via?: string;
  nombre: string;
  /** Texto de entrega tal como lo muestra el portal. */
  entrega: string;
  /** Mes de la campaña, solo si el portal la divide por meses. */
  mes?: string;
  formatos: FormatoCampana[];
  /** Solo las que se leyeron en el portal; sin ella no hay «Ver composición». */
  composicion?: Composicion;
}

export interface Campana {
  id: string;
  nombre: string;
  descripcion: string;
  /** Rango de entregas de la campaña completa (texto del portal). */
  entregas: string;
  /** Propuestas que tiene la campaña en el portal real. */
  enPortal: number;
  /** Qué parte trae la demo cuando no son todas. */
  alcanceDemo?: string;
  propuestas: Propuesta[];
}

export const TEXTO_CAMPANA = 'Consulta la composición, elige el formato y prepara tu pedido para la Central.';

const p = (
  id: string,
  familia: string,
  proveedor: string,
  nombre: string,
  entrega: string,
  formatos: [string, number | null][],
  extra: Partial<Propuesta> = {},
): Propuesta => ({ id, familia, proveedor, nombre, entrega, formatos: formatos.map(([formato, precio]) => ({ formato, precio })), ...extra });

const FEB = { mes: 'Febrero' };

export const CAMPANAS: Campana[] = [
  {
    id: 'mesas-tematicas-2027',
    nombre: 'Mesas temáticas 2027',
    descripcion: 'Mesas de temporada listas para exponer: huerto, flor y suculentas, de marzo a junio.',
    entregas: 'De marzo a junio',
    enPortal: 7,
    propuestas: [
      p('MESA 01', 'Huerto', 'Corma', 'Aromáticas y Herbbio', '1 de marzo – 30 de abril', [['Mesa', null]], {
        composicion: {
          resumen: '120 aromáticas variadas M14 y 120 aromáticas ecológicas M14.',
          pisos: [
            { piso: 1, planta: 'Aromáticas variadas', maceta: 'M14', cantidad: 120 },
            { piso: 2, planta: 'Aromáticas ecológicas', maceta: 'M14', cantidad: 120 },
          ],
          condicion: 'El importe aplicable lo determina la Central.',
        },
      }),
      p('MESA 02', 'Huerto', 'Corma', 'Fresones Mix', '1 de marzo – 26 de abril', [['Mesa', null]]),
      p('MESA 03', 'Flor de temporada', 'Corma', 'Daisys Mix HOLA', '1–30 de abril', [['Mesa', 21866]]),
      p('MESA 04', 'Huerto', 'Fitoralia', 'Tomates', '1 de marzo – 30 de abril', [['Mesa', null]], { via: 'Corma' }),
      p('MESA 04 BIS', 'Huerto', 'Fitoralia', 'Complemento tomates · Injertados y VIP', 'Abril–mayo', [['1 CC', null], ['½ CC', null]]),
      p('MESA 05', 'Suculentas', 'Corma', 'Suculentas', '1–28 de junio', [['Mesa', null]]),
      p('MESA 06', 'Patio y jardín', 'Sempreflora', 'SunPatiens', 'Abril–mayo · Fecha a confirmar', [['1 CC', null]]),
    ],
  },
  {
    id: 'cc-primavera-verano-2027',
    nombre: 'CC Primavera Verano 2027',
    descripcion: 'Carros de planta (CC) para la campaña de primavera y verano, con entregas de enero a diciembre.',
    entregas: 'De enero a diciembre',
    enPortal: 100,
    alcanceDemo: 'febrero',
    propuestas: [
      p('FEB 01', 'Cactus', 'La Pacheca', 'Especial cactus Color', '4 ene – 31 dic', [['1 CC', 76428]], {
        ...FEB,
        composicion: {
          resumen: 'Cactus Menorca, Ibiza, Mallorca y Coco en distintos formatos.',
          pisos: [
            { piso: 1, planta: 'Cactacea Cactus Menorca Color', maceta: '5,5', cantidad: 120 },
            { piso: 2, planta: 'Cactacea Cactus Ibiza Color', maceta: '8,5', cantidad: 48 },
            { piso: 3, planta: 'Cactacea Cactus Menorca Color', maceta: '10,5', cantidad: 36 },
            { piso: 4, planta: 'Cactacea Cactus Mallorca Color', maceta: '12', cantidad: 36 },
            { piso: 5, planta: 'Cactacea Cactus Mallorca Color', maceta: '12', cantidad: 36 },
            { piso: 6, planta: 'Cactacea Coco Cactus', maceta: '14', cantidad: 36 },
            { piso: 7, planta: 'Cactacea Cactus', maceta: '17', cantidad: 24 },
          ],
          condicion: 'Pedido mínimo de 2 CC. Puedes combinar este carro con un CC de selección libre.',
        },
      }),
      p('FEB 02', 'Cactus', 'La Pacheca', 'Especial cactus Terra', '4 ene – 31 dic', [['1 CC', 71238]], FEB),
      p('FEB 03', 'Interior', 'Veraleza', 'Anthurium nacional San Valentín', '25 ene – 12 feb', [['1 CC', 42492], ['½ CC', null]], {
        ...FEB,
        composicion: {
          resumen: 'CC completo. Anthurium Mix en macetas de 14 y 17 cm, y Anthurium rojo en 17 cm.',
          nota: 'Composición de referencia del Libro Blanco. El reparto para medio CC se confirma con la Central.',
          pisos: [
            { piso: 1, planta: 'Anthurium Mix', maceta: '14', cantidad: 36 },
            { piso: 2, planta: 'Anthurium Mix', maceta: '17', cantidad: 24 },
            { piso: 3, planta: 'Anthurium ROJO', maceta: '17', cantidad: 24 },
          ],
          condicion: 'La ficha indica ambos formatos. El importe y la composición del medio CC están por confirmar.',
        },
      }),
      p('FEB 04', 'Huerto', 'Flora Toscana', 'Especial frutales Pistoia', '1–26 feb', [['CC doble', null]], FEB),
      p('FEB 05', 'Balcón', 'Sempreflora', 'Especial Dianthus Collection', '1–26 feb', [['1 CC', null], ['½ CC', null]], FEB),
      p('FEB 06', 'Huerto', 'Flora Toscana', 'Cítricos de Sicilia vía Pistoia', '1–26 feb', [['1 CC', null]], FEB),
      p('FEB 07', 'Rosal', 'Bada', 'Rosales David Austin', '1–28 feb', [['1 CC', 95324]], {
        ...FEB,
        composicion: {
          resumen: '10 trepadores en 10 L y 42 arbustivos en 6 L.',
          pisos: [
            { piso: 1, planta: 'DAVID AUSTIN ROSES 10L - TREPADOR', maceta: '10L', cantidad: 10 },
            { piso: 2, planta: 'DAVID AUSTIN ROSES 6L - ARBUSTIU', maceta: '6L', cantidad: 21 },
            { piso: 3, planta: 'DAVID AUSTIN ROSES 6L - ARBUSTIU', maceta: '6L', cantidad: 21 },
          ],
          condicion:
            'Mínimo de 2 CC en Asturias y Galicia, con entregas en semanas pares. Puedes completar con un CC de selección libre. Cartelería opcional de 25 €, previa reserva.',
        },
      }),
      p('FEB 08', 'Rosal', 'Bada', 'Rosales David Austin en brotación', '1–28 feb', [['½ CC', 62595]], FEB),
      p('FEB 09', 'Huerto', 'Flora Toscana', 'Todos Frutos', '1–26 feb', [['CC doble', 63220]], FEB),
      p('FEB 10', 'Patio y jardín', 'Corma', 'Especial Viburnum HOLA', '15–21 feb', [['1 CC', null]], FEB),
      p('FEB 11', 'Jardín', 'Viveros Mas de Valero', 'Especial olivos', '15 feb – 19 mar', [['Palé', 64300]], FEB),
      p('FEB 12', 'Jardín', 'Viveros Mas de Valero', 'Trachycarpus fortuneii', '15 feb – 19 mar', [['Palé', 63300]], FEB),
      p('FEB 13', 'Balcón', 'Corma', 'Especial Dianthus', '22–28 feb', [['1 CC', null]], FEB),
    ],
  },
];

/** Bloque de color e icono de cada familia (las propuestas no llevan foto en la demo). */
export interface EstiloFamilia {
  icono: LucideIcon;
  /** Clases del fondo del bloque. */
  fondo: string;
  /** Clases del color del icono. */
  color: string;
}

export const ESTILO_FAMILIA: Record<string, EstiloFamilia> = {
  Cactus: { icono: Sun, fondo: 'from-aviso-soft to-central-soft', color: 'text-aviso' },
  Interior: { icono: Home, fondo: 'from-error-soft to-aviso-soft', color: 'text-error' },
  Huerto: { icono: Carrot, fondo: 'from-aviso-soft to-exito-soft', color: 'text-aviso' },
  Balcón: { icono: Flower2, fondo: 'from-info-soft to-planta-soft', color: 'text-info' },
  Rosal: { icono: Flower2, fondo: 'from-error-soft to-central-soft', color: 'text-error' },
  'Patio y jardín': { icono: Trees, fondo: 'from-planta-soft to-exito-soft', color: 'text-planta' },
  Jardín: { icono: TreePalm, fondo: 'from-exito-soft to-planta-soft', color: 'text-exito' },
  'Flor de temporada': { icono: Sprout, fondo: 'from-info-soft to-central-soft', color: 'text-info' },
  Suculentas: { icono: Layers, fondo: 'from-planta-soft to-brico-soft', color: 'text-planta' },
};

/** Estilo de reserva para una familia que no esté en la tabla. */
export const ESTILO_FAMILIA_BASE: EstiloFamilia = { icono: Sprout, fondo: 'from-planta-soft to-fondo', color: 'text-marca' };
