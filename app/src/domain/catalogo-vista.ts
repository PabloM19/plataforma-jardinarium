import { AREAS, areaDeProveedor, type Area } from './areas';
import { maxFormatos } from './cantidades';
import type { SemillaProveedor } from '../data/esquema-semilla';
import { aCentimos, formatEuros, sumar, totalLinea } from './dinero';
import { formatFecha } from './fechas';
import { badgesProducto } from './selectores';
import { versionVigente, type DesglosePublicacion } from './catalogo';
import type { Cent, CatalogoProveedor, Producto, VersionCatalogo } from './tipos';

export interface FamiliaConRecuento {
  familia: string;
  total: number;
}

/** Familias con artículos publicados de un proveedor, de más a menos artículos. */
export function familiasDeProveedor(productos: Record<string, Producto>, proveedorId: string): FamiliaConRecuento[] {
  const cuenta = new Map<string, number>();
  for (const p of Object.values(productos)) {
    if (p.proveedorId !== proveedorId || !p.publicado) continue;
    cuenta.set(p.familia, (cuenta.get(p.familia) ?? 0) + 1);
  }
  return [...cuenta.entries()]
    .map(([familia, total]) => ({ familia, total }))
    .sort((a, b) => b.total - a.total || a.familia.localeCompare(b.familia, 'es'));
}

/** Artículos publicados por proveedor. */
export function recuentoPorProveedor(productos: Record<string, Producto>): Record<string, number> {
  const r: Record<string, number> = {};
  for (const p of Object.values(productos)) if (p.publicado) r[p.proveedorId] = (r[p.proveedorId] ?? 0) + 1;
  return r;
}

/** Total de artículos publicados (los reservados para alta no cuentan). */
export function totalPublicados(productos: Record<string, Producto>): number {
  return Object.values(productos).reduce((a, p) => a + (p.publicado ? 1 : 0), 0);
}

/** Destacados (foto local, con disponible y un importe por formato razonable), repartidos entre proveedores. */
export const TOPE_DESTACADO: Cent = 30000; // 300 € por formato

export function destacados(productos: Record<string, Producto>, max: number, topeFormato: Cent = TOPE_DESTACADO): Producto[] {
  const lista = Object.values(productos)
    .filter((p) => p.publicado && p.destacado && maxFormatos(p) >= 1 && totalLinea(p.precioNeto, p.formato.unidades, 1) <= topeFormato)
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const porProveedor = new Map<string, Producto[]>();
  for (const p of lista) porProveedor.set(p.proveedorId, [...(porProveedor.get(p.proveedorId) ?? []), p]);
  const salida: Producto[] = [];
  for (let i = 0; salida.length < max; i++) {
    let alguno = false;
    for (const grupo of porProveedor.values()) {
      const p = grupo[i];
      if (p && salida.length < max) {
        salida.push(p);
        alguno = true;
      }
    }
    if (!alguno) break;
  }
  return salida;
}

/** Importe (céntimos) de una selección {productoId → formatos}; ignora lo que no existe o vale 0. */
export function importeSeleccion(seleccion: Record<string, number>, productos: Record<string, Producto>): Cent {
  return sumar(
    Object.entries(seleccion).map(([id, formatos]) => {
      const p = productos[id];
      return p && formatos > 0 ? totalLinea(p.precioNeto, p.formato.unidades, formatos) : 0;
    }),
  );
}

/** «Tarifa v2 · vigente desde 02/12/2026» (o «fecha no registrada»). */
export function etiquetaVersion(v: VersionCatalogo | null): string {
  if (!v) return 'Sin tarifa vigente';
  return v.publicadaEl ? `Tarifa v${v.numero} · vigente desde ${formatFecha(v.publicadaEl)}` : `Tarifa v${v.numero} · fecha de actualización no registrada`;
}

/** «Tarifa v2» (o «Sin tarifa vigente»), para etiquetas cortas. */
export function etiquetaVersionCorta(v: VersionCatalogo | null): string {
  return v ? `Tarifa v${v.numero}` : 'Sin tarifa vigente';
}

export interface TarifaActualizada {
  proveedor: SemillaProveedor;
  area: Area;
  version: VersionCatalogo;
  /** Fecha de la versión vigente (ISO). */
  publicadaEl: string;
  /** La versión vigente trae altas o cambios de precio que enseñar (toda versión posterior a la inicial). */
  conNovedades: boolean;
}

