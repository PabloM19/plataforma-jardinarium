import { destacados, totalPublicados, etiquetaVersion, textoCondiciones, familiasDeProveedor, importeSeleccion, recuentoPorProveedor, textoAceptarMasivo, textoPieRevision, textoRecuentoLote, textosPublicacion, tarifasActualizadas } from './catalogo-vista';
import { aCentimos, formatEuros, totalLinea } from './dinero';
import { baseMinima } from './fixtures';

const base = baseMinima();
const ps = base.productos;

describe('vista de catálogo', () => {
  it('las familias suman los artículos publicados del proveedor', () => {
    const fam = familiasDeProveedor(ps, 'fansa-deroma');
    const total = fam.reduce((a, f) => a + f.total, 0);
    expect(total).toBe(recuentoPorProveedor(ps)['fansa-deroma']);
    expect(fam.every((f, i) => i === 0 || (fam[i - 1]?.total ?? 0) >= f.total)).toBe(true);
  });
  it('el recuento por proveedor no cuenta los reservados', () => {
    const reservados = Object.values(ps).filter((p) => !p.publicado).length;
    const publicados = Object.values(ps).filter((p) => p.publicado).length;
    expect(reservados).toBeGreaterThan(0);
    expect(Object.values(recuentoPorProveedor(ps)).reduce((a, b) => a + b, 0)).toBe(publicados);
  });
  it('destacados respeta el máximo y solo trae publicados destacados', () => {
    const d = destacados(ps, 3);
    expect(d.length).toBeLessThanOrEqual(3);
    expect(d.every((p) => p.publicado && p.destacado)).toBe(true);
  });
  it('importeSeleccion suma céntimos línea a línea e ignora ceros e ids desconocidos', () => {
    const [a, b] = Object.values(ps).filter((p) => p.publicado);
    if (!a || !b) throw new Error('fixture');
    const esperado = totalLinea(a.precioNeto, a.formato.unidades, 2) + totalLinea(b.precioNeto, b.formato.unidades, 3);
    expect(importeSeleccion({ [a.id]: 2, [b.id]: 3, nada: 4, [`${a.id}x`]: 0 }, ps)).toBe(esperado);
  });
});

describe('textos de tarifa y condiciones', () => {
  it('etiquetaVersion con y sin fecha', () => {
    expect(etiquetaVersion({ numero: 2, publicadaEl: '2026-12-10', publicadaPor: 'x', loteId: null, resumen: { altas: 0, cambios: 0, pendientes: 0, excluidas: 0 } })).toBe(
      'Tarifa v2 · vigente desde 10/12/2026',
    );
    expect(etiquetaVersion({ numero: 1, publicadaEl: null, publicadaPor: 'x', loteId: null, resumen: { altas: 0, cambios: 0, pendientes: 0, excluidas: 0 } })).toContain('no registrada');
    expect(etiquetaVersion(null)).toBe('Sin tarifa vigente');
  });
  it('textoCondiciones formatea mínimo y porte conocido o pendiente', () => {
    const [p] = Object.values(base.proveedores);
    if (!p) throw new Error('fixture');
    const conocido = { ...p, condiciones: { ...p.condiciones, pedidoMinimo: 300, porte: { tipo: 'conocido' as const, importe: 45, gratisDesde: 600 } } };
    const t = textoCondiciones(conocido);
    expect(t.pedidoMinimo).toBe(`Pedido mínimo ${formatEuros(aCentimos(300))}`);
    expect(t.porte).toBe(`Porte ${formatEuros(4500)}, gratis desde ${formatEuros(60000)}`);
    const pend = textoCondiciones({ ...p, condiciones: { ...p.condiciones, pedidoMinimo: null, porte: { tipo: 'pendiente' } } });
    expect(pend.pedidoMinimo).toContain('no informado');
    expect(pend.porte).toContain('Central');
  });
});

