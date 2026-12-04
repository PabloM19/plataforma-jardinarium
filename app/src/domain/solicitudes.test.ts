import { anadirAlCarrito } from './carrito';
import { totalLinea } from './dinero';
import { baseMinima, estadoMinimo, prod } from './fixtures';
import {
  ajustarLinea,
  anadirNota,
  cambiarEstado,
  crearSolicitud,
  enviarCarrito,
  faltaParaMinimoBloque,
  lineasAjustadas,
  resumenSolicitud,
  numeroSolicitud,
  repetirPedido,
  subtotalBloque,
  totalSolicitud,
  transicionesPosibles,
} from './solicitudes';
import type { Solicitud } from './tipos';

const base = baseMinima();
const P = (id: string) => prod(id, base);
const EL = '2026-12-05T10:00:00.000Z';

function solicitudBase(): Solicitud {
  const carrito = anadirAlCarrito([], P('fansa-deroma:DER-1001'), 3).carrito;
  return crearSolicitud({
    carrito,
    productos: base.productos,
    proveedores: base.proveedores,
    versiones: { 'fansa-deroma': 1 },
    gardenId: 'berroa',
    nota: '  llamar antes  ',
    el: EL,
    por: 'Marta',
    contador: 4,
  });
}

describe('solicitudes', () => {
  it('crearSolicitud congela las líneas y numera SOL-2026-000N', () => {
    const s = solicitudBase();
    expect(s.numero).toBe('SOL-2026-0005');
    expect(numeroSolicitud(EL, 12)).toBe('SOL-2026-0012');
    expect(s.estado).toBe('recibida');
    expect(s.notaSocio).toBe('llamar antes');
    const l = s.bloques[0]!.lineas[0]!;
    expect(l).toMatchObject({ precioNetoUnidad: 4.125, unidadesPorFormato: 24, formatosSolicitados: 3, formatosActuales: 3, versionTarifa: 1 });
    expect(totalSolicitud(s)).toBe(totalLinea(4.125, 24, 3) + 4500); // porte conocido (bajo 600 €)
  });
  it('crearSolicitud con carrito vacío lanza un error', () => {
    expect(() => crearSolicitud({ ...{ carrito: [], productos: base.productos, proveedores: base.proveedores, versiones: {}, gardenId: 'berroa', nota: null, el: EL, por: 'x', contador: 0 } })).toThrow(/vacío/);
  });
  it('enviarCarrito vacía solo el carrito de ese garden y sube el contador', () => {
    const e0 = estadoMinimo();
    const p = P('fansa-deroma:DER-1001');
    const e1 = {
      ...e0,
      carritos: {
        ...e0.carritos,
        berroa: anadirAlCarrito([], p, 2).carrito,
        cornella: anadirAlCarrito([], p, 1).carrito,
      },
    };
    const r = enviarCarrito(e1, { productos: base.productos, proveedores: base.proveedores, gardenId: 'berroa', nota: null, el: EL, por: 'Marta' });
    expect(r.estado.carritos.berroa).toEqual([]);
    expect(r.estado.carritos.cornella).toHaveLength(1);
    expect(r.estado.contadorSolicitudes).toBe(e0.contadorSolicitudes + 1);
    expect(r.estado.solicitudes).toHaveLength(e0.solicitudes.length + 1);
    expect(r.solicitud.numero).toBe(`SOL-2026-${String(e0.contadorSolicitudes + 1).padStart(4, '0')}`);
  });
  it('transiciones: recibida → en_revision → tramitada son válidas', () => {
    const s = solicitudBase();
    const r = cambiarEstado(s, 'en_revision', EL, 'Laia');
    expect(r.estado).toBe('en_revision');
    expect(transicionesPosibles(s)).toEqual(['en_revision']);
    const t = cambiarEstado(r, 'tramitada', EL, 'Laia');
    expect(t.estado).toBe('tramitada');
    expect(t.eventos.map((e) => e.tipo)).toEqual(['creada', 'estado', 'estado']);
    expect(transicionesPosibles(t)).toEqual([]);
  });
  it('transiciones inválidas: tramitada → recibida y recibida → tramitada lanzan un error', () => {
    const s = solicitudBase();
    const t = cambiarEstado(cambiarEstado(s, 'en_revision', EL, 'L'), 'tramitada', EL, 'L');
    expect(() => cambiarEstado(t, 'recibida', EL, 'L')).toThrow(/Transición/);
    expect(() => cambiarEstado(s, 'tramitada', EL, 'L')).toThrow(/Transición/);
    expect(() => cambiarEstado(s, 'recibida', EL, 'L')).toThrow(/Transición/);
  });
  it('ajustarLinea en recibida lanza un error; sin motivo lanza un error', () => {
    const s = solicitudBase();
    const id = 'fansa-deroma:DER-1001';
    expect(() => ajustarLinea(s, base.productos, { productoId: id, formatos: 2, motivo: 'x', el: EL, por: 'L' })).toThrow(/revisión/);
    const r = cambiarEstado(s, 'en_revision', EL, 'L');
    expect(() => ajustarLinea(r, base.productos, { productoId: id, formatos: 2, motivo: '  ', el: EL, por: 'L' })).toThrow(/motivo/);
  });
  it('ajustarLinea en en_revision recalcula el total y añade un evento', () => {
    const r = cambiarEstado(solicitudBase(), 'en_revision', EL, 'L');
    const a = ajustarLinea(r, base.productos, { productoId: 'fansa-deroma:DER-1001', formatos: 2, motivo: 'Sin stock', el: EL, por: 'Laia' });
    const l = a.bloques[0]!.lineas[0]!;
    expect(l).toMatchObject({ formatosSolicitados: 3, formatosActuales: 2 });
    expect(l.ajuste?.motivo).toBe('Sin stock');
    expect(totalSolicitud(a)).toBe(totalLinea(4.125, 24, 2) + 4500);
    expect(a.eventos.at(-1)?.tipo).toBe('ajuste');
    expect(a.eventos).toHaveLength(r.eventos.length + 1);
  });
  it('ajustarLinea no admite negativos ni decimales ni líneas ajenas, y respeta el disponible', () => {
    const e = estadoMinimo();
    const carrito = anadirAlCarrito([], P('coplant:COP-3003'), 2).carrito; // 36 cajas
    const s0 = crearSolicitud({ carrito, productos: base.productos, proveedores: base.proveedores, versiones: {}, gardenId: 'berroa', nota: null, el: EL, por: 'M', contador: e.contadorSolicitudes });
    const s = cambiarEstado(s0, 'en_revision', EL, 'L');
    const id = 'coplant:COP-3003';
    const aj = (formatos: number) => ajustarLinea(s, base.productos, { productoId: id, formatos, motivo: 'm', el: EL, por: 'L' });
    expect(() => aj(-1)).toThrow(/entero/);
    expect(() => aj(1.5)).toThrow(/entero/);
    expect(() => aj(37)).toThrow(/disponible/);
    expect(aj(0).bloques[0]!.lineas[0]!.formatosActuales).toBe(0);
    expect(() => ajustarLinea(s, base.productos, { productoId: 'otro', formatos: 1, motivo: 'm', el: EL, por: 'L' })).toThrow(/no existe/);
  });
  it('anadirNota funciona en cualquier estado salvo tramitada', () => {
    const s = solicitudBase();
    expect(anadirNota(s, 'hola', EL, 'L').eventos.at(-1)).toMatchObject({ tipo: 'nota', texto: 'hola' });
    const t = cambiarEstado(cambiarEstado(s, 'en_revision', EL, 'L'), 'tramitada', EL, 'L');
    expect(() => anadirNota(t, 'tarde', EL, 'L')).toThrow(/tramitada/);
    expect(() => anadirNota(s, '  ', EL, 'L')).toThrow(/vacía/);
  });
  it('repetirPedido usa el precio vigente, ajusta al disponible y avisa de cada cambio', () => {
    const carrito = [
      ...anadirAlCarrito([], P('fansa-deroma:DER-1001'), 3).carrito,
      ...anadirAlCarrito([], P('coplant:COP-3003'), 30).carrito,
    ];
    const s = crearSolicitud({ carrito, productos: base.productos, proveedores: base.proveedores, versiones: {}, gardenId: 'berroa', nota: null, el: EL, por: 'M', contador: 0 });
    const d = P('fansa-deroma:DER-1001');
    const c = P('coplant:COP-3003');
    const nuevos = {
      ...base.productos,
      [d.id]: { ...d, precioNeto: 4.33 },
      [c.id]: { ...c, disponible: { ...c.disponible!, cantidad: 10 } },
    };
    const r = repetirPedido(s, nuevos);
    expect(r.lineas).toEqual([
      { productoId: d.id, formatos: 3, precioAlAnadir: 4.33 },
      { productoId: c.id, formatos: 10, precioAlAnadir: c.precioNeto },
    ]);
    expect(r.avisos).toHaveLength(2);
    expect(r.avisos.join(' ')).toMatch(/4,125 €.*4,33 €/);
  });
  it('repetirPedido omite artículos que ya no están en catálogo', () => {
    const s = solicitudBase();
    const sin = { ...base.productos, 'fansa-deroma:DER-1001': { ...P('fansa-deroma:DER-1001'), publicado: false } };
    const r = repetirPedido(s, sin);
    expect(r.lineas).toEqual([]);
    expect(r.avisos[0]).toMatch(/ya no está/);
  });
});

