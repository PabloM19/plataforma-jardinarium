import { AREAS, areaDeProveedor } from './areas';
import { baseMinima } from './fixtures';

describe('áreas', () => {
  it('cada proveedor de la semilla pertenece a una de las áreas y las rutas son únicas', () => {
    const { proveedores } = baseMinima();
    for (const p of Object.values(proveedores)) {
      expect(areaDeProveedor(p)?.id, p.id).toBe(p.vertical);
    }
    expect(new Set(AREAS.map((a) => a.ruta)).size).toBe(AREAS.length);
    expect(AREAS.map((a) => a.verbo)).toEqual(['Ver catálogos', 'Ver disponibles']);
  });
});
