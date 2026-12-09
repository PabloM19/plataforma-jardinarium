import { usuarios } from './escenario-demo';

/**
 * Datos de demo de la administración de Central. Todo es ficticio: cargos por función y correos `.example`.
 * Lo que se puede derivar (proveedores, socios, últimos envíos) NO está aquí.
 */
export interface AdministradorDemo {
  id: string;
  cargo: string;
  email: string;
  permisos: string;
}

/** Los administradores de Central: el usuario de Central de la demo y dos cargos más, identificados por función. */
export const ADMINISTRADORES: readonly AdministradorDemo[] = [
  ...usuarios
    .filter((u) => u.rol === 'central')
    .map((u) => ({ id: u.id, cargo: u.cargo, email: u.email, permisos: 'Tarifas, disponibles, pedidos y usuarios' })),
  { id: 'adm-direccion', cargo: 'Dirección de compras', email: 'direccion@jardinarium.example', permisos: 'Cuadro de mando y campañas' },
  { id: 'adm-sistemas', cargo: 'Administración del portal', email: 'sistemas@jardinarium.example', permisos: 'Usuarios, correo y rendimiento' },
];

/** Configuración de correo de demo (valores de ejemplo, mostrados en solo lectura). */
export const CONFIGURACION_CORREO = {
  remitente: { nombre: 'Jardinarium', correo: 'portal@jardinarium.example', responderA: 'compras@jardinarium.example' },
  servidor: { host: 'smtp.jardinarium.example', puerto: 587, seguridad: 'STARTTLS' },
} as const;

export const ROTULO_DATO_DEMO = 'de demo';
