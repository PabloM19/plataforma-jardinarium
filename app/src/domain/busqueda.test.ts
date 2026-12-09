import { MAX_CONSULTA, buscar, buscarProveedores, normalizarTexto, terminosBusqueda } from './busqueda';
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
    expect(B('', { ambito: 'deco' }).every((p) => p.proveedorId === 'fansa-deroma')).toBe(true);
    expect(B('', { ambito: 'brico' }).some((p) => p.proveedorId === 'fansa-deroma')).toBe(false);
    expect(B('', { ambito: 'brico' }).length).toBeGreaterThan(0);
    expect(B('', { proveedorId: 'fiskars-gerber' })).toHaveLength(5);
    expect(B('maceta deroma 30').map((p) => p.referencia)).toEqual(['DER-1001']);
    expect(B('zzzz-sin-resultados')).toEqual([]);
  });
  it('las coincidencias exactas de referencia/EAN van primero', () => {
    const r = B('DER-1001');
    expect(r[0]?.referencia).toBe('DER-1001');
  });
});

describe('búsqueda por proveedor', () => {
  const P = (q: string, f = {}) => buscarProveedores(q, base.proveedores, f).map((p) => p.id);
  it('los términos son secuencias alfanuméricas: «FANSA - DEROMA» → fansa, deroma', () => {
    expect(terminosBusqueda('FANSA - DEROMA')).toEqual(['fansa', 'deroma']);
    expect(terminosBusqueda('  Coplant,  ÁCER!! ')).toEqual(['coplant', 'acer']);
    expect(terminosBusqueda('---')).toEqual([]);
  });
  it('tres casos distintos de proveedor: nombre completo con guion, una palabra y otro proveedor', () => {
    expect(P('FANSA - DEROMA')).toEqual(['fansa-deroma']);
    expect(P('fiskars')).toEqual(['fiskars-gerber']);
    expect(P('gerber fis')).toEqual(['fiskars-gerber']);
    expect(P('coplant')).toEqual(['coplant']);
    expect(P('zzzz')).toEqual([]);
  });
  it('con menos de 2 caracteres, o sin letras ni cifras, no sugiere ningún proveedor', () => {
    expect(P('f')).toEqual([]);
    expect(P(' f ')).toEqual([]);
    expect(P('--')).toEqual([]);
    expect(P('')).toEqual([]);
  });
  it('respeta el ámbito y descarta los proveedores sin catálogo', () => {
    expect(P('coplant', { ambito: 'brico' })).toEqual([]);
    expect(P('coplant', { ambito: 'planta' })).toEqual(['coplant']);
    expect(P('fansa', { ambito: 'brico' })).toEqual([]);
    expect(P('fansa', { ambito: 'deco' })).toEqual(['fansa-deroma']);
    expect(P('fiskars', { ambito: 'deco' })).toEqual([]);
    const sin = { ...base.proveedores, coplant: { ...base.proveedores['coplant']!, conArticulos: false } };
    expect(buscarProveedores('coplant', sin)).toEqual([]);
  });
  it('buscar incluye el nombre del proveedor en el texto del artículo: «coplant acer» solo da COPLANT con «acer»', () => {
    const r = B('coplant cyclamen');
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((p) => p.proveedorId === 'coplant' && /cyclamen/i.test(p.nombre))).toBe(true);
    expect(B('fiskars cyclamen')).toEqual([]);
    expect(B('fansa - deroma balcon').map((p) => p.id)).toEqual(B('deroma balcon').map((p) => p.id));
  });
  it('una consulta sin letras ni cifras no devuelve nada y una muy larga se acota sin romperse', () => {
    expect(B('---')).toEqual([]);
    expect(B('maceta ' + 'x'.repeat(5000))).toEqual([]);
    expect(B('maceta'.padEnd(MAX_CONSULTA, ' ') + 'zzzz').length).toBe(B('maceta').length);
  });
});
