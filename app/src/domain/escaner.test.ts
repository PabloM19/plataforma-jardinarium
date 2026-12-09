import { AREAS } from './areas';
import { restoAnadible } from './cantidades';
import { acumular, fijarEnBorrador, MAX_CODIGO, normalizarCodigo, pasarAPedido, resolverCodigo, vistaBorrador } from './escaner';
import { baseMinima, caja, prod } from './fixtures';
import { totalLinea } from './dinero';
import type { Producto } from './tipos';

const base = baseMinima();
const resolver = (c: string, extra: Producto[] = []) => resolverCodigo(c, [...Object.values(base.productos), ...extra], base.proveedores);
const con2 = (extra: Partial<Producto> = {}) =>
  caja(1, { id: 'fansa-deroma:TOPE', referencia: 'TOPE-1', ean: null, formato: { tipo: 'unidad', unidades: 1, etiqueta: 'Unidad' }, disponible: { cantidad: 2, unidad: 'unidades', fecha: '2026-12-02', origen: 'simulado' }, ...extra });

describe('escáner: resolver un código', () => {
  it('encuentra por referencia (sin distinguir mayúsculas ni espacios) y por EAN: Brico y Deco', () => {
    // 1. FANSA - DEROMA (Deco) por referencia; 2. FISKARS - GERBER (Brico) por EAN
    const a = resolver('  der-1001 ');
    expect(a.tipo === 'unico' && a.producto.id).toBe('fansa-deroma:DER-1001');
    const b = resolver(prod('fiskars-gerber:FIS-2001').ean!);
    expect(b.tipo === 'unico' && b.producto.id).toBe('fiskars-gerber:FIS-2001');
    expect(AREAS.filter((x) => x.escaner).map((x) => x.id)).toEqual(['brico', 'deco']);
  });
  it('una referencia de vivero se rechaza por área y un código inexistente no encuentra nada', () => {
    const c = resolver('COP-3001');
    expect(c.tipo).toBe('fuera_de_area');
    expect(resolver('zzzz').tipo).toBe('ninguno');
    expect(resolver('').tipo).toBe('ninguno');
    expect(resolver('   ').tipo).toBe('ninguno');
  });
  it('compara por igualdad: una parte del código no casa y los reservados no se leen', () => {
    expect(resolver('DER-100').tipo).toBe('ninguno');
    expect(resolver('DER').tipo).toBe('ninguno');
    expect(base.productos['fansa-deroma:DER-9001']?.publicado).toBe(false);
    expect(resolver('DER-9001').tipo).toBe('ninguno'); // reservado para alta: no está en el catálogo
    const reservado = { ...prod('fansa-deroma:DER-1001'), id: 'fansa-deroma:RES', referencia: 'RES-1', ean: null, publicado: false };
    expect(resolver('RES-1', [reservado]).tipo).toBe('ninguno');
  });
  it('el código con caracteres de expresión regular o HTML se trata como texto', () => {
    for (const raro of ['.*', '(', '[a-z]+', '<img src=x onerror=alert(1)>', '\\']) expect(resolver(raro).tipo).toBe('ninguno');
  });
  it('recorta el código a 64 caracteres', () => {
    expect(normalizarCodigo('A'.repeat(500))).toHaveLength(MAX_CODIGO);
    expect(resolver('DER-1001' + ' '.repeat(80) + 'x').tipo).toBe('unico'); // los espacios no cuentan; lo que pasa de 64 se ignora
  });
  it('con dos artículos en el área con el mismo código pide elegir', () => {
    const otro = { ...prod('fiskars-gerber:FIS-2001'), id: 'fiskars-gerber:DUP', referencia: 'der-1001', ean: null };
    const r = resolver('DER-1001', [otro]);
    expect(r.tipo === 'varios' && r.productos.map((p) => p.proveedorId).sort()).toEqual(['fansa-deroma', 'fiskars-gerber']);
  });
});

describe('escáner: borrador', () => {
  it('cada lectura suma 1 formato', () => {
    const p = prod('fansa-deroma:DER-1001');
    const uno = acumular([], p);
    const dos = acumular(uno.borrador, p);
    expect(dos.borrador).toEqual([{ productoId: p.id, formatos: 2 }]);
    expect(dos.aviso).toBeNull();
  });
  it('un artículo con disponible 2 no pasa de 2 formatos por muchas lecturas', () => {
    const p = con2();
    let b: ReturnType<typeof acumular> = { borrador: [], aviso: null, anadido: false };
    for (let i = 0; i < 6; i++) b = acumular(b.borrador, p);
    expect(b.borrador).toEqual([{ productoId: p.id, formatos: 2 }]);
    expect(b.aviso).toMatch(/Solo caben 2|máximo/);
  });
  it('fijar a 0 quita la línea y respeta el orden de la que se edita', () => {
    const a = prod('fansa-deroma:DER-1001');
    const b = prod('fansa-deroma:DER-1002');
    let r = acumular(acumular([], a).borrador, b).borrador;
    r = fijarEnBorrador(r, a, 3).borrador;
    expect(r.map((l) => [l.productoId, l.formatos])).toEqual([[a.id, 3], [b.id, 1]]);
    expect(fijarEnBorrador(r, a, 0).borrador.map((l) => l.productoId)).toEqual([b.id]);
  });
  it('pasar al pedido suma a lo que ya hay con anadirAlCarrito y recorta al máximo avisando', () => {
    const p = con2();
    const productos = { ...base.productos, [p.id]: p };
    const carrito = [{ productoId: p.id, formatos: 1, precioAlAnadir: p.precioNeto }];
    const r = pasarAPedido(carrito, [{ productoId: p.id, formatos: 2 }, { productoId: 'fansa-deroma:DER-1001', formatos: 3 }], productos);
    expect(r.carrito.find((l) => l.productoId === p.id)!.formatos).toBe(2);
    expect(restoAnadible(p, 2)).toBe(0);
    expect(r.carrito.find((l) => l.productoId === 'fansa-deroma:DER-1001')!.formatos).toBe(3);
    expect(r.avisos).toHaveLength(1);
  });
  it('la vista da el importe de cada línea y el total desde el dominio', () => {
    const a = prod('fansa-deroma:DER-1001');
    const b = prod('fiskars-gerber:FIS-2001');
    const v = vistaBorrador([{ productoId: a.id, formatos: 2 }, { productoId: b.id, formatos: 1 }], base.productos, base.proveedores);
    const esperado = totalLinea(a.precioNeto, a.formato.unidades, 2) + totalLinea(b.precioNeto, b.formato.unidades, 1);
    expect(v.total).toBe(esperado);
    expect(v.lineas.map((l) => l.area.id)).toEqual(['deco', 'brico']);
  });
});

describe('escáner: «anadido» dice si la lectura ha sumado algo', () => {
  it('suma mientras haya disponible y deja de decirlo en el máximo', () => {
    const p = con2();
    const a = acumular([], p);
    const b = acumular(a.borrador, p);
    const c = acumular(b.borrador, p);
    expect([a.anadido, b.anadido, c.anadido]).toEqual([true, true, false]);
    expect(c.aviso).not.toBeNull();
    expect(c.borrador).toEqual(b.borrador);
  });
});
