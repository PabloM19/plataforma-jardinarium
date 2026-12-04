import { semillaMinima } from './semilla-minima';

describe('semilla mínima (fixture)', () => {
  it('cumple el contrato básico del esquema', () => {
    expect(semillaMinima.esquema).toBe(1);
    expect(semillaMinima.proveedores.map((p) => p.nombre)).toEqual(['FANSA - DEROMA', 'FISKARS - GERBER', 'COPLANT']);
    const ids = semillaMinima.articulos.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    const eans = semillaMinima.articulos.map((a) => a.ean).filter(Boolean);
    expect(new Set(eans).size).toBe(eans.length);
    for (const a of semillaMinima.articulos) {
      expect(semillaMinima.proveedores.some((p) => p.id === a.proveedorId)).toBe(true);
      expect(a.id).toBe(`${a.proveedorId}:${a.referencia}`);
      expect(a.precioNeto).toBeGreaterThan(0);
      expect(Number.isInteger(a.formato.unidades) && a.formato.unidades >= 1).toBe(true);
    }
  });

  it('trae 16 publicables y al menos 2 reservados por proveedor', () => {
    expect(semillaMinima.articulos.filter((a) => !a.reservadoParaAlta)).toHaveLength(16);
    for (const p of semillaMinima.proveedores) {
      expect(semillaMinima.articulos.filter((a) => a.proveedorId === p.id && a.reservadoParaAlta).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('incluye una planta en caja con equivalencias y un proveedor sin fecha de actualización', () => {
    expect(
      semillaMinima.articulos.some(
        (a) => a.formato.tipo === 'caja' && a.equivalencias?.cajasPorPiso && a.equivalencias.pisosPorCarry,
      ),
    ).toBe(true);
    expect(semillaMinima.proveedores.some((p) => p.fechaActualizacion === null)).toBe(true);
  });

  it('no contiene correos ni teléfonos', () => {
    // El EAN (13 dígitos) casaría con la regex de teléfonos, así que se excluye del texto revisado.
    const texto = JSON.stringify(semillaMinima, (clave, valor) => (clave === 'ean' ? undefined : valor));
    expect(texto).not.toMatch(/@/);
    expect(texto).not.toMatch(/\+?\d[\d\s]{8,}/);
  });
});
