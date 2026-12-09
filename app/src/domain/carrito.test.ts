import {
  etiquetaTotal,
  frasesPortePendiente,
  textoPortesPendientes,
  agruparPorProveedor,
  anadirAlCarrito,
  fijarFormatos,
  lineasVista,
  portesPendientes,
  quitarDelCarrito,
  resumenCarrito,
  reconocerPrecios,
  subtotalCarrito,
  totalCarrito,
} from './carrito';
import { sumar } from './dinero';
import { baseMinima, prod } from './fixtures';
import type { LineaCarrito } from './tipos';

const base = baseMinima();
const P = (id: string) => prod(id, base);

describe('carrito', () => {
  it('añadir suma formatos y revalida el máximo del disponible', () => {
    const cop = P('coplant:COP-3003'); // 36 cajas
    const a = anadirAlCarrito([], cop, 30);
    const b = anadirAlCarrito(a.carrito, cop, 10);
    expect(b.carrito[0]?.formatos).toBe(36);
    expect(b.aviso).toContain('Central confirma al tramitar');
  });
  it('añadir con menos de 1 formato deja el carrito intacto y avisa «Elige una cantidad»', () => {
    const p = P('fansa-deroma:DER-1001');
    const previo = anadirAlCarrito([], p, 2).carrito;
    for (const n of [0, -3, Number.NaN, 0.9]) {
      expect(anadirAlCarrito([], p, n)).toEqual({ carrito: [], aviso: 'Elige una cantidad', anadidos: 0 });
      expect(anadirAlCarrito(previo, p, n)).toEqual({ carrito: previo, aviso: 'Elige una cantidad', anadidos: 0 });
    }
  });
  it('anadidos nunca es negativo aunque la línea existente ya superara el tope', () => {
    const cop = P('coplant:COP-3003'); // 36 cajas
    const encima: LineaCarrito[] = [{ productoId: cop.id, formatos: 40, precioAlAnadir: cop.precioNeto }];
    const r = anadirAlCarrito(encima, cop, 2);
    expect(r.anadidos).toBe(0);
    expect(r.carrito[0]?.formatos).toBe(36);
  });
  it('anadidos cuenta lo que entró de verdad: recortado por el tope, entra menos; con el tope cubierto, 0', () => {
    const cop = P('coplant:COP-3003'); // 36 cajas
    expect(anadirAlCarrito([], cop, 30).anadidos).toBe(30);
    const a = anadirAlCarrito([], cop, 30).carrito;
    expect(anadirAlCarrito(a, cop, 10).anadidos).toBe(6);
    const lleno = anadirAlCarrito(a, cop, 10).carrito;
    expect(anadirAlCarrito(lleno, cop, 1).anadidos).toBe(0);
  });
  it('fijar a 0 elimina la línea y quitar la elimina', () => {
    const p = P('fansa-deroma:DER-1001');
    const a = anadirAlCarrito([], p, 2).carrito;
    expect(fijarFormatos(a, p, 0).carrito).toEqual([]);
    expect(quitarDelCarrito(a, p.id)).toEqual([]);
  });
  it('si el precio vigente ≠ precioAlAnadir se marca «Precio actualizado» y se puede reconocer', () => {
    const p = P('fansa-deroma:DER-1001');
    const carrito = anadirAlCarrito([], p, 1).carrito;
    const nuevos = { ...base.productos, [p.id]: { ...p, precioNeto: p.precioNeto * 1.05 } };
    expect(lineasVista(carrito, nuevos)[0]?.precioActualizado).toBe(true);
    expect(lineasVista(carrito, base.productos)[0]?.precioActualizado).toBe(false);
    expect(lineasVista(reconocerPrecios(carrito, nuevos), nuevos)[0]?.precioActualizado).toBe(false);
  });
  const casos: { nombre: string; lineas: [string, number][] }[] = [
    { nombre: 'precios con 3 decimales (4,125 y 0,985)', lineas: [['fansa-deroma:DER-1001', 3], ['fansa-deroma:DER-1003', 7]] },
    { nombre: 'dos proveedores brico', lineas: [['fansa-deroma:DER-1002', 5], ['fiskars-gerber:FIS-2002', 9], ['fiskars-gerber:FIS-2005', 3]] },
    { nombre: 'brico y planta con 3 decimales', lineas: [['fansa-deroma:DER-1003', 11], ['coplant:COP-3001', 13], ['coplant:COP-3003', 4]] },
  ];
  for (const c of casos) {
    it(`el total del carrito = suma de subtotales + portes conocidos (${c.nombre})`, () => {
      let carrito: LineaCarrito[] = [];
      for (const [id, n] of c.lineas) carrito = anadirAlCarrito(carrito, P(id), n).carrito;
      const bloques = agruparPorProveedor(carrito, base.productos, base.proveedores);
      const esperado = sumar(bloques.map((b) => b.subtotal)) + sumar(bloques.map((b) => b.porteAplicado ?? 0));
      expect(totalCarrito(bloques)).toBe(esperado);
      // El subtotal de cada bloque es la suma de céntimos de sus líneas: sin error de redondeo.
      for (const b of bloques) expect(b.subtotal).toBe(sumar(b.lineas.map((l) => l.total)));
      expect(Number.isInteger(totalCarrito(bloques))).toBe(true);
    });
  }
  it('agrupa por proveedor con aviso de mínimo, porte conocido y porte pendiente', () => {
    let carrito: LineaCarrito[] = [];
    carrito = anadirAlCarrito(carrito, P('fansa-deroma:DER-1001'), 1).carrito; // 99 € < mínimo 300
    carrito = anadirAlCarrito(carrito, P('fiskars-gerber:FIS-2001'), 1).carrito;
    const [d, f] = agruparPorProveedor(carrito, base.productos, base.proveedores);
    expect(d?.proveedorId).toBe('fansa-deroma');
    expect(d?.faltaParaMinimo).toBe(30000 - 9900);
    expect(d?.porteAplicado).toBe(4500);
    expect(f?.porteAplicado).toBeNull();
    expect(portesPendientes([d!, f!])).toBe(1);
  });
});

