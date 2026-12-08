import { HISTORICO_DEMO } from '../data/historico-demo';
import { baseMinima, estadoMinimo } from './fixtures';
import {
  actividadReciente,
  comprasPorSocio,
  distribucionActividad,
  evolucionMensual,
  importePorProveedor,
  indicadores,
  pedidosDelCuadro,
  resumenPorCampana,
} from './cuadro-mando';
import { sumar } from './dinero';
import { pedidosCampanaCentral, resumenPedidosCampana } from './pedidos-campana';
import { pedidosAProveedor, resumenPedidos } from './pedidos-proveedor';

const proveedores = baseMinima().proveedores;
const estado = { ...estadoMinimo(), disponiblesActualizadosEl: { coplant: '2026-12-04T12:00:00.000Z' } };

describe('cuadro de mando', () => {
  it('los indicadores coinciden con los resúmenes de las pantallas de pedidos', () => {
    const i = indicadores(estado, proveedores);
    expect(i.proveedores).toEqual(resumenPedidos(pedidosAProveedor(estado, proveedores)));
    expect(i.campanas).toEqual(resumenPedidosCampana(pedidosCampanaCentral(estado)));
    expect(i.proveedores.pedidos).toBeGreaterThan(0);
  });
  it('la distribución por actividad, las compras por socio, por proveedor y el mes a mes suman el mismo total', () => {
    const pedidos = pedidosDelCuadro(estado, proveedores);
    const total = resumenPedidos(pedidos).importe;
    expect(sumar(distribucionActividad(pedidos).map((a) => a.importe))).toBe(total);
    expect(sumar(comprasPorSocio(pedidos).map((s) => s.importe))).toBe(total);
    expect(sumar(importePorProveedor(pedidos).map((p) => p.importe))).toBe(total);
    expect(sumar(evolucionMensual(pedidos).filter((m) => !m.historico).map((m) => m.total))).toBe(total);
  });
  it('el histórico de demo va delante, solo de meses anteriores, y no entra en los indicadores', () => {
    const meses = evolucionMensual(pedidosDelCuadro(estado, proveedores));
    const reales = meses.filter((m) => !m.historico);
    expect(reales.length).toBeGreaterThan(0);
    expect(meses.filter((m) => m.historico)).toHaveLength(HISTORICO_DEMO.length);
    expect(meses.map((m) => m.mes)).toEqual([...meses.map((m) => m.mes)].sort());
    expect(evolucionMensual([]).every((m) => m.historico)).toBe(true);
  });
  it('las campañas suman los pedidos de campaña y la actividad llega ordenada y acotada', () => {
    const filas = resumenPorCampana(estado);
    expect(sumar(filas.map((f) => f.pedidos))).toBe(estado.pedidosCampana.length);
    expect(sumar(filas.map((f) => f.importe))).toBe(resumenPedidosCampana(estado.pedidosCampana).importe);
    const act = actividadReciente(estado, proveedores, 5);
    expect(act).toHaveLength(5);
    expect(act.map((e) => e.el)).toEqual([...act.map((e) => e.el)].sort().reverse());
  });
});
