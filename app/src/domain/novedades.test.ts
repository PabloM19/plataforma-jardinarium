import { cargarSemillaPortal } from '../data/cargar-semilla';
import { areaDeProveedor } from './areas';
import { MAX_NOVEDADES, seleccionNovedades } from './catalogo-vista';
import { construirBaseDemo, estadoInicialDesdeBase } from './estado-inicial';
import type { CatalogoProveedor, Producto } from './tipos';

describe('selección de novedades', () => {
  it('con la tarifa inicial son artículos con foto: como mucho 18, sin repetidos y repartidos entre áreas', async () => {
    const base = construirBaseDemo(await cargarSemillaPortal());
    const estado = estadoInicialDesdeBase(base);
    const lista = seleccionNovedades(base.productos, base.proveedores, estado.catalogos);
    expect(lista.length).toBeGreaterThan(0);
    expect(lista.length).toBeLessThanOrEqual(MAX_NOVEDADES);
    expect(new Set(lista.map((p) => p.id)).size).toBe(lista.length);
    expect(lista.every((p) => p.publicado && p.destacado)).toBe(true);
    const areas = new Set(lista.map((p) => areaDeProveedor(base.proveedores[p.proveedorId]!).id));
    expect(areas.size).toBeGreaterThanOrEqual(2);
  });

  it('los artículos con insignia hoy van primero, aunque no tengan foto', async () => {
    const base = construirBaseDemo(await cargarSemillaPortal());
    const estado = estadoInicialDesdeBase(base);
    const sinFoto = Object.values(base.productos).filter((p) => p.publicado && !p.destacado && p.proveedorId === 'coplant').slice(0, 2);
    expect(sinFoto).toHaveLength(2);
    const productos: Record<string, Producto> = { ...base.productos };
    for (const p of sinFoto) productos[p.id] = { ...p, altaEnVersion: 2 };
    const v1 = estado.catalogos['coplant']!.versiones[0]!;
    const catalogos: Record<string, CatalogoProveedor> = {
      ...estado.catalogos,
      coplant: { proveedorId: 'coplant', versiones: [v1, { ...v1, numero: 2 }] },
    };
    const lista = seleccionNovedades(productos, base.proveedores, catalogos);
    expect(lista.slice(0, 2).map((p) => p.id).sort()).toEqual(sinFoto.map((p) => p.id).sort());
    expect(lista).toHaveLength(MAX_NOVEDADES);
    expect(new Set(lista.map((p) => p.id)).size).toBe(lista.length);
    expect(seleccionNovedades(productos, base.proveedores, catalogos, 5)).toHaveLength(5);
  });
});
