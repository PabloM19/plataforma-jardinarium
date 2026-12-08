/**
 * Mapa de pantallas del portal actual (inventario del 08/12/2026) y dónde está cada una en la demo.
 * `ruta: null` y `fuera: false` = pendiente de una fase de la ampliación; `fuera: true` = fuera de alcance.
 * La fase que crea una ruta la apunta aquí.
 */
export type PerfilPantalla = 'central' | 'socio';

export interface PantallaPortal {
  id: string;
  /** Nombre en el portal actual. */
  nombre: string;
  perfil: PerfilPantalla;
  /** Ruta en la demo (puede llevar `?consulta`); `null` si no existe. */
  ruta: string | null;
  fuera: boolean;
}

const p = (id: string, nombre: string, perfil: PerfilPantalla, ruta: string | null, fuera = false): PantallaPortal => ({ id, nombre, perfil, ruta, fuera });

export const MAPA_PORTAL: readonly PantallaPortal[] = [
  p('bienvenida', 'Bienvenida del socio', 'socio', '/socio'),
  p('catalogo-brico', 'Catálogos Brico del socio', 'socio', '/socio/brico'),
  p('catalogo-deco', 'Catálogos Deco del socio', 'socio', '/socio/deco'),
  p('catalogo-planta', 'Disponibles de Planta Viva del socio', 'socio', '/socio/planta'),
  p('escaner', 'Pedido por escáner', 'socio', '/socio/escaner'),
  p('pedido-en-curso', 'Pedidos abiertos y carrito del socio', 'socio', '/socio/pedido'),
  p('campanas-socio', 'Campañas de la Central', 'socio', '/socio/campanas'),
  p('novedades', 'Últimas novedades', 'socio', '/socio/novedades'),
  p('inicio-central', 'Inicio del panel de gestión', 'central', '/central'),
  p('abiertos-brico', 'Pedidos abiertos de Brico', 'central', '/central/carritos?area=brico'),
  p('abiertos-deco', 'Pedidos abiertos de Deco', 'central', '/central/carritos?area=deco'),
  p('abiertos-planta', 'Pedidos abiertos de Planta Viva', 'central', '/central/carritos?area=planta'),
  p('pedidos-proveedores', 'Pedidos a proveedores', 'central', '/central/pedidos-proveedores'),
  p('pedidos-campana', 'Pedidos de campaña', 'central', '/central/pedidos-campana'),
  p('catalogos-brico', 'Catálogos Brico (importador)', 'central', '/central/catalogos?area=brico'),
  p('catalogos-deco', 'Catálogos Deco (importador)', 'central', '/central/catalogos?area=deco'),
  p('disponibles', 'Disponibles de vivero', 'central', '/central/disponibles'),
  p('control-vigencia', 'Control de disponibles', 'central', '/central/vigencia'),
  p('fotografias', 'Fotografías de vivero', 'central', null),
  p('cuadro-mando', 'Cuadro de mando', 'central', '/central/cuadro-mando'),
  p('usuarios', 'Usuarios', 'central', null),
  p('configuracion', 'Configuración de correo', 'central', null),
  p('rendimiento', 'Rendimiento', 'central', null),
  p('mi-cuenta', 'Mi cuenta', 'central', null),
  p('woocommerce', 'WooCommerce, WCFM y escritorio de WordPress', 'central', null, true),
  p('checkout', 'Checkout con dirección, pago e impuestos', 'socio', null, true),
];

/** Ruta sin la consulta (`/central/carritos?area=deco` → `/central/carritos`). */
export function rutaSinConsulta(ruta: string): string {
  return ruta.split('?')[0]!;
}

/** Pantallas del portal actual que esta demo todavía no enseña (pendientes o fuera de alcance). */
export function pantallasFueraDeDemo(mapa: readonly PantallaPortal[] = MAPA_PORTAL): PantallaPortal[] {
  return mapa.filter((x) => x.ruta === null);
}

/** Frase de «Fuera de esta demo» derivada del mapa: lo que sigue solo en el portal actual. */
export function textoFueraDeDemo(mapa: readonly PantallaPortal[] = MAPA_PORTAL): string {
  const nombres = pantallasFueraDeDemo(mapa).map((x) => x.nombre);
  if (nombres.length === 0) return 'Fuera de esta demo: nada de lo que ya enseña el portal actual, salvo sus sistemas de origen.';
  return `Fuera de esta demo: ${nombres.join('; ')}. Siguen en el portal actual.`;
}
