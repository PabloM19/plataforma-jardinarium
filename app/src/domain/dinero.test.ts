import { aCentimos, formatEuros, importeDesdeTexto, IMPORTE_MAXIMO_CENT, formatPrecio, porteEfectivo, sumar, totalLinea } from './dinero';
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

describe('importeDesdeTexto (entrada tecleada)', () => {
  it('convierte euros con coma a céntimos enteros, sin coma flotante', () => {
    expect(importeDesdeTexto('35')).toBe(3500);
    expect(importeDesdeTexto('35,5')).toBe(3550);
    expect(importeDesdeTexto('35,05')).toBe(3505);
    expect(importeDesdeTexto('0,10')).toBe(10);
    expect(importeDesdeTexto('0,29')).toBe(29);
    expect(importeDesdeTexto('1,15')).toBe(115);
    expect(importeDesdeTexto('  12,30 ')).toBe(1230);
    expect(importeDesdeTexto('0')).toBe(0);
  });
  it('rechaza lo que no son cifras con coma y como mucho dos decimales', () => {
    for (const mal of ['', '  ', 'abc', '-5', '+5', '35.50', '35,555', '35,', ',50', '1e3', '35 €', '1.000,00', '0x10', '３５', '35,5,0', 'NaN', '<b>', '35\n40']) {
      expect(() => importeDesdeTexto(mal), mal).toThrow();
    }
  });
  it('respeta el máximo (por defecto el de IMPORTE_MAXIMO_CENT) y no se desborda con textos largos', () => {
    expect(importeDesdeTexto(formatNumeroSinMiles(IMPORTE_MAXIMO_CENT))).toBe(IMPORTE_MAXIMO_CENT);
    expect(() => importeDesdeTexto('10000,01')).toThrow(/superar/);
    expect(() => importeDesdeTexto('99999999999999999999')).toThrow();
    expect(() => importeDesdeTexto('50', 4999)).toThrow(/superar/);
    expect(importeDesdeTexto('49,99', 4999)).toBe(4999);
  });
});

/** 1000000 → «10000,00» (euros con coma, sin separador de miles). */
function formatNumeroSinMiles(cent: number): string {
  return `${Math.floor(cent / 100)},${String(cent % 100).padStart(2, '0')}`;
}
