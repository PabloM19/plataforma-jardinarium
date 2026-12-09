import { DISPONIBLES_VIVERO } from '../data/disponibles-vivero';
import { antiguedadDias, estadoVigencia, filasVigencia, PLAZO_VIGENCIA_DIAS, resumenVigencia } from './vigencia';

const AHORA = '2026-12-10T12:00:00.000Z';
const hace = (dias: number) => new Date(Date.UTC(2026, 11, 10 - dias, 12)).toISOString();

describe('vigencia de los disponibles', () => {
  it('el plazo es de 7 días y la antigüedad se cuenta en días naturales', () => {
    expect(PLAZO_VIGENCIA_DIAS).toBe(7);
    expect(antiguedadDias(hace(0), AHORA)).toBe(0);
    expect(antiguedadDias(hace(6), AHORA)).toBe(6);
    expect(antiguedadDias('2026-12-20T12:00:00.000Z', AHORA)).toBe(0);
  });
  it.each([
    [0, 'actualizado'],
    [4, 'actualizado'],
    [5, 'vence_pronto'], // quedan 2
    [7, 'vence_pronto'], // quedan 0: aún dentro de plazo
    [8, 'fuera_de_plazo'],
    [30, 'fuera_de_plazo'],
  ] as const)('con %i días de antigüedad: %s', (dias, esperado) => {
    expect(estadoVigencia(hace(dias), AHORA)).toBe(esperado);
  });
  it('una fila por origen; el resumen suma todos y usa la fecha del estado', () => {
    const fechas = Object.fromEntries(DISPONIBLES_VIVERO.map((d, i) => [d.id, hace(i === 0 ? 9 : i === 1 ? 1 : 6)]));
    const filas = filasVigencia({ disponiblesActualizadosEl: fechas }, AHORA);
    expect(filas).toHaveLength(DISPONIBLES_VIVERO.length);
    const r = resumenVigencia(filas);
    expect(r).toEqual({ alDia: 1, vencenPronto: DISPONIBLES_VIVERO.length - 2, fueraDePlazo: 1 });
  });
});
