import { cargarSemillaPortal } from '../data/cargar-semilla';
import { buscar, buscarProveedores } from './busqueda';
import { construirBaseDemo } from './estado-inicial';

/** Búsqueda con la semilla real: proveedores y referencias exactas (con guiones y numéricas). */
describe('búsqueda con la semilla real', () => {
  it('«FANSA - DEROMA», «fiskars» y «coplant acer» (tres casos de proveedor)', async () => {
    const base = construirBaseDemo(await cargarSemillaPortal());
    const nombres = (q: string) => buscarProveedores(q, base.proveedores).map((p) => p.nombre);
    expect(nombres('FANSA - DEROMA')).toEqual(['FANSA - DEROMA']);
    expect(nombres('fiskars')).toEqual(['FISKARS - GERBER']);
    expect(nombres('coplant acer')).toEqual([]); // «acer» no está en el nombre del proveedor: solo casa con artículos
    const r = buscar(base.productos, 'coplant acer', base.proveedores);
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((p) => p.proveedorId === 'coplant' && /acer/i.test(`${p.nombre} ${p.nombreBotanico ?? ''} ${p.referencia}`))).toBe(true);
    expect(buscar(base.productos, 'FANSA - DEROMA', base.proveedores).length).toBeGreaterThan(0);
  });
  it('una referencia con guiones y una numérica siguen saliendo primero como coincidencia exacta', async () => {
    const base = construirBaseDemo(await cargarSemillaPortal());
    expect(buscar(base.productos, '013870', base.proveedores)[0]?.nombre).toBe('Bol Arrozal 32 cm.');
    expect(buscar(base.productos, 'COPLANT-INT-04A038FC19313506', base.proveedores)[0]?.id).toBe('coplant:COPLANT-INT-04A038FC19313506');
  });
});