describe('resumen de solicitud', () => {
  it('el desglose cuadra con totalSolicitud y se recalcula con un ajuste', () => {
    const s = solicitudBase();
    const r = resumenSolicitud(s);
    expect(r.total).toBe(totalSolicitud(s));
    expect(r.mercancia + r.portes).toBe(r.total);
    expect(r.portesPendientes).toBe(0);
    const en = cambiarEstado(s, 'en_revision', EL, 'Laia');
    const aj = ajustarLinea(en, base.productos, { productoId: 'fansa-deroma:DER-1001', formatos: 1, motivo: 'Sin stock', el: EL, por: 'Laia' });
    expect(resumenSolicitud(aj).mercancia).toBe(totalLinea(4.125, 24, 1));
    expect(resumenSolicitud(aj).total).toBe(totalSolicitud(aj));
    expect(lineasAjustadas(s)).toBe(0);
    expect(lineasAjustadas(aj)).toBe(1);
  });
  it('faltaParaMinimoBloque usa las cantidades actuales y nunca es negativo', () => {
    const s = solicitudBase();
    const b = s.bloques[0]!;
    expect(faltaParaMinimoBloque(b)).toBe(Math.max(0, (b.pedidoMinimo ?? 0) - subtotalBloque(b)));
    expect(faltaParaMinimoBloque({ ...b, pedidoMinimo: null })).toBe(0);
    expect(faltaParaMinimoBloque({ ...b, pedidoMinimo: 1 })).toBe(0);
  });
});
