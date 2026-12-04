import { ajustarAPermitido, equivalencia, maxFormatos, normalizarFormatos, textoDisponible, unidades } from './cantidades';
import { caja } from './fixtures';

const f = '2026-12-02';

describe('cantidades', () => {
  it('caja de 12 con disponible de 30 unidades: maxFormatos = 2', () => {
    const p = caja(12, { disponible: { cantidad: 30, unidad: 'unidades', fecha: f, origen: 'simulado' } });
    expect(maxFormatos(p)).toBe(2);
  });
  it('pedir 3 con tope 2 da 2 con aviso; pedir −1 da 0', () => {
    const p = caja(12, { disponible: { cantidad: 30, unidad: 'unidades', fecha: f, origen: 'simulado' } });
    const r = ajustarAPermitido(3, p);
    expect(r.formatos).toBe(2);
    expect(r.aviso).toContain('02/12/2026');
    expect(r.aviso).toContain('Central confirma al tramitar');
    expect(ajustarAPermitido(-1, p)).toEqual({ formatos: 0, aviso: null });
  });
  it('disponible en cajas se convierte a formatos directamente', () => {
    const p = caja(12, { disponible: { cantidad: 36, unidad: 'cajas', fecha: f, origen: 'simulado' } });
    expect(maxFormatos(p)).toBe(36);
  });
  it('sin disponible (brico) es sin tope y sin aviso', () => {
    const p = caja(24, { disponible: null });
    expect(maxFormatos(p)).toBe(Infinity);
    expect(ajustarAPermitido(9999, p)).toEqual({ formatos: 9999, aviso: null });
    expect(textoDisponible(p)).toBeNull();
  });
  it('normalizarFormatos devuelve enteros ≥ 0 (NaN, decimales y negativos)', () => {
    expect(normalizarFormatos(2.9)).toBe(2);
    expect(normalizarFormatos(Number.NaN)).toBe(0);
    expect(normalizarFormatos(-4)).toBe(0);
    expect(unidades(3, caja(12))).toBe(36);
  });
  it('equivalencia de 28 cajas (4 cajas/piso, 7 pisos/carry) indica «1 carry»', () => {
    const p = caja(24, { equivalencias: { cajasPorPiso: 4, pisosPorCarry: 7, plantasPorPiso: null, plantasPorCarry: null } });
    expect(equivalencia(28, p)).toBe('28 cajas = 672 ud · 7 pisos · 1 carry');
  });
  it('equivalencia con plantas por piso/carry (Coplant) y sin logística', () => {
    const p = caja(1, {
      formato: { tipo: 'unidad', unidades: 1, etiqueta: 'Unidad' },
      equivalencias: { cajasPorPiso: null, pisosPorCarry: null, plantasPorPiso: 4, plantasPorCarry: 8 },
    });
    expect(equivalencia(8, p)).toBe('2 pisos · 1 carry');
    expect(equivalencia(2, caja(1, { formato: { tipo: 'unidad', unidades: 1, etiqueta: 'Unidad' }, equivalencias: null }))).toBeNull();
  });
});
