import { cargarSemillaPortal } from '../data/cargar-semilla';
import { AREAS, areaDeProveedor, enAmbito } from './areas';
import { baseMinima } from './fixtures';

describe('áreas', () => {
  it('son tres, con rutas únicas y verbos del portal', () => {
    expect(AREAS.map((a) => a.nombre)).toEqual(['Brico', 'Deco', 'Planta Viva']);
    expect(new Set(AREAS.map((a) => a.ruta)).size).toBe(AREAS.length);
    expect(AREAS.map((a) => a.verbo)).toEqual(['Ver catálogos', 'Ver catálogos', 'Ver disponibles']);
    expect(AREAS.map((a) => a.tarifa)).toEqual(['Tarifa Brico', 'Tarifa Deco', 'Tarifa de vivero']);
  });

  it('cuatro casos distintos: fansa-deroma → Deco, fiskars-gerber → Brico, coplant → Planta Viva y un brico inventado → Brico', () => {
    const { proveedores } = baseMinima();
    expect(areaDeProveedor(proveedores['fansa-deroma']!).id).toBe('deco');
    expect(areaDeProveedor(proveedores['fiskars-gerber']!).id).toBe('brico');
    expect(areaDeProveedor(proveedores['coplant']!).id).toBe('planta');
    expect(areaDeProveedor({ id: 'inventado-nuevo', vertical: 'brico' }).id).toBe('brico');
    expect(enAmbito(proveedores['fansa-deroma']!, 'deco')).toBe(true);
    expect(enAmbito(proveedores['fansa-deroma']!, 'brico')).toBe(false);
    expect(enAmbito(proveedores['coplant']!, 'todas')).toBe(true);
  });

  it('con la semilla real: Brico 4, Deco 1 y Planta Viva 2', async () => {
    const semilla = await cargarSemillaPortal();
    const cuenta = (id: string) => semilla.proveedores.filter((p) => areaDeProveedor(p).id === id).length;
    expect(cuenta('brico')).toBe(4);
    expect(cuenta('deco')).toBe(1);
    expect(cuenta('planta')).toBe(2);
    expect(semilla.proveedores.filter((p) => areaDeProveedor(p).id === 'deco').map((p) => p.nombre)).toEqual(['FANSA - DEROMA']);
  });
});