/** Últimas tarifas publicadas (versión vigente con fecha), la más reciente primero; solo proveedores con catálogo. */
export function tarifasActualizadas(
  proveedores: Record<string, SemillaProveedor>,
  catalogos: Record<string, CatalogoProveedor>,
  max: number,
): TarifaActualizada[] {
  const lista: TarifaActualizada[] = [];
  for (const proveedor of Object.values(proveedores)) {
    if (!proveedor.conArticulos) continue;
    const version = versionVigente(catalogos, proveedor.id);
    if (!version?.publicadaEl) continue;
    lista.push({ proveedor, area: areaDeProveedor(proveedor), version, publicadaEl: version.publicadaEl, conNovedades: version.numero > 1 });
  }
  lista.sort((a, b) => (a.publicadaEl < b.publicadaEl ? 1 : a.publicadaEl > b.publicadaEl ? -1 : 0) || (a.proveedor.id < b.proveedor.id ? -1 : 1));
  return lista.slice(0, max);
}

export interface TextoCondiciones {
  pedidoMinimo: string;
  porte: string;
}
/** Condiciones de demo de un proveedor, ya formateadas (mínimo y porte). */
export function textoCondiciones(p: SemillaProveedor): TextoCondiciones {
  const minimo = p.condiciones.pedidoMinimo;
  const porte = p.condiciones.porte;
  let textoPorte = 'Porte: lo confirma Central';
  if (porte.tipo === 'conocido') {
    textoPorte = `Porte ${formatEuros(aCentimos(porte.importe))}`;
    if (porte.gratisDesde !== null) textoPorte += `, gratis desde ${formatEuros(aCentimos(porte.gratisDesde))}`;
  }
  return {
    pedidoMinimo: minimo === null ? 'Pedido mínimo no informado' : `Pedido mínimo ${formatEuros(aCentimos(minimo))}`,
    porte: textoPorte,
  };
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** «1 alta · 246 cambios de precio · 3 pendientes · 0 excluidas». */
export function textoResumenVersion(r: VersionCatalogo['resumen']): string {
  return [
    plural(r.altas, 'alta', 'altas'),
    plural(r.cambios, 'cambio de precio', 'cambios de precio'),
    plural(r.pendientes, 'pendiente', 'pendientes'),
    plural(r.excluidas, 'excluida', 'excluidas'),
  ].join(' · ');
}

/** Fecha de la tarifa vigente: sale de la versión (la misma fuente que `etiquetaVersion`), nunca de la fecha de la semilla. */
export function textoActualizacion(v: VersionCatalogo | null): string {
  return v?.publicadaEl ? `Actualizado el ${formatFecha(v.publicadaEl)}` : 'Fecha de actualización no registrada';
}

/** Días desde los que una tarifa se considera desactualizada (se avisa con más de 30). */
export const DIAS_TARIFA_DESACTUALIZADA = 30;

const MS_DIA = 24 * 60 * 60 * 1000;
/** Días naturales entre dos fechas ISO (`AAAA-MM-DD` o fecha-hora; se usa la parte de fecha). */
export function diasEntre(desdeISO: string, hastaISO: string): number {
  const dia = (iso: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!m) throw new Error(`Fecha no válida: ${iso}`);
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  };
  return Math.round((dia(hastaISO) - dia(desdeISO)) / MS_DIA);
}

export interface TarifaAntigua {
  /** Más de 30 días desde la fecha de la versión vigente. */
  desactualizada: boolean;
  dias: number | null;
}

/**
 * Regla de «tarifa desactualizada»: la fecha de la versión vigente tiene más de 30 días respecto a `ahora`.
 * Sin fecha registrada no se puede afirmar nada, así que no se avisa.
 */
export function tarifaAntigua(v: VersionCatalogo | null, ahora: string): TarifaAntigua {
  if (!v?.publicadaEl) return { desactualizada: false, dias: null };
  const dias = diasEntre(v.publicadaEl, ahora);
  return { desactualizada: dias > DIAS_TARIFA_DESACTUALIZADA, dias };
}

/** «La tarifa tiene 45 días (desde 02/12/2026)…» para el aviso; null si no procede. */
export function avisoTarifaAntigua(v: VersionCatalogo | null, ahora: string): string | null {
  const t = tarifaAntigua(v, ahora);
  if (!t.desactualizada || t.dias === null || !v?.publicadaEl) return null;
  return `Tarifa desactualizada: la versión vigente es del ${formatFecha(v.publicadaEl)}, hace ${t.dias} días. Los precios pueden haber cambiado.`;
}

/** Artículos con «Nuevo precio» o «Novedad» en la versión vigente (mantiene el orden recibido). */
export function filtrarNovedades(productos: readonly Producto[], version: VersionCatalogo | null): Producto[] {
  return productos.filter((p) => badgesProducto(p, version).length > 0);
}

/** «3 altas y 247 cambios de precio»: omite la parte que vale cero. */
export function textoAltasYCambios(altas: number, cambios: number): string {
  const partes = [altas > 0 ? plural(altas, 'alta', 'altas') : null, cambios > 0 ? plural(cambios, 'cambio de precio', 'cambios de precio') : null];
  return partes.filter((p) => p !== null).join(' y ') || 'ningún cambio';
}

