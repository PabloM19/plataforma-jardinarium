import { anadirAlCarrito } from './carrito';
import { construirBase, hashSemilla, productosVigentes, publicarLote, valoresEfectivos, versionVigente } from './catalogo';
import { aceptarSinIncidencia, crearLote, decidirFila as decidirFilaDominio, iniciarRevision, procesarArchivos } from './lote-simulado';
import { baseMinima, estadoMinimo, prod, semilla } from './fixtures';
import { badgesProducto } from './selectores';
import { enviarCarrito, totalSolicitud } from './solicitudes';
import type { EstadoDemo, Lote } from './tipos';

const base = baseMinima();
const decidirFila = (l: Lote, id: string, d: Parameters<typeof decidirFilaDominio>[2], c: Parameters<typeof decidirFilaDominio>[3] = null) =>
  decidirFilaDominio(l, id, d, c, base.productos);
const T0 = '2026-12-05T10:00:00.000Z';
const T1 = '2026-12-05T10:01:00.000Z';

function loteEnRevision(estado: EstadoDemo, proveedorId = 'fansa-deroma'): { estado: EstadoDemo; lote: Lote } {
  const l0 = crearLote({ id: 'lote-1', proveedorId, tipoCarga: 'tarifa', fechaDocumento: null, archivos: [{ nombre: 'tarifa.xlsx', tamano: 100 }], el: T0, por: 'Central de compras' });
  const lote = iniciarRevision(l0, productosVigentes(base, estado.overrides), base.proveedores[proveedorId]!.vertical, '2026-12-05T11:00:00.000Z');
  return { estado: { ...estado, lotes: [...estado.lotes, lote] }, lote };
}
function reemplazar(e: EstadoDemo, lote: Lote): EstadoDemo {
  return { ...e, lotes: e.lotes.map((l) => (l.id === lote.id ? lote : l)) };
}

