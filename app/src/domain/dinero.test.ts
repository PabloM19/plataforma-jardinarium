import { aCentimos, formatEuros, formatPrecio, porteEfectivo, sumar, totalLinea } from './dinero';
import { equivalencia } from './cantidades';
import { formatFecha, formatUnidades } from './fechas';

describe('formato y dinero', () => {
  it('formatEuros(124050) === "1.240,50 €" (agrupa miles con 4 cifras)', () => {
    expect(formatEuros(124050)).toBe('1.240,50 €');
    expect(formatEuros(5)).toBe('0,05 €');
    expect(formatEuros(123456789)).toBe('1.234.567,89 €');
  });
  it('formatFecha("2026-12-10") === "10/12/2026"', () => {
    expect(formatFecha('2026-12-10')).toBe('10/12/2026');
    expect(formatFecha('2026-11-05T09:30:00.000Z')).toMatch(/^0[45]\/11\/2026$|^05\/11\/2026$/);
    expect(() => formatFecha('no-es-fecha')).toThrow();
  });
  it('formatUnidades y formatPrecio usan coma decimal', () => {
    expect(formatUnidades(24)).toBe('24 ud');
    expect(formatPrecio(0.985)).toBe('0,99 €');
    expect(formatPrecio(10.2214)).toBe('10,22 €');
    expect(formatPrecio(0.004)).toBe('0,004 €');
    expect(formatPrecio(4.5)).toBe('4,50 €');
  });
  it('totalLinea redondea una sola vez, sin deriva de coma flotante', () => {
    expect(totalLinea(4.125, 24, 1)).toBe(9900);
    expect(totalLinea(0.985, 48, 3)).toBe(14184);
    expect(totalLinea(1.005, 1, 1)).toBe(101); // 1,005 € → 101 c (no 100 por deriva)
    expect(aCentimos(19.99)).toBe(1999);
  });
  it('sumar suma céntimos enteros', () => {
    expect(sumar([10, 20, 30])).toBe(60);
    expect(sumar([])).toBe(0);
  });
  it('porteEfectivo: gratis desde X, fijo o pendiente', () => {
    const porte = { tipo: 'conocido', importe: 4500, gratisDesde: 60000 } as const;
    expect(porteEfectivo(59999, porte)).toBe(4500);
    expect(porteEfectivo(60000, porte)).toBe(0);
    expect(porteEfectivo(100, { tipo: 'pendiente' })).toBeNull();
  });
  it('equivalencia usa el formato es-ES (0,5 pisos)', () => {
    const p = {
      formato: { tipo: 'caja', unidades: 24, etiqueta: 'Caja 24 ud' },
      disponible: null,
      equivalencias: { cajasPorPiso: 4, pisosPorCarry: 7, plantasPorPiso: null, plantasPorCarry: null },
    } as const;
    expect(equivalencia(2, p)).toBe('2 cajas = 48 ud · 0,5 pisos · 0,07 carries');
  });
});
