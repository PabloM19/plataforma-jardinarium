import { conflictoIdentificadores } from './lote-simulado';
import type { SemillaPortal, SemillaProveedor } from '../data/esquema-semilla';
import type {
  BaseCatalogo,
  CatalogoProveedor,
  EstadoDemo,
  FilaLote,
  OverrideProducto,
  Producto,
  VersionCatalogo,
} from './tipos';

/** Hash FNV-1a de lo que afecta al estado derivado (ids, precios, formatos, reservas y condiciones). */
export function hashSemilla(s: SemillaPortal, extra = ''): string {
  let h = 0x811c9dc5;
  const mezcla = (t: string) => {
    for (let i = 0; i < t.length; i++) {
      h ^= t.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  };
  mezcla(`${s.extraidoEl}|${s.articulos.length}|${extra}`);
  for (const p of s.proveedores) {
    mezcla(`${p.id}|${p.fechaActualizacion ?? ''}|${p.conArticulos}|${JSON.stringify(p.condiciones)}`);
  }
  for (const a of s.articulos) {
    mezcla(`${a.id}|${a.precioNeto}|${a.formato.unidades}|${a.reservadoParaAlta ? 1 : 0}|${a.disponible?.cantidad ?? ''}`);
  }
  return h.toString(16).padStart(8, '0');
}

/** Catálogo base (v1) a partir de la semilla. Los reservados quedan como no publicados. */
export function construirBase(
  semilla: SemillaPortal,
  proveedores: SemillaProveedor[] = semilla.proveedores,
  hashExtra = '',
): BaseCatalogo {
  const productos: Record<string, Producto> = {};
  const fechaProveedor = new Map(proveedores.map((p) => [p.id, p.fechaActualizacion]));
  for (const { reservadoParaAlta, ...resto } of semilla.articulos) {
    // Una sola fecha de «disponible según vivero»: la de actualización del proveedor, si consta.
    const fecha = fechaProveedor.get(resto.proveedorId);
    productos[resto.id] = {
      ...resto,
      disponible: resto.disponible && fecha ? { ...resto.disponible, fecha } : resto.disponible,
      publicado: !reservadoParaAlta,
      altaEnVersion: null,
      cambioPrecioEnVersion: null,
      precioAnterior: null,
    };
  }
  return {
    productos,
    proveedores: Object.fromEntries(proveedores.map((p) => [p.id, p])),
    semillaHash: hashSemilla(semilla, hashExtra),
    extraidoEl: semilla.extraidoEl,
  };
}

/** Catálogos v1 por proveedor con catálogo; `publicadaEl` = fecha de actualización del proveedor. */
export function catalogosIniciales(base: BaseCatalogo): Record<string, CatalogoProveedor> {
  const salida: Record<string, CatalogoProveedor> = {};
  for (const p of Object.values(base.proveedores)) {
    if (!p.conArticulos) continue;
    salida[p.id] = {
      proveedorId: p.id,
      versiones: [
        {
          numero: 1,
          publicadaEl: p.fechaActualizacion,
          publicadaPor: 'Carga inicial',
          loteId: null,
          resumen: { altas: 0, cambios: 0, pendientes: 0, excluidas: 0 },
        },
      ],
    };
  }
  return salida;
}

const cache = new WeakMap<object, { base: BaseCatalogo; resultado: Record<string, Producto> }>();

/** Estado derivado: productos de la semilla con los overrides aplicados. Memoizado por identidad. */
export function productosVigentes(base: BaseCatalogo, overrides: Record<string, OverrideProducto>): Record<string, Producto> {
  const claves = Object.keys(overrides);
  if (claves.length === 0) return base.productos;
  const previo = cache.get(overrides);
  if (previo && previo.base === base) return previo.resultado;
  const resultado: Record<string, Producto> = { ...base.productos };
  for (const id of claves) {
    const b = base.productos[id];
    const o = overrides[id];
    if (b && o) resultado[id] = { ...b, ...o };
  }
  cache.set(overrides, { base, resultado });
  return resultado;
}

export function versionVigente(catalogos: EstadoDemo['catalogos'], proveedorId: string): VersionCatalogo | null {
  const v = catalogos[proveedorId]?.versiones;
  return v?.[v.length - 1] ?? null;
}

const CAMPOS_EDITABLES = ['precioNeto', 'pvp', 'ean', 'referencia', 'equivalencias', 'formato'] as const;

export function valoresEfectivos(fila: FilaLote): Partial<Producto> {
  return { ...fila.propuesto, ...(fila.correccion ?? {}) };
}

/** Lo que publicaría el lote ahora: altas y cambios aceptados/corregidos, y filas pendientes o excluidas. */
export function resumenPublicacion(filas: readonly FilaLote[]): VersionCatalogo['resumen'] {
  const aplicada = (f: FilaLote) => f.decision === 'aceptada' || f.decision === 'corregida';
  return {
    altas: filas.filter((f) => f.tipo === 'alta' && aplicada(f)).length,
    cambios: filas.filter((f) => f.tipo === 'cambio' && aplicada(f)).length,
    pendientes: filas.filter((f) => f.decision === 'pendiente').length,
    excluidas: filas.filter((f) => f.decision === 'excluida').length,
  };
}

export interface DesglosePublicacion {
  altas: number;
  cambios: number;
  /** Cambios de precio no aplicados (pendientes o excluidos): la referencia mantiene su precio vigente. */
  mantienenPrecio: number;
  /** Altas no aplicadas (pendientes o excluidas): siguen fuera del catálogo. */
  altasSinPublicar: number;
  pendientes: number;
  excluidas: number;
}

/** Qué entra, qué mantiene su precio y qué queda fuera al publicar, derivado de las filas del lote. */
export function desglosePublicacion(filas: readonly FilaLote[]): DesglosePublicacion {
  const r = resumenPublicacion(filas);
  const aplicada = (f: FilaLote) => f.decision === 'aceptada' || f.decision === 'corregida';
  return {
    altas: r.altas,
    cambios: r.cambios,
    mantienenPrecio: filas.filter((f) => f.tipo === 'cambio' && !aplicada(f)).length,
    altasSinPublicar: filas.filter((f) => f.tipo === 'alta' && !aplicada(f)).length,
    pendientes: r.pendientes,
    excluidas: r.excluidas,
  };
}

/**
 * Publica el lote: aplica SOLO las filas aceptadas/corregidas, deja las pendientes en su versión anterior
 * y crea la versión n+1. No toca `solicitudes` (están congeladas).
 */
export function publicarLote(
  estado: EstadoDemo,
  productos: Record<string, Producto>,
  loteId: string,
  usuario: string,
  el: string,
): EstadoDemo {
  const lote = estado.lotes.find((l) => l.id === loteId);
  if (!lote) throw new Error('Lote no encontrado');
  if (lote.estado !== 'en_revision') throw new Error('Solo se puede publicar un lote en revisión');
  const catalogo = estado.catalogos[lote.proveedorId];
  if (!catalogo) throw new Error('El proveedor no tiene catálogo vigente');
  const aplicadas = lote.filas.filter((f) => f.decision === 'aceptada' || f.decision === 'corregida');
  if (aplicadas.length === 0) throw new Error('No hay filas aceptadas que publicar');
  for (const f of aplicadas) {
    if (f.tipo === 'alta' && productos[f.productoId]?.publicado) throw new Error('Una alta del lote ya está publicada');
    if (f.decision === 'aceptada' && (f.incidencia === 'identificador_duplicado' || f.incidencia === 'formato_incompleto')) {
      throw new Error('Una fila con incidencia de datos solo se publica corregida');
    }
  }

  const conflicto = conflictoIdentificadores(lote.filas, productos);
  if (conflicto) throw new Error(conflicto);
  for (const f of aplicadas) {
    const ef = valoresEfectivos(f);
    const actual = productos[f.productoId];
    const neto = ef.precioNeto ?? actual?.precioNeto;
    const pvp = ef.pvp !== undefined ? ef.pvp : actual?.pvp;
    if (neto !== undefined && !(neto > 0)) throw new Error('Una fila tiene un precio no válido');
    if (neto !== undefined && pvp != null && pvp < neto) throw new Error('El PVP no puede ser inferior al precio neto');
  }

  const n = (catalogo.versiones[catalogo.versiones.length - 1]?.numero ?? 0) + 1;
  const overrides = { ...estado.overrides };
  for (const f of aplicadas) {
    const efectivo = valoresEfectivos(f);
    const campos: OverrideProducto = {};
    const permitidos = f.tipo === 'cambio' ? (['precioNeto', 'pvp'] as const) : CAMPOS_EDITABLES;
    for (const k of permitidos) {
      const v = efectivo[k];
      if (v !== undefined) (campos as Record<string, unknown>)[k] = v;
    }
    const previo = overrides[f.productoId] ?? {};
    if (f.tipo === 'alta') {
      overrides[f.productoId] = { ...previo, ...campos, publicado: true, altaEnVersion: n };
    } else {
      const actual = productos[f.productoId];
      overrides[f.productoId] = {
        ...previo,
        ...campos,
        precioAnterior: actual?.precioNeto ?? null,
        cambioPrecioEnVersion: n,
      };
    }
  }

  const version: VersionCatalogo = {
    numero: n,
    publicadaEl: el,
    publicadaPor: usuario,
    loteId,
    resumen: resumenPublicacion(lote.filas),
  };
  return {
    ...estado,
    overrides,
    catalogos: { ...estado.catalogos, [lote.proveedorId]: { ...catalogo, versiones: [...catalogo.versiones, version] } },
    lotes: estado.lotes.map((l) => (l.id === loteId ? { ...l, estado: 'publicado', versionResultante: n } : l)),
  };
}