describe('subtotalCarrito', () => {
  it('suma la mercancía sin portes: total = subtotal + portes conocidos', () => {
    const carrito = anadirAlCarrito(anadirAlCarrito([], P('fansa-deroma:DER-1001'), 2).carrito, P('coplant:COP-3001'), 3).carrito;
    const bloques = agruparPorProveedor(carrito, base.productos, base.proveedores);
    const portes = sumar(bloques.map((b) => b.porteAplicado ?? 0));
    expect(subtotalCarrito(bloques)).toBe(sumar(bloques.flatMap((b) => b.lineas.map((l) => l.total))));
    expect(totalCarrito(bloques)).toBe(subtotalCarrito(bloques) + portes);
  });
});

describe('resumenCarrito', () => {
  it('mercancía + portes conocidos = totalCarrito, y cuenta los portes pendientes', () => {
    const carrito = anadirAlCarrito([], P('fansa-deroma:DER-1001'), 2).carrito;
    const bloques = agruparPorProveedor(carrito, base.productos, base.proveedores);
    const r = resumenCarrito(bloques);
    expect(r.total).toBe(totalCarrito(bloques));
    expect(r.mercancia + r.portes).toBe(r.total);
    expect(r.portesPendientes).toBe(portesPendientes(bloques));
    expect(resumenCarrito([])).toEqual({ mercancia: 0, portes: 0, portesPendientes: 0, proveedoresPortePendiente: [], total: 0 });
    expect(r.proveedoresPortePendiente).toEqual([]);
  });
});

describe('rótulos de porte pendiente', () => {
  it('textoPortesPendientes nombra al proveedor o cuenta los portes', () => {
    expect(textoPortesPendientes([])).toBeNull();
    expect(textoPortesPendientes(['COPLANT'])).toBe('Porte de COPLANT pendiente');
    expect(textoPortesPendientes(['COPLANT', 'FISKARS - GERBER'])).toBe('2 portes pendientes');
  });
  it('frasesPortePendiente concuerda en singular y plural', () => {
    expect(frasesPortePendiente(1)).toEqual({ confirma: 'lo confirma Central', noSumado: 'no está sumado', confirmarlo: 'confirmarlo' });
    expect(frasesPortePendiente(2)).toEqual({ confirma: 'los confirma Central', noSumado: 'no están sumados', confirmarlo: 'confirmarlos' });
  });
  it('etiquetaTotal es «Importe parcial sin IVA» solo con algún porte pendiente', () => {
    expect(etiquetaTotal({ portesPendientes: 0 })).toBe('Total sin IVA');
    expect(etiquetaTotal({ portesPendientes: 1 })).toBe('Importe parcial sin IVA');
    expect(etiquetaTotal({ portesPendientes: 3 })).toBe('Importe parcial sin IVA');
  });
  it('el carrito con un proveedor de porte pendiente lo nombra', () => {
    const carrito = anadirAlCarrito(anadirAlCarrito([], P('fansa-deroma:DER-1001'), 1).carrito, P('fiskars-gerber:FIS-2001'), 1).carrito;
    const r = resumenCarrito(agruparPorProveedor(carrito, base.productos, base.proveedores));
    expect(r.proveedoresPortePendiente).toEqual([base.proveedores['fiskars-gerber']!.nombre]);
    expect(r.portesPendientes).toBe(1);
  });
});
