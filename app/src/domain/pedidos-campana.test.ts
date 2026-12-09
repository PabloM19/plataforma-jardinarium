import { CAMPANAS } from '../data/campanas';
import { pedidosCampanaHistoricos } from '../data/escenario-demo';
import { estadoMinimo } from './fixtures';
import { filtrarPropuestas, opcionesFiltro, textoAlcanceDemo } from './campanas';
import {
  claveLineaCampana,
  crearPedidoCampana,
  importeLineas,
  lineasAConfirmar,
  lineasDeSeleccion,
  numeroPedidoCampana,
  pedidosCampanaDeGarden,
  resumenPedidosCampana,
} from './pedidos-campana';

const cc = CAMPANAS.find((c) => c.id === 'cc-primavera-verano-2027')!;
const mesas = CAMPANAS.find((c) => c.id === 'mesas-tematicas-2027')!;
const EL = '2026-12-08T10:00:00.000Z';

describe('pedidos de campaña', () => {
  it('numera CAM-AAAA-NNNN correlativo, continuando el escenario', () => {
    expect(numeroPedidoCampana(EL, 3)).toBe('CAM-2026-0003');
    const e0 = estadoMinimo();
    expect(e0.pedidosCampana.map((p) => p.numero)).toEqual(['CAM-2026-0001', 'CAM-2026-0002']);
    const r = crearPedidoCampana(e0, { gardenId: 'berroa', campanaId: cc.id, el: EL, lineas: [{ propuestaId: 'FEB 02', formato: '1 CC', cantidad: 1 }] });
    expect(r.pedido.numero).toBe('CAM-2026-0003');
    expect(r.estado.pedidosCampana).toHaveLength(3);
  });

  it('el importe suma solo las líneas con precio y cuenta las que quedan a confirmar', () => {
    const sel = {
      [claveLineaCampana('FEB 01', '1 CC')]: 2, // 764,28 €
      [claveLineaCampana('FEB 03', '½ CC')]: 1, // a confirmar
      [claveLineaCampana('FEB 03', '1 CC')]: 3, // 424,92 €
      [claveLineaCampana('FEB 04', 'CC doble')]: 1, // a confirmar
    };
    const lineas = lineasDeSeleccion(cc, sel);
    expect(lineas.map((l) => l.propuestaId)).toEqual(['FEB 01', 'FEB 03', 'FEB 03', 'FEB 04']);
    expect(importeLineas(lineas)).toBe(2 * 76428 + 3 * 42492);
    expect(lineasAConfirmar(lineas)).toBe(2);
    const solo = lineasDeSeleccion(cc, { [claveLineaCampana('FEB 04', 'CC doble')]: 2 });
    expect(importeLineas(solo)).toBe(0);
    expect(lineasAConfirmar(solo)).toBe(1);
  });

  it('el pedido conserva el precio visto y rechaza datos que no cuadran', () => {
    const e = estadoMinimo();
    const r = crearPedidoCampana(e, { gardenId: 'berroa', campanaId: mesas.id, el: EL, lineas: [{ propuestaId: 'MESA 03', formato: 'Mesa', cantidad: 2 }, { propuestaId: 'MESA 02', formato: 'Mesa', cantidad: 1 }] });
    expect(r.pedido.lineas.map((l) => l.precio)).toEqual([21866, null]);
    const mal = (lineas: { propuestaId: string; formato: string; cantidad: number }[], campanaId = mesas.id) =>
      () => crearPedidoCampana(e, { gardenId: 'berroa', campanaId, el: EL, lineas });
    expect(mal([])).toThrow(/vacío/);
    expect(mal([{ propuestaId: 'MESA 03', formato: '1 CC', cantidad: 1 }])).toThrow(/formato/);
    expect(mal([{ propuestaId: 'MESA 03', formato: 'Mesa', cantidad: 0 }])).toThrow(/cantidad/);
    expect(mal([{ propuestaId: 'MESA 03', formato: 'Mesa', cantidad: 1 }], 'no-existe')).toThrow(/Campaña/);
  });

  it('el escenario es de un garden distinto del guion y el resumen se deriva de las líneas', () => {
    const e = estadoMinimo();
    expect(pedidosCampanaHistoricos.every((p) => p.gardenId !== 'berroa')).toBe(true);
    expect(pedidosCampanaDeGarden(e, 'berroa')).toEqual([]);
    const r = resumenPedidosCampana(e.pedidosCampana);
    expect(r.pedidos).toBe(2);
    expect(r.socios).toBe(1);
    expect(r.importe).toBe(2 * 21866 + 2 * 76428 + 2 * 95324);
    expect(r.aConfirmar).toBe(3);
  });
});

describe('filtros de campaña', () => {
  it('las opciones y el recuento salen de las propuestas; el mes solo cuenta si hay más de uno', () => {
    expect(opcionesFiltro(cc).meses).toEqual(['Febrero']);
    expect(opcionesFiltro(mesas).meses).toEqual([]);
    expect(opcionesFiltro(mesas).proveedores).toEqual(['Corma', 'Fitoralia', 'Sempreflora']);
    expect(filtrarPropuestas(cc, {})).toHaveLength(13);
    expect(filtrarPropuestas(cc, { formato: 'Palé' }).map((x) => x.id)).toEqual(['FEB 11', 'FEB 12']);
    expect(filtrarPropuestas(mesas, { proveedor: 'Fitoralia' }).map((x) => x.id)).toEqual(['MESA 04', 'MESA 04 BIS']);
    expect(filtrarPropuestas(mesas, { proveedor: 'Corma', formato: '1 CC' })).toEqual([]);
  });
  it('avisa del alcance de la demo solo si trae menos propuestas que el portal', () => {
    expect(textoAlcanceDemo(cc)).toContain('13 de las 100');
    expect(textoAlcanceDemo(mesas)).toBeNull();
  });
});
