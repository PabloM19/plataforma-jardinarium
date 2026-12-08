import { baseMinima, estadoMinimo } from './fixtures';
import {
  cambiarEstadoPedido,
  equivalenciaPortal,
  etiquetaEstadoPedido,
  fechaFiltroValida,
  historialPedido,
  numeroPedidoProveedor,
  pedidosAProveedor,
  pedidosDeGarden,
  pedidosDeSolicitud,
  reenviarPedido,
  resumenPedidos,
  transicionesPedido,
} from './pedidos-proveedor';
import { subtotalBloque } from './solicitudes';
import { sumar } from './dinero';
import type { Solicitud } from './tipos';

const base = baseMinima();
const estado = estadoMinimo();
const proveedores = base.proveedores;
const sol = (n: string) => estado.solicitudes.find((s) => s.numero === n)!;

describe('pedidos a proveedores (derivados de las solicitudes tramitadas)', () => {
  it('el número sale del de la solicitud y de la posición del bloque', () => {
    const s = sol('SOL-2026-0002');
    expect(numeroPedidoProveedor(s, s.bloques[0]!.proveedorId)).toBe('PED-2026-0002-1');
    expect(numeroPedidoProveedor(s, s.bloques[1]!.proveedorId)).toBe('PED-2026-0002-2');
    expect(() => numeroPedidoProveedor(s, 'inexistente')).toThrow(/no tiene bloque/);
  });

  it('una solicitud de un bloque da 1 pedido, una de dos da 2, una sin tramitar ninguno y un bloque a 0 ninguno', () => {
    expect(pedidosDeSolicitud(sol('SOL-2026-0001'), estado.seguimientoPedidos, proveedores)).toHaveLength(1);
    expect(pedidosDeSolicitud(sol('SOL-2026-0002'), estado.seguimientoPedidos, proveedores)).toHaveLength(2);
    expect(pedidosDeSolicitud(sol('SOL-2026-0003'), estado.seguimientoPedidos, proveedores)).toEqual([]);
    expect(pedidosDeSolicitud(sol('SOL-2026-0004'), estado.seguimientoPedidos, proveedores)).toEqual([]);
    const a0: Solicitud = {
      ...sol('SOL-2026-0002'),
      bloques: sol('SOL-2026-0002').bloques.map((b, i) => (i === 0 ? { ...b, lineas: b.lineas.map((l) => ({ ...l, formatosActuales: 0 })) } : b)),
    };
    const pedidos = pedidosDeSolicitud(a0, {}, proveedores);
    expect(pedidos).toHaveLength(1);
    // La numeración conserva la posición del bloque: el bloque 2 sigue siendo «-2».
    expect(pedidos[0]!.numero).toBe('PED-2026-0002-2');
  });

  it('un pedido solo lleva las líneas servidas y su mercancía es el subtotal del bloque', () => {
    const s = sol('SOL-2026-0001');
    const parcial: Solicitud = { ...s, bloques: [{ ...s.bloques[0]!, lineas: s.bloques[0]!.lineas.map((l, i) => (i === 0 ? { ...l, formatosActuales: 0 } : l)) }] };
    const [p] = pedidosDeSolicitud(parcial, {}, proveedores);
    expect(p!.lineas).toHaveLength(s.bloques[0]!.lineas.length - 1);
    expect(p!.mercancia).toBe(subtotalBloque(parcial.bloques[0]!));
  });

  it('el seguimiento de partida: 0001 servido; 0002 un bloque servido y otro confirmado; 0005 enviado', () => {
    const estados = (n: string) => pedidosDeSolicitud(sol(n), estado.seguimientoPedidos, proveedores).map((p) => p.estado).sort();
    expect(estados('SOL-2026-0001')).toEqual(['servido']);
    expect(estados('SOL-2026-0002')).toEqual(['confirmado', 'servido']);
    expect(estados('SOL-2026-0005')).toEqual(['enviado', 'enviado']);
  });

  it('el importe de todos los pedidos es la suma de los subtotales de los bloques tramitados con mercancía', () => {
    const todos = pedidosAProveedor(estado, proveedores);
    expect(todos).toHaveLength(5);
    const esperado = sumar(estado.solicitudes.filter((s) => s.estado === 'tramitada').flatMap((s) => s.bloques.map(subtotalBloque)));
    expect(resumenPedidos(todos)).toEqual({ pedidos: 5, socios: 2, importe: esperado });
  });

  it('filtra por fecha, proveedor, socio y área, y ordena del más reciente al más antiguo', () => {
    const todos = pedidosAProveedor(estado, proveedores);
    expect(todos.map((p) => p.creadoEl)).toEqual([...todos.map((p) => p.creadoEl)].sort().reverse());
    expect(pedidosAProveedor(estado, proveedores, { gardenId: 'cornella' }).map((p) => p.numero)).toEqual(['PED-2026-0001-1']);
    expect(pedidosAProveedor(estado, proveedores, { proveedorId: 'coplant' })).toHaveLength(2);
    expect(pedidosAProveedor(estado, proveedores, { area: 'deco' }).every((p) => p.proveedorId === 'fansa-deroma')).toBe(true);
    expect(pedidosAProveedor(estado, proveedores, { area: 'todas' })).toHaveLength(5);
    // Tramitadas el 13/11 y el 03/12: ambos extremos incluidos.
    expect(pedidosAProveedor(estado, proveedores, { desde: '2026-11-13', hasta: '2026-11-13' })).toHaveLength(2);
    expect(pedidosAProveedor(estado, proveedores, { desde: '2026-12-04' })).toEqual([]);
  });

  it('un garden solo lee los pedidos de sus solicitudes', () => {
    const berroa = pedidosDeGarden(estado, proveedores, 'berroa');
    expect(berroa.length).toBeGreaterThan(0);
    expect(berroa.every((p) => estado.solicitudes.find((s) => s.id === p.solicitudId)!.gardenId === 'berroa')).toBe(true);
    expect(pedidosDeGarden(estado, proveedores, 'otro')).toEqual([]);
  });

  it('cambiarEstadoPedido solo va hacia delante y lanza si el pedido no existe', () => {
    const n = 'PED-2026-0005-1';
    const e1 = cambiarEstadoPedido(estado, proveedores, n, 'confirmado', '2026-12-05T10:00:00.000Z', 'Laia');
    expect(pedidosAProveedor(e1, proveedores).find((p) => p.numero === n)!.estado).toBe('confirmado');
    const e2 = cambiarEstadoPedido(e1, proveedores, n, 'servido', '2026-12-06T10:00:00.000Z', 'Laia');
    expect(pedidosAProveedor(e2, proveedores).find((p) => p.numero === n)!.estado).toBe('servido');
    expect(() => cambiarEstadoPedido(e2, proveedores, n, 'enviado', 'x', 'Laia')).toThrow(/Transición/);
    expect(() => cambiarEstadoPedido(e1, proveedores, n, 'confirmado', 'x', 'Laia')).toThrow(/Transición/);
    expect(() => cambiarEstadoPedido(estado, proveedores, 'PED-9999-0001-1', 'servido', 'x', 'Laia')).toThrow(/no encontrado/);
    // El de una solicitud sin tramitar no existe.
    expect(() => cambiarEstadoPedido(estado, proveedores, 'PED-2026-0003-1', 'servido', 'x', 'Laia')).toThrow(/no encontrado/);
    // El estado original no se muta.
    expect(estado.seguimientoPedidos[n]).toBeUndefined();
  });

  it('reenviarPedido anota un evento sin cambiar el estado y lanza si el pedido no existe', () => {
    const n = 'PED-2026-0002-2';
    const antes = pedidosAProveedor(estado, proveedores).find((p) => p.numero === n)!;
    const e = reenviarPedido(estado, proveedores, n, '2026-12-05T10:00:00.000Z', 'Laia');
    const despues = pedidosAProveedor(e, proveedores).find((p) => p.numero === n)!;
    expect(despues.estado).toBe(antes.estado);
    expect(despues.eventos).toHaveLength(antes.eventos.length + 1);
    expect(despues.eventos.at(-1)).toMatchObject({ tipo: 'reenvio', por: 'Laia' });
    expect(() => reenviarPedido(estado, proveedores, 'PED-0-0', 'x', 'Laia')).toThrow(/no encontrado/);
  });

  it('el historial empieza por el envío al proveedor en la fecha de tramitación', () => {
    const p = pedidosAProveedor(estado, proveedores).find((x) => x.numero === 'PED-2026-0005-1')!;
    const h = historialPedido(p);
    expect(h[0]).toMatchObject({ tipo: 'estado', estado: 'enviado', el: p.creadoEl });
    expect(h).toHaveLength(p.eventos.length + 1);
  });

  it('etiquetas, equivalencias y transiciones', () => {
    expect(etiquetaEstadoPedido('enviado')).toBe('Enviado al proveedor');
    expect(etiquetaEstadoPedido('confirmado')).toBe('Confirmado por el proveedor');
    expect(equivalenciaPortal('confirmado')).toBe('Procesando');
    expect(equivalenciaPortal('servido')).toBe('Completado');
    expect(transicionesPedido('enviado')).toEqual(['confirmado', 'servido']);
    expect(transicionesPedido('servido')).toEqual([]);
  });

  it('fechaFiltroValida acepta solo fechas reales AAAA-MM-DD', () => {
    expect(fechaFiltroValida('2026-12-10')).toBe('2026-12-10');
    for (const mala of ['2026-13-01', '2026-02-30', '10/12/2026', '', null, undefined, '2026-12-10T00:00', '<script>']) {
      expect(fechaFiltroValida(mala as string | null | undefined)).toBeUndefined();
    }
  });
});
