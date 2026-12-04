import { gardens, solicitudesHistoricas } from '../data/escenario-demo';
import { estadoMinimo, baseMinima, semilla } from './fixtures';
import { estadoInicial } from './estado-inicial';
import { contadoresCentral, pasoGuion, solicitudDeGarden, solicitudesDeGarden } from './selectores';
import { subtotalBloque, totalSolicitud } from './solicitudes';
import { sumar, totalLinea } from './dinero';

const base = baseMinima();

describe('estado inicial y selectores', () => {
  it('es determinista y coherente con el escenario (contador = histórico)', () => {
    const e = estadoMinimo();
    expect(estadoInicial(semilla)).toEqual(e);
    expect(e.solicitudes).toHaveLength(solicitudesHistoricas.length);
    expect(e.contadorSolicitudes).toBe(solicitudesHistoricas.length);
    expect(e.solicitudes.map((s) => s.numero)).toEqual(['SOL-2026-0001', 'SOL-2026-0002', 'SOL-2026-0003', 'SOL-2026-0004']);
    expect(Object.keys(e.carritos).sort()).toEqual(gardens.map((g) => g.id).sort());
    expect(Object.values(e.carritos).every((c) => c.length === 0)).toBe(true);
  });
  it('el histórico usa artículos y precios de la semilla, múltiplos enteros y totales derivados de las líneas', () => {
    for (const s of estadoMinimo().solicitudes) {
      expect(s.bloques.length).toBeGreaterThan(0);
      for (const b of s.bloques) {
        for (const l of b.lineas) {
          const p = base.productos[l.productoId]!;
          expect(p).toBeDefined();
          expect(l.precioNetoUnidad).toBe(p.precioNeto);
          expect(l.versionTarifa).toBe(1);
          expect(Number.isInteger(l.formatosActuales) && l.formatosActuales >= 1).toBe(true);
          expect(l.unidadesPorFormato).toBe(p.formato.unidades);
        }
        expect(subtotalBloque(b)).toBe(sumar(b.lineas.map((l) => totalLinea(l.precioNetoUnidad, l.unidadesPorFormato, l.formatosActuales))));
      }
      expect(Number.isInteger(totalSolicitud(s))).toBe(true);
    }
  });
  it('el histórico incluye 1 tramitada y 1 en revisión de Berroa y 1 recibida de Cornellà, con eventos coherentes', () => {
    const e = estadoMinimo();
    const b = solicitudesDeGarden(e, 'berroa');
    expect(b.map((s) => s.estado).sort()).toEqual(['en_revision', 'tramitada']);
    expect(solicitudesDeGarden(e, 'cornella').some((s) => s.estado === 'recibida')).toBe(true);
    for (const s of e.solicitudes) {
      const estados = s.eventos.filter((x) => x.tipo === 'estado').map((x) => x.estado);
      expect(estados.at(-1) ?? 'recibida').toBe(s.estado);
      expect(s.eventos[0]?.tipo).toBe('creada');
    }
  });
  it('solicitudesDeGarden(estado, "cornella") no contiene ninguna solicitud de berroa (aislamiento)', () => {
    const e = estadoMinimo();
    const c = solicitudesDeGarden(e, 'cornella');
    expect(c.length).toBeGreaterThan(0);
    expect(c.every((s) => s.gardenId === 'cornella')).toBe(true);
    const ajena = e.solicitudes.find((s) => s.gardenId === 'berroa')!;
    expect(c.some((s) => s.id === ajena.id)).toBe(false);
    expect(solicitudDeGarden(e, 'cornella', ajena.id)).toBeNull(); // igual que una inexistente
    expect(solicitudDeGarden(e, 'berroa', ajena.id)).toBe(ajena);
    expect(solicitudDeGarden(e, 'berroa', 'sol-999')).toBeNull();
  });
  it('contadoresCentral(estadoInicial()) coincide con un recuento hecho a mano del escenario', () => {
    const manual = {
      recibidas: solicitudesHistoricas.filter((s) => s.estadoFinal === 'recibida').length,
      enRevision: solicitudesHistoricas.filter((s) => s.estadoFinal === 'en_revision').length,
    };
    expect(manual).toEqual({ recibidas: 1, enRevision: 1 });
    expect(contadoresCentral(estadoMinimo())).toEqual({
      solicitudesPendientes: manual.recibidas + manual.enRevision,
      recibidas: manual.recibidas,
      lotesPorRevisar: 0,
    });
  });
  it('pasoGuion parte con los 4 pasos pendientes', () => {
    expect(pasoGuion(estadoMinimo(), 'fansa-deroma').map((p) => p.hecho)).toEqual([false, false, false, false]);
  });
});