describe('catálogo y publicación', () => {
  it('v1 por proveedor con la fecha de actualización de la semilla; sin fecha queda null', () => {
    const e = estadoMinimo();
    expect(versionVigente(e.catalogos, 'fansa-deroma')).toMatchObject({ numero: 1, publicadaEl: '2026-11-20' });
    expect(versionVigente(e.catalogos, 'fiskars-gerber')?.publicadaEl).toBeNull();
    expect(versionVigente(e.catalogos, 'no-existe')).toBeNull();
  });
  it('los reservados no están publicados en la base', () => {
    expect(base.productos['fansa-deroma:DER-9001']?.publicado).toBe(false);
    expect(base.productos['fansa-deroma:DER-1001']?.publicado).toBe(true);
  });
  it('hashSemilla cambia si cambia un precio y es estable si no', () => {
    expect(hashSemilla(semilla)).toBe(hashSemilla(semilla));
    const otra = { ...semilla, articulos: semilla.articulos.map((a, i) => (i === 0 ? { ...a, precioNeto: a.precioNeto + 1 } : a)) };
    expect(hashSemilla(otra)).not.toBe(hashSemilla(semilla));
  });
  it('publicarLote aplica solo las aceptadas o corregidas y deja las pendientes en la versión anterior', () => {
    const { estado, lote } = loteEnRevision(estadoMinimo());
    const cambios = lote.filas.filter((f) => f.tipo === 'cambio');
    const limpia = cambios.find((f) => f.incidencia === null)!;
    const l2 = decidirFila(lote, limpia.id, 'aceptada');
    const e2 = publicarLote(reemplazar(estado, l2), base.productos, 'lote-1', 'Central de compras', T1);
    const vigentes = productosVigentes(base, e2.overrides);
    expect(vigentes[limpia.productoId]?.precioNeto).toBe(limpia.propuesto.precioNeto);
    expect(vigentes[limpia.productoId]?.precioAnterior).toBe(base.productos[limpia.productoId]?.precioNeto);
    for (const f of l2.filas.filter((x) => x.id !== limpia.id)) {
      expect(vigentes[f.productoId]?.precioNeto).toBe(base.productos[f.productoId]?.precioNeto);
      if (f.tipo === 'alta') expect(vigentes[f.productoId]?.publicado).toBe(false);
    }
  });
  it('publicarLote crea la versión n+1 con un resumen que cuadra con las filas', () => {
    const { estado, lote } = loteEnRevision(estadoMinimo());
    let l = aceptarSinIncidencia(lote);
    const dup = l.filas.find((f) => f.incidencia === 'identificador_duplicado')!;
    l = decidirFila(l, dup.id, 'excluida');
    const e2 = publicarLote(reemplazar(estado, l), base.productos, 'lote-1', 'Central de compras', T1);
    const v = versionVigente(e2.catalogos, 'fansa-deroma')!;
    expect(v.numero).toBe(2);
    expect(v).toMatchObject({ publicadaEl: T1, publicadaPor: 'Central de compras', loteId: 'lote-1' });
    expect(v.resumen.altas + v.resumen.cambios + v.resumen.pendientes + v.resumen.excluidas).toBe(l.filas.length);
    expect(v.resumen.cambios).toBe(l.filas.filter((f) => f.tipo === 'cambio' && f.incidencia === null).length);
    expect(v.resumen.excluidas).toBe(1);
    expect(v.resumen.pendientes).toBe(l.filas.filter((f) => f.decision === 'pendiente').length);
    expect(e2.lotes[0]).toMatchObject({ estado: 'publicado', versionResultante: 2 });
    expect(versionVigente(e2.catalogos, 'coplant')?.numero).toBe(1);
  });
  it('una fila con incidencia pendiente no se acepta sin decisión explícita ni sin corregir', () => {
    const { lote } = loteEnRevision(estadoMinimo());
    const l = aceptarSinIncidencia(lote);
    for (const f of l.filas.filter((x) => x.incidencia !== null)) expect(f.decision).toBe('pendiente');
    const dup = l.filas.find((f) => f.incidencia === 'identificador_duplicado')!;
    const inc = l.filas.find((f) => f.incidencia === 'formato_incompleto')!;
    const salto = l.filas.find((f) => f.incidencia === 'variacion_precio')!;
    expect(() => decidirFila(l, dup.id, 'aceptada')).toThrow(/incidencia/);
    expect(() => decidirFila(l, inc.id, 'aceptada')).toThrow(/incidencia/);
    expect(() => decidirFila(l, dup.id, 'corregida', { ean: dup.propuesto.ean ?? '' })).toThrow(/corrección/);
    expect(() => decidirFila(l, inc.id, 'corregida', { formato: { ...inc.propuesto.formato!, unidades: 0 } })).toThrow(/corrección/);
    expect(decidirFila(l, salto.id, 'aceptada').filas.find((f) => f.id === salto.id)?.decision).toBe('aceptada');
  });
  it('las altas corregidas se publican como novedad en la nueva versión', () => {
    const { estado, lote } = loteEnRevision(estadoMinimo());
    let l = lote;
    const inc = l.filas.find((f) => f.incidencia === 'formato_incompleto')!;
    l = decidirFila(l, inc.id, 'corregida', { formato: { ...base.productos[inc.productoId]!.formato } });
    const e2 = publicarLote(reemplazar(estado, l), base.productos, 'lote-1', 'Central de compras', T1);
    const p = productosVigentes(base, e2.overrides)[inc.productoId]!;
    expect(p.publicado).toBe(true);
    expect(p.altaEnVersion).toBe(2);
    expect(valoresEfectivos(l.filas.find((f) => f.id === inc.id)!).formato?.unidades).toBeGreaterThan(0);
    expect(badgesProducto(p, versionVigente(e2.catalogos, 'fansa-deroma'))).toEqual(['novedad']);
  });
  it('badgesProducto: sin badges con v1; «Nuevo precio» solo en la versión del cambio', () => {
    const p = { ...prod('fansa-deroma:DER-1001', base), cambioPrecioEnVersion: 2, altaEnVersion: 1 };
    expect(badgesProducto(p, { numero: 1, publicadaEl: null, publicadaPor: '', loteId: null, resumen: { altas: 0, cambios: 0, pendientes: 0, excluidas: 0 } })).toEqual([]);
    const v2 = { numero: 2, publicadaEl: T1, publicadaPor: 'x', loteId: 'l', resumen: { altas: 0, cambios: 1, pendientes: 0, excluidas: 0 } };
    expect(badgesProducto(p, v2)).toEqual(['nuevo_precio']);
    expect(badgesProducto(p, { ...v2, numero: 3 })).toEqual([]);
  });
  it('crearSolicitud congela el precio: tras publicarLote con +5 % el total de la solicitud no cambia y el producto sí', () => {
    const e0 = estadoMinimo();
    const p = prod('fansa-deroma:DER-1001', base);
    const conCarrito: EstadoDemo = { ...e0, carritos: { ...e0.carritos, berroa: anadirAlCarrito([], p, 3).carrito } };
    const env = enviarCarrito(conCarrito, { productos: base.productos, proveedores: base.proveedores, gardenId: 'berroa', nota: null, el: T0, por: 'Berroa Garden' });
    const totalAntes = totalSolicitud(env.solicitud);
    const { estado: conLote, lote } = loteEnRevision(env.estado);
    // El primer cambio limpio del ciclo es +5 %: se acepta y se publica.
    const cambio = lote.filas.find((f) => f.tipo === 'cambio' && f.productoId === p.id) ?? lote.filas.find((f) => f.tipo === 'cambio')!;
    // Se fuerza que el cambio afecte a DER-1001 con +5 %.
    const forzada = { ...lote, filas: lote.filas.map((f) => (f.id === cambio.id ? { ...f, productoId: p.id, incidencia: null, propuesto: { precioNeto: Math.round(p.precioNeto * 1.05 * 1e4) / 1e4 } } : f)) };
    const l2 = decidirFila(forzada, cambio.id, 'aceptada');
    const e2 = publicarLote(reemplazar(conLote, l2), base.productos, 'lote-1', 'Central de compras', T1);
    const nuevo = productosVigentes(base, e2.overrides)[p.id]!;
    expect(nuevo.precioNeto).toBeCloseTo(p.precioNeto * 1.05, 3);
    expect(nuevo.cambioPrecioEnVersion).toBe(2);
    const sol = e2.solicitudes.find((s) => s.id === env.solicitud.id)!;
    expect(totalSolicitud(sol)).toBe(totalAntes);
    expect(sol).toEqual(env.solicitud);
    expect(e2.solicitudes).toBe(env.estado.solicitudes);
  });
  it('publicarLote exige lote en revisión y al menos una fila aceptada', () => {
    const { estado, lote } = loteEnRevision(estadoMinimo());
    expect(() => publicarLote(estado, base.productos, 'lote-1', 'L', T1)).toThrow(/aceptadas/);
    expect(() => publicarLote(estado, base.productos, 'nada', 'L', T1)).toThrow(/no encontrado/);
    const procesando = { ...estado, lotes: [{ ...lote, estado: 'procesando' as const }] };
    expect(() => publicarLote(procesando, base.productos, 'lote-1', 'L', T1)).toThrow(/revisión/);
    void procesarArchivos;
  });
});

describe('fecha del disponible', () => {
  it('todos los disponibles de un proveedor con fecha usan la fecha del proveedor', () => {
    const base = construirBase(semilla);
    for (const p of Object.values(base.productos)) {
      const f = base.proveedores[p.proveedorId]?.fechaActualizacion;
      if (p.disponible && f) expect(p.disponible.fecha).toBe(f);
    }
  });
});