describe('cifras visibles del catálogo', () => {
  it('totalPublicados = suma del recuento por proveedor y excluye los reservados', () => {
    expect(totalPublicados(ps)).toBe(Object.values(recuentoPorProveedor(ps)).reduce((a, b) => a + b, 0));
    expect(totalPublicados(ps)).toBeLessThan(Object.keys(ps).length);
  });
  it('destacados respeta el tope de importe por formato', () => {
    const caro = Object.values(ps).find((p) => p.publicado);
    if (!caro) throw new Error('fixture');
    const conTodos = { [caro.id]: { ...caro, destacado: true, disponible: null } };
    expect(destacados(conTodos, 5, totalLinea(caro.precioNeto, caro.formato.unidades, 1))).toHaveLength(1);
    expect(destacados(conTodos, 5, totalLinea(caro.precioNeto, caro.formato.unidades, 1) - 1)).toHaveLength(0);
  });
});

describe('textos de publicación y revisión', () => {
  const d = (x: Partial<import('./catalogo').DesglosePublicacion>) => ({ altas: 0, cambios: 0, mantienenPrecio: 0, altasSinPublicar: 0, pendientes: 0, excluidas: 0, ...x });

  it('lote limpio: todo aceptado, sin frase de pendientes ni desglose', () => {
    expect(textosPublicacion(d({ altas: 3, cambios: 247 }), 3)).toEqual({
      titulo: 'Publicar tarifa v3',
      boton: 'Publicar v3',
      incluye: 'La tarifa v3 incluye 3 altas y 247 cambios de precio.',
      pendientes: null,
      desglose: [],
    });
  });
  it('un cambio y un alta excluidos: se explican sin hablar de pendientes', () => {
    const t = textosPublicacion(d({ altas: 1, cambios: 5, mantienenPrecio: 1, altasSinPublicar: 1, excluidas: 2 }), 2);
    expect(t.pendientes).toBeNull();
    expect(t.desglose).toEqual(['1 referencia mantiene su precio', '1 alta queda sin publicar']);
  });
  it('solo cambios pendientes: la frase no menciona las altas; en singular', () => {
    const t = textosPublicacion(d({ cambios: 2, mantienenPrecio: 1, pendientes: 1 }), 2);
    expect(t.pendientes).toBe('Queda 1 fila pendiente. Las referencias existentes mantienen su precio vigente.');
    expect(t.incluye).toBe('La tarifa v2 incluye 2 cambios de precio.');
  });
  it('frase de la carga, botón de aceptación y pie de la revisión', () => {
    expect(textoRecuentoLote(250, 3, 247)).toBe('250 filas · 3 altas y 247 cambios de precio');
    expect(textoAceptarMasivo(247, 0)).toBe('Aceptar 247 filas sin incidencias');
    expect(textoAceptarMasivo(1, 0)).toBe('Aceptar 1 fila sin incidencia');
    expect(textoAceptarMasivo(2, 0)).toBe('Aceptar 2 filas sin incidencias');
    expect(textoAceptarMasivo(0, 247)).toBe('247 filas aceptadas');
    expect(textoAceptarMasivo(0, 1)).toBe('1 fila aceptada');
    expect(textoPieRevision(247, 3, 0)).toBe('247 listas para publicar · 3 pendientes');
    expect(textoPieRevision(1, 1, 2)).toBe('1 lista para publicar · 1 pendiente · 2 excluidas');
  });
});

describe('tarifas actualizadas', () => {
  const v = (numero: number, publicadaEl: string | null) => ({ numero, publicadaEl, publicadaPor: 'x', loteId: null, resumen: { altas: 0, cambios: 0, pendientes: 0, excluidas: 0 } });
  it('ordena por fecha de la versión vigente, con su área, y respeta el máximo', () => {
    const cat = {
      'fansa-deroma': { proveedorId: 'fansa-deroma', versiones: [v(1, '2026-10-01'), v(2, '2026-12-05')] },
      'fiskars-gerber': { proveedorId: 'fiskars-gerber', versiones: [v(1, '2026-11-20')] },
      coplant: { proveedorId: 'coplant', versiones: [v(1, null)] },
    };
    const r = tarifasActualizadas(base.proveedores, cat, 5);
    expect(r.map((t) => [t.proveedor.id, t.area.id, t.version.numero, t.conNovedades])).toEqual([
      ['fansa-deroma', 'deco', 2, true],
      ['fiskars-gerber', 'brico', 1, false],
    ]);
    expect(tarifasActualizadas(base.proveedores, cat, 1)).toHaveLength(1);
  });
});
