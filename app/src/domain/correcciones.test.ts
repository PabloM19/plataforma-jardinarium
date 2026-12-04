import { construirBase, productosVigentes } from './catalogo';
import { baseMinima, semilla } from './fixtures';
import { construirBaseDemo } from './estado-inicial';
import { crearArchivo, crearLote, decidirFila, exigirSinLoteEnCurso, generarFilas, iniciarRevision, procesarArchivos } from './lote-simulado';
import type { FilaLote, Lote } from './tipos';
import type { SemillaPortal } from '../data/esquema-semilla';

const T0 = '2026-12-05T10:00:00.000Z';
const T1 = '2026-12-05T11:00:00.000Z';
const archivos = procesarArchivos([crearArchivo('a', 't.xlsx', 1, T0)], T1);

/** Semilla mínima sin EAN, como la real: el duplicado es siempre de referencia. */
const sinEan: SemillaPortal = { ...semilla, articulos: semilla.articulos.map((a) => ({ ...a, ean: null })) };
const baseSinEan = construirBaseDemo(sinEan);

function lote(base: ReturnType<typeof baseMinima>, proveedorId: string): Lote {
  const l = crearLote({ id: 'l', proveedorId, tipoCarga: 'tarifa', fechaDocumento: null, archivos: [{ nombre: 't.xlsx', tamano: 1 }], el: T0, por: 'x' });
  return iniciarRevision(l, productosVigentes(base, {}), base.proveedores[proveedorId]!.vertical, T1);
}
const fila = (l: Lote, inc: FilaLote['incidencia']) => l.filas.find((f) => f.incidencia === inc)!;

describe('correcciones del lote (validan contra la incidencia y las invariantes)', () => {
  it('(a) un duplicado de referencia no se corrige con un EAN', () => {
    const l = lote(baseSinEan, 'fansa-deroma');
    const f = fila(l, 'identificador_duplicado');
    expect(f.propuesto.referencia).not.toBe(baseSinEan.productos[f.productoId]!.referencia);
    expect(() => decidirFila(l, f.id, 'corregida', { ean: '8410000099991' }, baseSinEan.productos)).toThrow(/corrección/);
    const ok = decidirFila(l, f.id, 'corregida', { referencia: 'DER-9001-B' }, baseSinEan.productos);
    expect(ok.filas.find((x) => x.id === f.id)?.decision).toBe('corregida');
  });
  it('(b) la referencia corregida no puede ser una ya publicada del proveedor', () => {
    const l = lote(baseSinEan, 'fansa-deroma');
    const f = fila(l, 'identificador_duplicado');
    expect(() => decidirFila(l, f.id, 'corregida', { referencia: 'DER-1002' }, baseSinEan.productos)).toThrow(/corrección/);
    expect(() => decidirFila(l, f.id, 'corregida', { referencia: '  ' }, baseSinEan.productos)).toThrow(/corrección/);
    expect(() => decidirFila(l, f.id, 'corregida', { referencia: f.propuesto.referencia! }, baseSinEan.productos)).toThrow(/corrección/);
  });
  it('(b2) con EAN en la semilla, un EAN ya usado o mal formado se rechaza', () => {
    const base = baseMinima();
    const l = lote(base, 'fansa-deroma');
    const f = fila(l, 'identificador_duplicado');
    expect(() => decidirFila(l, f.id, 'corregida', { ean: f.propuesto.ean! }, base.productos)).toThrow(/corrección/);
    expect(() => decidirFila(l, f.id, 'corregida', { ean: '123' }, base.productos)).toThrow(/corrección/);
    expect(decidirFila(l, f.id, 'corregida', { ean: '8410000099991' }, base.productos).filas.find((x) => x.id === f.id)?.decision).toBe('corregida');
  });
  it('(c) una corrección con precio 0 o negativo se rechaza en cualquier fila', () => {
    const l = lote(baseSinEan, 'fansa-deroma');
    const salto = fila(l, 'variacion_precio');
    for (const precioNeto of [0, -3, Number.NaN]) {
      expect(() => decidirFila(l, salto.id, 'corregida', { precioNeto }, baseSinEan.productos)).toThrow(/corrección/);
    }
    const cambio = l.filas.find((x) => x.tipo === 'cambio' && x.incidencia === null);
    if (cambio) expect(() => decidirFila(l, cambio.id, 'corregida', { precioNeto: -1 }, baseSinEan.productos)).toThrow(/corrección/);
    expect(decidirFila(l, salto.id, 'corregida', { precioNeto: 4.2 }, baseSinEan.productos).filas.find((x) => x.id === salto.id)?.decision).toBe('corregida');
  });
  it('(c2) un cambio solo admite corregir precio y pvp (no el formato)', () => {
    const l = lote(baseSinEan, 'fansa-deroma');
    const salto = fila(l, 'variacion_precio');
    const formato = { tipo: 'caja', unidades: 5, etiqueta: 'Caja 5 ud' } as const;
    expect(() => decidirFila(l, salto.id, 'corregida', { formato }, baseSinEan.productos)).toThrow(/corrección/);
    expect(() => decidirFila(l, salto.id, 'corregida', { precioNeto: 4.2, formato }, baseSinEan.productos)).toThrow(/corrección/);
  });
  it('(d) en planta, el formato incompleto exige equivalencias completas, no basta un formato', () => {
    const l = lote(baseSinEan, 'coplant');
    const f = fila(l, 'formato_incompleto');
    const p = baseSinEan.productos[f.productoId]!;
    expect(() => decidirFila(l, f.id, 'corregida', { formato: p.formato }, baseSinEan.productos)).toThrow(/corrección/);
    const incompleta = { cajasPorPiso: 6, pisosPorCarry: null, plantasPorPiso: null, plantasPorCarry: null };
    expect(() => decidirFila(l, f.id, 'corregida', { equivalencias: incompleta }, baseSinEan.productos)).toThrow(/corrección/);
    const completa = { cajasPorPiso: 6, pisosPorCarry: 8, plantasPorPiso: null, plantasPorCarry: null };
    expect(decidirFila(l, f.id, 'corregida', { equivalencias: completa }, baseSinEan.productos).filas.find((x) => x.id === f.id)?.decision).toBe('corregida');
  });
  it('en brico, el formato incompleto exige unidades enteras ≥ 1', () => {
    const l = lote(baseSinEan, 'fansa-deroma');
    const f = fila(l, 'formato_incompleto');
    const fm = (unidades: number) => ({ tipo: 'caja' as const, unidades, etiqueta: 'x' });
    for (const u of [0, -2, 1.5]) expect(() => decidirFila(l, f.id, 'corregida', { formato: fm(u) }, baseSinEan.productos)).toThrow(/corrección/);
    expect(decidirFila(l, f.id, 'corregida', { formato: fm(12) }, baseSinEan.productos).filas.find((x) => x.id === f.id)?.decision).toBe('corregida');
  });
  it('un proveedor no admite dos lotes en curso a la vez', () => {
    const l = lote(baseSinEan, 'coplant');
    expect(() => exigirSinLoteEnCurso([l], 'coplant')).toThrow(/en curso/);
    expect(() => exigirSinLoteEnCurso([l], 'fansa-deroma')).not.toThrow();
    expect(() => exigirSinLoteEnCurso([{ ...l, estado: 'publicado' }], 'coplant')).not.toThrow();
    void construirBase;
    void generarFilas;
    void archivos;
  });
});
