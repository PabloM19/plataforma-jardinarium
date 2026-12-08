import { carritosGuardados, filasDeArea, resumenCarritos } from './carritos-guardados';
import { estadoMinimo } from './fixtures';
import type { EstadoDemo, LineaCarrito } from './tipos';

const linea = (productoId: string): LineaCarrito => ({ productoId, formatos: 1, precioAlAnadir: 1 });
const proveedores = {
  'brico-a': { id: 'brico-a', nombre: 'Brico A', vertical: 'brico' as const },
  'brico-b': { id: 'brico-b', nombre: 'Brico B', vertical: 'brico' as const },
  'vivero-a': { id: 'vivero-a', nombre: 'Vivero A', vertical: 'planta' as const },
};
const productos = {
  a1: { proveedorId: 'brico-a' },
  a2: { proveedorId: 'brico-a' },
  b1: { proveedorId: 'brico-b' },
  v1: { proveedorId: 'vivero-a' },
};
const estado = (carritos: EstadoDemo['carritos'], act: EstadoDemo['carritosActualizadosEl'] = {}) => ({ carritos, carritosActualizadosEl: act });

describe('carritos guardados', () => {
  it('un garden con dos proveedores de la misma área da una fila por proveedor', () => {
    const filas = carritosGuardados(estado({ x: [linea('a1'), linea('a2'), linea('b1')] }, { x: '2026-12-05T10:00:00.000Z' }), productos, proveedores);
    expect(filas).toEqual([
      { gardenId: 'x', proveedorId: 'brico-a', proveedorNombre: 'Brico A', area: 'brico', lineas: 2, actualizadoEl: '2026-12-05T10:00:00.000Z' },
      { gardenId: 'x', proveedorId: 'brico-b', proveedorNombre: 'Brico B', area: 'brico', lineas: 1, actualizadoEl: '2026-12-05T10:00:00.000Z' },
    ]);
    expect(resumenCarritos(filas, 'brico')).toEqual({ socios: 1, pedidos: 2 });
    expect(resumenCarritos(filas, 'planta')).toEqual({ socios: 0, pedidos: 0 });
  });

  it('un garden con proveedores de dos áreas cuenta una vez como socio en «Todas» y en cada área', () => {
    const filas = carritosGuardados(estado({ x: [linea('a1'), linea('v1')] }), productos, proveedores);
    expect(resumenCarritos(filas, 'todas')).toEqual({ socios: 1, pedidos: 2 });
    expect(resumenCarritos(filas, 'brico')).toEqual({ socios: 1, pedidos: 1 });
    expect(resumenCarritos(filas, 'planta')).toEqual({ socios: 1, pedidos: 1 });
    expect(filasDeArea(filas, 'deco')).toEqual([]);
    expect(filas.every((f) => f.actualizadoEl === null)).toBe(true);
  });

  it('un carrito vacío no genera filas y varios gardens se cuentan por separado', () => {
    const filas = carritosGuardados(estado({ x: [], y: [linea('v1')], z: [linea('v1'), linea('a1')] }), productos, proveedores);
    expect(filas.map((f) => f.gardenId)).toEqual(['y', 'z', 'z']);
    expect(resumenCarritos(filas, 'planta')).toEqual({ socios: 2, pedidos: 2 });
    expect(carritosGuardados(estado({ x: [] }), productos, proveedores)).toEqual([]);
  });

  it('ignora líneas de artículos que ya no existen', () => {
    expect(carritosGuardados(estado({ x: [linea('fantasma')] }), productos, proveedores)).toEqual([]);
  });

  it('el estado de partida no tiene carritos guardados', () => {
    const e = estadoMinimo();
    expect(carritosGuardados(e, {}, {})).toEqual([]);
  });
});
