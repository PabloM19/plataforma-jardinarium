import { DISPONIBLES_VIVERO } from '../data/disponibles-vivero';
import { CAMPANAS } from '../data/campanas';
import { areaDeProveedor } from './areas';
import { estadoAreasCentral } from './areas-central';
import { baseMinima, estadoMinimo } from './fixtures';

const proveedores = baseMinima().proveedores;
const AHORA = '2026-12-10T12:00:00.000Z';

describe('estado por área del inicio de Central', () => {
  it('cuenta proveedores por área, campañas y pedidos de campaña', () => {
    const estado = estadoMinimo();
    const r = estadoAreasCentral(estado, proveedores, AHORA);
    const n = (a: string) => Object.values(proveedores).filter((p) => areaDeProveedor(p).id === a).length;
    expect(r.brico.proveedores).toBe(n('brico'));
    expect(r.deco.proveedores).toBe(n('deco'));
    expect(r.campanas).toEqual({ campanas: CAMPANAS.length, pedidos: estado.pedidosCampana.length });
  });
  it('la tarifa más reciente es la mayor fecha de las versiones vigentes del área, o null', () => {
    const estado = estadoMinimo();
    const r = estadoAreasCentral(estado, proveedores, AHORA);
    for (const a of [r.brico, r.deco]) {
      const fechas = Object.values(proveedores)
        .filter((p) => areaDeProveedor(p).id === a.area)
        .map((p) => estado.catalogos[p.id]?.versiones.at(-1)?.publicadaEl)
        .filter(Boolean)
        .sort();
      expect(a.tarifaMasRecienteEl).toBe(fechas.at(-1) ?? null);
    }
    expect(estadoAreasCentral({ ...estado, catalogos: {} }, proveedores, AHORA).brico.tarifaMasRecienteEl).toBeNull();
  });
  it('los viveros vencen según la fecha de cada disponible', () => {
    const hace = (d: number) => new Date(Date.UTC(2026, 11, 10 - d, 12)).toISOString();
    const fechas = Object.fromEntries(DISPONIBLES_VIVERO.map((d, i) => [d.id, hace(i === 0 ? 9 : i === 1 ? 6 : 0)]));
    const r = estadoAreasCentral({ ...estadoMinimo(), disponiblesActualizadosEl: fechas }, proveedores, AHORA);
    expect(r.planta).toEqual({ viveros: DISPONIBLES_VIVERO.length, vencenPronto: 1, fueraDePlazo: 1 });
  });
});