/** «250 filas · 3 altas y 247 cambios de precio»: la frase única de los recuentos de una carga. */
export function textoRecuentoLote(filas: number, altas: number, cambios: number): string {
  return `${plural(filas, 'fila', 'filas')} · ${textoAltasYCambios(altas, cambios)}`;
}

export interface TextosPublicacion {
  titulo: string;
  boton: string;
  incluye: string;
  /** Solo si quedan filas pendientes. */
  pendientes: string | null;
  desglose: string[];
}

/** Frases del resumen previo a publicar y de la pantalla de resultado, todas derivadas del desglose. */
export function textosPublicacion(d: DesglosePublicacion, version: number): TextosPublicacion {
  const queda = d.pendientes === 1 ? 'Queda 1 fila pendiente.' : `Quedan ${d.pendientes} filas pendientes.`;
  const efecto = [
    d.mantienenPrecio > 0 ? 'Las referencias existentes mantienen su precio vigente' : null,
    d.altasSinPublicar > 0 ? 'las nuevas siguen fuera del catálogo' : null,
  ].filter((t) => t !== null);
  const efectoTexto = efecto.length > 0 ? ` ${efecto.join(' y ').replace(/^./, (c) => c.toUpperCase())}.` : '';
  return {
    titulo: `Publicar tarifa v${version}`,
    boton: `Publicar v${version}`,
    incluye: `La tarifa v${version} incluye ${textoAltasYCambios(d.altas, d.cambios)}.`,
    pendientes: d.pendientes > 0 ? `${queda}${efectoTexto}` : null,
    desglose: [
      d.mantienenPrecio > 0 ? plural(d.mantienenPrecio, 'referencia mantiene su precio', 'referencias mantienen su precio') : null,
      d.altasSinPublicar > 0 ? plural(d.altasSinPublicar, 'alta queda sin publicar', 'altas quedan sin publicar') : null,
    ].filter((t) => t !== null),
  };
}

/** Rótulo del botón de aceptación masiva: la acción mientras haya filas por aceptar y, después, el estado. */
export function textoAceptarMasivo(porAceptar: number, aceptadas: number): string {
  if (porAceptar > 0) return `Aceptar ${plural(porAceptar, 'fila sin incidencia', 'filas sin incidencias')}`;
  return aceptadas > 0 ? plural(aceptadas, 'fila aceptada', 'filas aceptadas') : 'Sin filas por aceptar';
}

/** Pie de la revisión: «247 listas para publicar · 3 pendientes» (y las excluidas, si las hay). */
export function textoPieRevision(listas: number, pendientes: number, excluidas: number): string {
  return [
    plural(listas, 'lista para publicar', 'listas para publicar'),
    plural(pendientes, 'pendiente', 'pendientes'),
    excluidas > 0 ? plural(excluidas, 'excluida', 'excluidas') : null,
  ]
    .filter((t) => t !== null)
    .join(' · ');
}

/** Artículos que enseña «Novedades»: tope de la rejilla. */
export const MAX_NOVEDADES = 18;

/** Reparte por turnos entre grupos (uno de cada grupo por vuelta), conservando el orden dentro de cada uno. */
function repartir<T>(grupos: T[][]): T[] {
  const salida: T[] = [];
  for (let i = 0; grupos.some((g) => i < g.length); i++) for (const g of grupos) if (i < g.length) salida.push(g[i]!);
  return salida;
}

/**
 * Selección de demo para «Novedades»: primero los artículos que hoy llevan insignia «Novedad» o «Nuevo precio» y,
 * hasta completar `max`, artículos con foto local. En ambos tramos se reparte por turnos entre las áreas y,
 * dentro de cada área, entre proveedores. Todo se deriva del catálogo: no hay lista escrita a mano.
 */
export function seleccionNovedades(
  productos: Record<string, Producto>,
  proveedores: Record<string, SemillaProveedor>,
  catalogos: Record<string, CatalogoProveedor>,
  max: number = MAX_NOVEDADES,
): Producto[] {
  const aptos = Object.values(productos)
    .filter((p) => p.publicado && maxFormatos(p) >= 1 && proveedores[p.proveedorId])
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const conInsignia = aptos.filter((p) => badgesProducto(p, versionVigente(catalogos, p.proveedorId)).length > 0);
  const marcados = new Set(conInsignia.map((p) => p.id));
  const conFoto = aptos.filter((p) => p.destacado && !marcados.has(p.id));
  const porAreas = (lista: Producto[]) =>
    repartir(
      AREAS.map((a) => {
        const deArea = lista.filter((p) => areaDeProveedor(proveedores[p.proveedorId]!).id === a.id);
        const ids = [...new Set(deArea.map((p) => p.proveedorId))];
        return repartir(ids.map((id) => deArea.filter((p) => p.proveedorId === id)));
      }),
    );
  return [...porAreas(conInsignia), ...porAreas(conFoto)].slice(0, max);
}
