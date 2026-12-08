import { anadirAlCarrito } from './carrito';
import { IMPORTE_MAXIMO_CENT, totalLinea } from './dinero';
import { etiquetaTotal } from './carrito';
import { baseMinima, estadoMinimo, prod } from './fixtures';
import {
  ajustarLinea,
  anadirNota,
  bloqueSinMercancia,
  dejariaBloqueSinMercancia,
  estadoPorte,
  lineaNoServida,
  pedidoMinimoAplicable,
  porteBloque,
  proveedoresConPortePendiente,
  puedeConfirmarPorte,
  resumenTramitacion,
  textoEstadoSolicitud,
  portesPendientesSolicitud,
  cambiarEstado,
  cantidadAjusteDesdeTexto,
  chapaCierreSolicitud,
  confirmarPorte,
  mostrarAvisoDisponible,
  partesEstadoSolicitud,
  crearSolicitud,
  enviarCarrito,
  faltaParaMinimoBloque,
  lineaAjustada,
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
    por: 'Berroa Garden',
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
    const r = enviarCarrito(e1, { productos: base.productos, proveedores: base.proveedores, gardenId: 'berroa', nota: null, el: EL, por: 'Berroa Garden' });
    expect(r.estado.carritos.berroa).toEqual([]);
    expect(r.estado.carritos.cornella).toHaveLength(1);
    expect(r.estado.contadorSolicitudes).toBe(e0.contadorSolicitudes + 1);
    expect(r.estado.solicitudes).toHaveLength(e0.solicitudes.length + 1);
    expect(r.solicitud.numero).toBe(`SOL-2026-${String(e0.contadorSolicitudes + 1).padStart(4, '0')}`);
  });
  it('transiciones: recibida → en_revision → tramitada son válidas', () => {
    const s = solicitudBase();
    const r = cambiarEstado(s, 'en_revision', EL, 'Central de compras');
    expect(r.estado).toBe('en_revision');
    expect(transicionesPosibles(s)).toEqual(['en_revision']);
    const t = cambiarEstado(r, 'tramitada', EL, 'Central de compras');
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
    const a = ajustarLinea(r, base.productos, { productoId: 'fansa-deroma:DER-1001', formatos: 2, motivo: 'Sin stock', el: EL, por: 'Central de compras' });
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
    expect(() => aj(3)).toThrow(/No puede superar lo solicitado por el socio: 2 cajas/);
    expect(() => aj(37)).toThrow(/superar/);
    expect(() => aj(99999999999)).toThrow(/superar/);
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
    expect(r.avisos.join(' ')).toMatch(/4,13 €.*4,33 €/);
  });
  it('repetirPedido avisa de que se añade la cantidad tramitada y no la solicitada, en cualquier artículo', () => {
    for (const id of ['fansa-deroma:DER-1001', 'coplant:COP-3003']) {
      const p = P(id);
      const carrito = anadirAlCarrito([], p, 3).carrito;
      const s0 = crearSolicitud({ carrito, productos: base.productos, proveedores: base.proveedores, versiones: {}, gardenId: 'berroa', nota: null, el: EL, por: 'M', contador: 0 });
      const en = cambiarEstado(s0, 'en_revision', EL, 'Central de compras');
      const aj = ajustarLinea(en, base.productos, { productoId: p.id, formatos: 2, motivo: 'Sin stock', el: EL, por: 'Central de compras' });
      const r = repetirPedido(aj, base.productos);
      expect(r.lineas[0]).toMatchObject({ productoId: p.id, formatos: 2 });
      expect(r.avisos).toContain(`${p.nombre}: se añade la cantidad tramitada (2), no la solicitada (3).`);
      // sin ajuste no hay aviso de cantidad
      expect(repetirPedido(s0, base.productos).avisos.join(' ')).not.toMatch(/cantidad tramitada/);
    }
  });
  it('repetirPedido no contradice el recorte por disponible con el aviso de cantidad tramitada', () => {
    const c = P('coplant:COP-3003');
    const carrito = anadirAlCarrito([], c, 6).carrito;
    const s0 = crearSolicitud({ carrito, productos: base.productos, proveedores: base.proveedores, versiones: {}, gardenId: 'berroa', nota: null, el: EL, por: 'M', contador: 0 });
    const aj = ajustarLinea(cambiarEstado(s0, 'en_revision', EL, 'Central de compras'), base.productos, { productoId: c.id, formatos: 4, motivo: 'Sin stock', el: EL, por: 'Central de compras' });
    const reducido = { ...base.productos, [c.id]: { ...c, disponible: { ...c.disponible!, cantidad: 2 } } };
    const r = repetirPedido(aj, reducido);
    expect(r.lineas[0]).toMatchObject({ productoId: c.id, formatos: 2 });
    expect(r.avisos.join(' ')).toMatch(/4 → 2 formatos/);
    expect(r.avisos.join(' ')).not.toMatch(/cantidad tramitada/);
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
    const en = cambiarEstado(s, 'en_revision', EL, 'Central de compras');
    const aj = ajustarLinea(en, base.productos, { productoId: 'fansa-deroma:DER-1001', formatos: 1, motivo: 'Sin stock', el: EL, por: 'Central de compras' });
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

describe('un proveedor sin mercancía servida no aporta porte', () => {
  const EL2 = '2026-12-06T10:00:00.000Z';
  const FANSA = 'fansa-deroma:DER-1001'; // porte conocido
  const FIS = 'fiskars-gerber:FIS-2001'; // porte pendiente

  function mixta(): Solicitud {
    const carrito = anadirAlCarrito(anadirAlCarrito([], P(FANSA), 1).carrito, P(FIS), 1).carrito;
    const s = crearSolicitud({ carrito, productos: base.productos, proveedores: base.proveedores, versiones: {}, gardenId: 'berroa', nota: null, el: EL, por: 'Berroa Garden', contador: 0 });
    return cambiarEstado(s, 'en_revision', EL, 'Central de compras');
  }
  const a0 = (s: Solicitud, id: string) => ajustarLinea(s, base.productos, { productoId: id, formatos: 0, motivo: 'Sin existencias', el: EL2, por: 'Central de compras' });

  it('la línea congela el tipo de formato', () => {
    expect(mixta().bloques[0]!.lineas[0]!.formatoTipo).toBe(P(FANSA).formato.tipo);
  });

  it('(1) proveedor de porte conocido a 0: no aplica, no suma porte ni pide mínimo', () => {
    const antes = mixta();
    expect(estadoPorte(antes.bloques[0]!)).toBe('importe');
    const s = a0(antes, FANSA);
    const b = s.bloques.find((x) => x.proveedorId === 'fansa-deroma')!;
    expect(bloqueSinMercancia(b)).toBe(true);
    expect(estadoPorte(b)).toBe('no_aplica');
    expect(porteBloque(b)).toBe(0);
    expect(pedidoMinimoAplicable(s, b)).toBeNull();
    expect(faltaParaMinimoBloque(b)).toBe(0);
    expect(lineaNoServida(b.lineas[0]!)).toBe(true);
    // La línea y su motivo siguen ahí.
    expect(b.lineas[0]!.ajuste?.motivo).toBe('Sin existencias');
  });

  it('(2) proveedor de porte pendiente a 0: deja de contar como pendiente', () => {
    const antes = mixta();
    expect(portesPendientesSolicitud(antes)).toBe(1);
    const s = a0(antes, FIS);
    expect(estadoPorte(s.bloques.find((x) => x.proveedorId === 'fiskars-gerber')!)).toBe('no_aplica');
    expect(portesPendientesSolicitud(s)).toBe(0);
    expect(resumenSolicitud(s).portesPendientes).toBe(0);
  });

  it('resumen: con el de porte conocido a 0 y el pendiente servido, portes 0 y 1 pendiente', () => {
    const s = a0(mixta(), FANSA);
    const r = resumenSolicitud(s);
    expect(r.portes).toBe(0);
    expect(r.portesPendientes).toBe(1);
    expect(r.total).toBe(r.mercancia);
    expect(r.total).toBe(totalSolicitud(s));
  });

  it('(3) bloque de dos líneas con una a 0: el porte se mantiene', () => {
    const carrito = anadirAlCarrito(anadirAlCarrito([], P(FANSA), 1).carrito, P('fansa-deroma:DER-1002'), 1).carrito;
    const s0 = cambiarEstado(
      crearSolicitud({ carrito, productos: base.productos, proveedores: base.proveedores, versiones: {}, gardenId: 'berroa', nota: null, el: EL, por: 'M', contador: 0 }),
      'en_revision',
      EL,
      'L',
    );
    expect(dejariaBloqueSinMercancia(s0, FANSA)).toBe(false);
    const s = a0(s0, FANSA);
    const b = s.bloques[0]!;
    expect(bloqueSinMercancia(b)).toBe(false);
    expect(estadoPorte(b)).toBe('importe');
    expect(porteBloque(b)).toBe(4500);
    expect(dejariaBloqueSinMercancia(s, 'fansa-deroma:DER-1002')).toBe(true);
  });

  it('gratisDesde: al bajar del umbral el porte reaparece', () => {
    const s = mixta();
    const b0 = s.bloques[0]!;
    const sub = subtotalBloque(b0);
    const gratis = { ...b0, porte: { tipo: 'conocido' as const, importe: 4500, gratisDesde: sub } };
    expect(estadoPorte(gratis)).toBe('gratis');
    expect(porteBloque(gratis)).toBe(0);
    const menos = { ...gratis, porte: { ...gratis.porte, gratisDesde: sub + 1 } };
    expect(estadoPorte(menos)).toBe('importe');
    expect(porteBloque(menos)).toBe(4500);
  });

  it('dejariaBloqueSinMercancia no avisa de una línea ajena', () => {
    expect(dejariaBloqueSinMercancia(mixta(), 'otro:x')).toBe(false);
  });
});

describe('porte pendiente: confirmar y tramitar', () => {
  const FANSA = 'fansa-deroma:DER-1001'; // porte conocido
  const FIS = 'fiskars-gerber:FIS-2001'; // porte pendiente
  const COP = 'coplant:COP-3001'; // porte pendiente
  const EL3 = '2026-12-07T10:00:00.000Z';
  const NOM = (id: string) => base.proveedores[id]!.nombre;

  function cesta(ids: string[], estado: 'recibida' | 'en_revision' | 'tramitada' = 'en_revision'): Solicitud {
    const carrito = ids.reduce((c, id) => anadirAlCarrito(c, P(id), 1).carrito, [] as ReturnType<typeof anadirAlCarrito>['carrito']);
    let s = crearSolicitud({ carrito, productos: base.productos, proveedores: base.proveedores, versiones: {}, gardenId: 'berroa', nota: null, el: EL, por: 'Berroa Garden', contador: 0 });
    if (estado !== 'recibida') s = cambiarEstado(s, 'en_revision', EL, 'Central de compras');
    if (estado === 'tramitada') s = cambiarEstado(s, 'tramitada', EL, 'Central de compras');
    return s;
  }
  const conf = (s: Solicitud, proveedorId: string, importe: number) => confirmarPorte(s, { proveedorId, importe, el: EL3, por: 'Central de compras' });

  it('(1) confirmar en revisión: el porte pasa a confirmado, suma al total y deja un evento', () => {
    const s0 = cesta([FIS]);
    expect(estadoPorte(s0.bloques[0]!)).toBe('pendiente');
    expect(etiquetaTotal(resumenSolicitud(s0))).toBe('Importe parcial sin IVA');
    const s = conf(s0, 'fiskars-gerber', 3500);
    const b = s.bloques[0]!;
    expect(b.porteConfirmado).toEqual({ importe: 3500, por: 'Central de compras', el: EL3 });
    expect(b.porte).toEqual({ tipo: 'pendiente' }); // la condición congelada no se toca
    expect(estadoPorte(b)).toBe('confirmado');
    expect(porteBloque(b)).toBe(3500);
    expect(proveedoresConPortePendiente(s)).toEqual([]);
    expect(resumenSolicitud(s)).toMatchObject({ portes: 3500, portesPendientes: 0, total: subtotalBloque(b) + 3500 });
    expect(etiquetaTotal(resumenSolicitud(s))).toBe('Total sin IVA');
    expect(s.estado).toBe('en_revision');
    expect(s.eventos.at(-1)).toMatchObject({ tipo: 'porte', por: 'Central de compras', texto: `Porte de ${NOM('fiskars-gerber')} confirmado: 35,00 €` });
  });

  it('(2) tramitar con el porte pendiente: «Tramitada · porte de X pendiente»; se confirma después y el rótulo desaparece', () => {
    const s0 = cesta([FIS], 'tramitada');
    expect(textoEstadoSolicitud(s0)).toBe(`Tramitada · porte de ${NOM('fiskars-gerber')} pendiente`);
    expect(puedeConfirmarPorte(s0, 'fiskars-gerber')).toBe(true);
    const s = conf(s0, 'fiskars-gerber', 2500);
    expect(s.estado).toBe('tramitada');
    expect(textoEstadoSolicitud(s)).toBe('Tramitada');
    expect(totalSolicitud(s)).toBe(subtotalBloque(s.bloques[0]!) + 2500);
  });

  it('el rótulo de pendiente acompaña a cualquier estado, también «En revisión» y «Recibida»', () => {
    expect(textoEstadoSolicitud(cesta([FIS], 'en_revision'))).toBe(`En revisión · porte de ${NOM('fiskars-gerber')} pendiente`);
    expect(textoEstadoSolicitud(cesta([FIS], 'recibida'))).toBe(`Recibida · porte de ${NOM('fiskars-gerber')} pendiente`);
    expect(textoEstadoSolicitud(cesta([FANSA]))).toBe('En revisión');
  });

  it('(3) dos portes pendientes y uno confirmado: sigue parcial con 1', () => {
    const s0 = cesta([FANSA, FIS, COP]);
    expect(textoEstadoSolicitud(s0)).toBe('En revisión · 2 portes pendientes');
    expect(resumenSolicitud(s0).portesPendientes).toBe(2);
    const s = conf(s0, 'coplant', 3500);
    expect(proveedoresConPortePendiente(s)).toEqual([NOM('fiskars-gerber')]);
    expect(textoEstadoSolicitud(s)).toBe(`En revisión · porte de ${NOM('fiskars-gerber')} pendiente`);
    const r = resumenSolicitud(s);
    expect(r.portesPendientes).toBe(1);
    expect(etiquetaTotal(r)).toBe('Importe parcial sin IVA');
    expect(r.total).toBe(r.mercancia + r.portes);
    expect(r.portes).toBe(porteBloque(s.bloques.find((b) => b.proveedorId === 'fansa-deroma')!)! + 3500);
  });

  it('confirmarPorte rechaza una solicitud recibida, un importe negativo, con decimales, fuera de rango o no numérico', () => {
    expect(() => conf(cesta([FIS], 'recibida'), 'fiskars-gerber', 3500)).toThrow(/revisión o tramitada/);
    const s = cesta([FIS]);
    for (const mal of [-1, 35.5, 0.001, NaN, Infinity, IMPORTE_MAXIMO_CENT + 1, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => conf(s, 'fiskars-gerber', mal)).toThrow();
    }
    expect(conf(s, 'fiskars-gerber', 0).bloques[0]!.porteConfirmado?.importe).toBe(0);
    expect(conf(s, 'fiskars-gerber', IMPORTE_MAXIMO_CENT).bloques[0]!.porteConfirmado?.importe).toBe(IMPORTE_MAXIMO_CENT);
  });

  it('confirmarPorte rechaza un bloque sin mercancía, un porte ya confirmado, uno conocido y un proveedor ajeno', () => {
    const sinMercancia = ajustarLinea(cesta([FIS]), base.productos, { productoId: FIS, formatos: 0, motivo: 'Sin existencias', el: EL3, por: 'Central de compras' });
    expect(puedeConfirmarPorte(sinMercancia, 'fiskars-gerber')).toBe(false);
    expect(() => conf(sinMercancia, 'fiskars-gerber', 3500)).toThrow(/sin mercancía|mercancía servida/);
    const hecha = conf(cesta([FIS]), 'fiskars-gerber', 3500);
    expect(() => conf(hecha, 'fiskars-gerber', 4000)).toThrow(/ya está confirmado/);
    expect(hecha.bloques[0]!.porteConfirmado?.importe).toBe(3500);
    expect(() => conf(cesta([FANSA, FIS]), 'fansa-deroma', 3500)).toThrow(/no está pendiente/);
    expect(() => conf(cesta([FIS]), 'otro', 3500)).toThrow(/no está en la solicitud/);
  });

  it('un porte confirmado no sobrevive a dejar el bloque sin mercancía', () => {
    const s = ajustarLinea(conf(cesta([FIS, COP]), 'fiskars-gerber', 3500), base.productos, { productoId: FIS, formatos: 0, motivo: 'Sin existencias', el: EL3, por: 'Central de compras' });
    expect(estadoPorte(s.bloques[0]!)).toBe('no_aplica');
    expect(resumenSolicitud(s).portes).toBe(0);
  });

  it('resumenTramitacion: líneas, ajustadas, no servidas, porte pendiente e importe parcial', () => {
    const s = ajustarLinea(cesta([FANSA, COP]), base.productos, { productoId: FANSA, formatos: 0, motivo: 'Sin existencias', el: EL3, por: 'Central de compras' });
    const r = resumenTramitacion(s);
    expect(r).toMatchObject({ lineas: 2, servidas: 1, ajustadas: 1, noServidas: 1, sinMercancia: false, portesPendientes: [NOM('coplant')] });
    expect(r.importes.total).toBe(totalSolicitud(s));
    expect(r.importes.total).toBe(subtotalBloque(s.bloques.find((b) => b.proveedorId === 'coplant')!));
    expect(etiquetaTotal(r.importes)).toBe('Importe parcial sin IVA');
  });

  it('resumenTramitacion con todas las líneas a 0: se puede tramitar y el resumen dice que no hay mercancía', () => {
    const s = ajustarLinea(cesta([FANSA]), base.productos, { productoId: FANSA, formatos: 0, motivo: 'Sin existencias', el: EL3, por: 'Central de compras' });
    const r = resumenTramitacion(s);
    expect(r).toMatchObject({ servidas: 0, noServidas: 1, sinMercancia: true, portesPendientes: [] });
    expect(r.importes.total).toBe(0);
    expect(cambiarEstado(s, 'tramitada', EL3, 'Central de compras').estado).toBe('tramitada');
  });
});

describe('ajuste de Central: cantidad entera entre 0 y lo solicitado', () => {
  const linea = { formatosSolicitados: 3, formatoTipo: 'caja' as const };
  it('cantidadAjusteDesdeTexto acepta enteros de 0 a lo solicitado', () => {
    expect(cantidadAjusteDesdeTexto('0', linea)).toBe(0);
    expect(cantidadAjusteDesdeTexto(' 2 ', linea)).toBe(2);
    expect(cantidadAjusteDesdeTexto('3', linea)).toBe(3);
  });
  it('rechaza vacío, texto, signos, decimales y mezclas (el vacío no es 0)', () => {
    for (const mal of ['', '  ', 'abc', '-1', '+1', '1,5', '1.5', '2a', '1e1', '２', '0x2', '1 2']) {
      expect(() => cantidadAjusteDesdeTexto(mal, linea), mal).toThrow();
    }
  });
  it('rechaza por encima de lo solicitado con el plural del formato, y números enormes', () => {
    expect(() => cantidadAjusteDesdeTexto('4', linea)).toThrow('No puede superar lo solicitado por el socio: 3 cajas');
    expect(() => cantidadAjusteDesdeTexto('2', { formatosSolicitados: 1, formatoTipo: 'caja' })).toThrow('lo solicitado por el socio: 1 caja');
    expect(() => cantidadAjusteDesdeTexto('99999999999', linea)).toThrow();
  });
  it('ajustarLinea lanza si se sube por encima de lo solicitado', () => {
    const s = cambiarEstado(solicitudBase(), 'en_revision', EL, 'L');
    const id = 'fansa-deroma:DER-1001';
    expect(() => ajustarLinea(s, base.productos, { productoId: id, formatos: 4, motivo: 'm', el: EL, por: 'L' })).toThrow(/No puede superar lo solicitado/);
    expect(() => ajustarLinea(s, base.productos, { productoId: id, formatos: 99999999999, motivo: 'm', el: EL, por: 'L' })).toThrow(/superar/);
  });
});

describe('rótulos de estado, cierre y aviso de disponible', () => {
  const FIS = 'fiskars-gerber:FIS-2001';
  const FANSA = 'fansa-deroma:DER-1001';
  const hacer = (ids: string[], tramitar: boolean) => {
    const carrito = ids.reduce((c, id) => anadirAlCarrito(c, P(id), 1).carrito, [] as ReturnType<typeof anadirAlCarrito>['carrito']);
    const s = cambiarEstado(crearSolicitud({ carrito, productos: base.productos, proveedores: base.proveedores, versiones: {}, gardenId: 'berroa', nota: null, el: EL, por: 'M', contador: 0 }), 'en_revision', EL, 'L');
    return tramitar ? cambiarEstado(s, 'tramitada', EL, 'L') : s;
  };
  it('chapaCierreSolicitud: «Solicitud cerrada» solo tramitada y sin portes pendientes', () => {
    expect(chapaCierreSolicitud(hacer([FANSA], false))).toBeNull();
    expect(chapaCierreSolicitud(hacer([FANSA], true))).toEqual({ texto: 'Solicitud cerrada', cerrada: true });
    const pend = hacer([FIS], true);
    expect(chapaCierreSolicitud(pend)).toEqual({ texto: 'Tramitada · falta confirmar el porte', cerrada: false });
    const conf = confirmarPorte(pend, { proveedorId: 'fiskars-gerber', importe: 100, el: EL, por: 'L' });
    expect(chapaCierreSolicitud(conf)?.cerrada).toBe(true);
    expect(chapaCierreSolicitud(hacer([FIS, 'coplant:COP-3001'], true))?.texto).toMatch(/faltan por confirmar los portes/);
  });
  it('textoEstadoSolicitud sale de las partes y no las duplica', () => {
    const s = hacer([FIS], true);
    const p = partesEstadoSolicitud(s);
    expect(textoEstadoSolicitud(s)).toBe(`${p.estado} · ${p.porte}`);
    expect(p.porte).toBe(`porte de ${base.proveedores['fiskars-gerber']!.nombre} pendiente`);
  });
  it('mostrarAvisoDisponible: solo sin tramitar y con la línea servida', () => {
    expect(mostrarAvisoDisponible({ estado: 'en_revision' }, { formatosActuales: 1 })).toBe(true);
    expect(mostrarAvisoDisponible({ estado: 'recibida' }, { formatosActuales: 2 })).toBe(true);
    expect(mostrarAvisoDisponible({ estado: 'tramitada' }, { formatosActuales: 1 })).toBe(false);
    expect(mostrarAvisoDisponible({ estado: 'en_revision' }, { formatosActuales: 0 })).toBe(false);
  });
});

describe('línea ajustada: su cantidad actual difiere de la solicitada', () => {
  const aj = (s: Solicitud, formatos: number, motivo: string) =>
    ajustarLinea(s, base.productos, { productoId: 'fansa-deroma:DER-1001', formatos, motivo, el: EL, por: 'Central de compras' });
  it.each([0, 1, 2])('reducir a %i cuenta como ajustada; restaurar a lo pedido deja de contar y conserva el historial', (reducida) => {
    const s0 = cambiarEstado(solicitudBase(), 'en_revision', EL, 'Central de compras');
    const pedida = s0.bloques[0]!.lineas[0]!.formatosSolicitados;
    const reducidaS = aj(s0, reducida, 'Sin stock');
    expect(lineaAjustada(reducidaS.bloques[0]!.lineas[0]!)).toBe(true);
    expect(lineasAjustadas(reducidaS)).toBe(1);
    expect(resumenTramitacion(reducidaS).ajustadas).toBe(1);
    const restaurada = aj(reducidaS, pedida, 'Vuelve el stock');
    expect(lineaAjustada(restaurada.bloques[0]!.lineas[0]!)).toBe(false);
    expect(lineasAjustadas(restaurada)).toBe(0);
    expect(resumenTramitacion(restaurada).ajustadas).toBe(0);
    expect(restaurada.eventos.filter((e) => e.tipo === 'ajuste')).toHaveLength(2);
  });
});
