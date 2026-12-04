import { buscar, normalizarTexto } from './busqueda';
import { baseMinima } from './fixtures';

const base = baseMinima();
const B = (q: string, f = {}) => buscar(base.productos, q, base.proveedores, f);

describe('búsqueda', () => {
  it('buscar("ciclamen") encuentra «Cyclamen» y se salta las tildes y mayúsculas', () => {
    expect(B('ciclamen').map((p) => p.nombre)).toEqual(['Cyclamen persicum Ø12']);
    expect(B('CÍCLAMEN').length).toBe(1);
    expect(B('balcon').map((p) => p.nombre)).toEqual(['Jardinera Deroma Balcón 60 cm']);
    expect(normalizarTexto('Ñandú Ýuca')).toBe('nandu iuca');
  });
  it('busca por EAN exacto y por referencia parcial', () => {
    expect(B('8410000000002').map((p) => p.id)).toEqual(['fansa-deroma:DER-1002']);
    expect(B('84100000000').length).toBe(0); // un EAN parcial no cuenta
    expect(B('1003').map((p) => p.id)).toEqual(['fansa-deroma:DER-1003']);
    expect(B('fis-200').length).toBe(5);
  });
  it('los reservados no aparecen, ni por referencia ni por EAN', () => {
    expect(B('DER-9001')).toEqual([]);
    expect(B('8410000000007')).toEqual([]);
    expect(B('').every((p) => p.publicado)).toBe(true);
  });
  it('filtra por ámbito y por proveedor; todos los términos deben aparecer', () => {
    expect(B('maceta', { ambito: 'planta' })).toEqual([]);
    expect(B('', { ambito: 'planta' }).every((p) => p.proveedorId === 'coplant')).toBe(true);
    expect(B('', { proveedorId: 'fiskars-gerber' })).toHaveLength(5);
    expect(B('maceta deroma 30').map((p) => p.referencia)).toEqual(['DER-1001']);
    expect(B('zzzz-sin-resultados')).toEqual([]);
  });
  it('las coincidencias exactas de referencia/EAN van primero', () => {
    const r = B('DER-1001');
    expect(r[0]?.referencia).toBe('DER-1001');
  });
});
