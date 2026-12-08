import { gardens, porteConfirmadoDemo, solicitudesHistoricas } from '../data/escenario-demo';
import { estadoMinimo, baseMinima, semilla } from './fixtures';
import { estadoInicial } from './estado-inicial';
import { contadoresCentral, pasoGuion, recuentoPorEstado, solicitudDeGarden, solicitudesCentral, solicitudesDeGarden, ultimaNota } from './selectores';
import { lineasAjustadas, porteBloque, proveedoresConPortePendiente, subtotalBloque, textoEstadoSolicitud, totalSolicitud } from './solicitudes';
import { aCentimos, sumar, totalLinea } from './dinero';

const base = baseMinima();

describe('estado inicial y selectores', () => {
  it('es determinista y coherente con el escenario (contador = histórico)', () => {
    const e = estadoMinimo();
    expect(estadoInicial(semilla)).toEqual(e);
    expect(e.solicitudes).toHaveLength(solicitudesHistoricas.length);
    expect(e.contadorSolicitudes).toBe(solicitudesHistoricas.length);
    expect(e.solicitudes.map((s) => s.numero)).toEqual(['SOL-2026-0001', 'SOL-2026-0002', 'SOL-2026-0003', 'SOL-2026-0004', 'SOL-2026-0005']);
    expect(Object.keys(e.carritos).sort()).toEqual(gardens.map((g) => g.id).sort());
    expect(Object.values(e.carritos).every((c) => c.length === 0)).toBe(true);
    expect(Object.keys(e.borradoresEscaner).sort()).toEqual(gardens.map((g) => g.id).sort());
    expect(Object.values(e.borradoresEscaner).every((b) => b.length === 0)).toBe(true);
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
          expect(l.formatoTipo).toBe(p.formato.tipo);
        }
        expect(subtotalBloque(b)).toBe(sumar(b.lineas.map((l) => totalLinea(l.precioNetoUnidad, l.unidadesPorFormato, l.formatosActuales))));
      }
      expect(Number.isInteger(totalSolicitud(s))).toBe(true);
    }
  });
  it('el histórico incluye 2 tramitadas y 1 en revisión de Berroa y 1 recibida de Cornellà, con eventos coherentes', () => {
    const e = estadoMinimo();
    const b = solicitudesDeGarden(e, 'berroa');
    expect(b.map((s) => s.estado).sort()).toEqual(['en_revision', 'tramitada', 'tramitada']);
    expect(solicitudesDeGarden(e, 'cornella').some((s) => s.estado === 'recibida')).toBe(true);
    for (const s of e.solicitudes) {
      const estados = s.eventos.filter((x) => x.tipo === 'estado').map((x) => x.estado);
      expect(estados.at(-1) ?? 'recibida').toBe(s.estado);
      expect(s.eventos[0]?.tipo).toBe('creada');
    }
  });
  it('una histórica tramitada lleva un ajuste de Central con motivo y una nota, y su total refleja el ajuste', () => {
    const e = estadoMinimo();
    const s = e.solicitudes.find((x) => x.numero === 'SOL-2026-0002')!;
    const ajustadas = s.bloques.flatMap((b) => b.lineas).filter((l) => l.ajuste);
    expect(ajustadas).toHaveLength(1);
    const l = ajustadas[0]!;
    expect(l.formatosSolicitados).toBeGreaterThan(l.formatosActuales);
    expect(l.ajuste?.motivo.length).toBeGreaterThan(10);
    expect(s.eventos.map((x) => x.tipo)).toEqual(['creada', 'estado', 'ajuste', 'nota', 'porte', 'estado']);
    expect(ultimaNota(s)?.texto).toBeTruthy();
    // El total sale de las cantidades ACTUALES, no de las solicitadas.
    expect(subtotalBloque(s.bloques.find((b) => b.lineas.includes(l))!)).toBe(
      sumar(s.bloques.find((b) => b.lineas.includes(l))!.lineas.map((x) => totalLinea(x.precioNetoUnidad, x.unidadesPorFormato, x.formatosActuales))),
    );
    // Solo esa solicitud trae ajuste: el resto del escenario no cambia.
    expect(e.solicitudes.filter((x) => lineasAjustadas(x) > 0).map((x) => x.numero)).toEqual(['SOL-2026-0002']);
  });
  it('el histórico confirma el porte de las tramitadas 0001 y 0002 y deja la 0005 con el porte de COPLANT pendiente', () => {
    const e = estadoMinimo();
    const por = (n: string) => e.solicitudes.find((x) => x.numero === n)!;
    for (const n of ['SOL-2026-0001', 'SOL-2026-0002']) {
      const s = por(n);
      expect(s.estado).toBe('tramitada');
      expect(proveedoresConPortePendiente(s)).toEqual([]);
      expect(textoEstadoSolicitud(s)).toBe('Tramitada');
      const confirmados = s.bloques.filter((b) => b.porteConfirmado);
      expect(confirmados).toHaveLength(1);
      expect(porteBloque(confirmados[0]!)).toBe(aCentimos(porteConfirmadoDemo[confirmados[0]!.proveedorId]!));
      expect(s.eventos.some((x) => x.tipo === 'porte')).toBe(true);
    }
    const s5 = por('SOL-2026-0005');
    expect(proveedoresConPortePendiente(s5)).toEqual(['COPLANT']);
    expect(textoEstadoSolicitud(s5)).toBe('Tramitada · porte de COPLANT pendiente');
    // El resto del escenario no ha cambiado de estado ni de porte: solo 0001 y 0002 traen un porte confirmado.
    expect(e.solicitudes.filter((x) => x.bloques.some((b) => b.porteConfirmado)).map((x) => x.numero)).toEqual(['SOL-2026-0001', 'SOL-2026-0002']);
  });
  it('solicitudesCentral filtra por estado y garden y ordena la más reciente primero; el recuento por estado cuadra', () => {
    const e = estadoMinimo();
    const todas = solicitudesCentral(e);
    expect(todas).toHaveLength(e.solicitudes.length);
    expect(todas.map((s) => s.creadaEl)).toEqual([...todas.map((s) => s.creadaEl)].sort().reverse());
    expect(solicitudesCentral(e, { estado: 'recibida' }).every((s) => s.estado === 'recibida')).toBe(true);
    expect(solicitudesCentral(e, { gardenId: 'cornella' }).every((s) => s.gardenId === 'cornella')).toBe(true);
    expect(solicitudesCentral(e, { estado: 'tramitada', gardenId: 'berroa' }).map((s) => s.numero)).toEqual(['SOL-2026-0005', 'SOL-2026-0002']);
    expect(solicitudesCentral(e, { estado: 'todas', gardenId: 'todos' })).toHaveLength(todas.length);
    const r = recuentoPorEstado(e);
    expect(r.recibida + r.en_revision + r.tramitada).toBe(todas.length);
    for (const est of ['recibida', 'en_revision', 'tramitada'] as const) expect(solicitudesCentral(e, { estado: est })).toHaveLength(r[est]);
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
  it('inicializa carritosActualizadosEl vacío y el seguimiento que fija el escenario', () => {
    const e = estadoMinimo();
    expect(e.carritosActualizadosEl).toEqual({});
    expect(Object.keys(e.seguimientoPedidos).sort()).toEqual(['PED-2026-0001-1', 'PED-2026-0002-1', 'PED-2026-0002-2']);
    // 0005 queda sin seguimiento: sus pedidos nacen «Enviado al proveedor».
    expect(e.seguimientoPedidos['PED-2026-0005-1']).toBeUndefined();
    for (const [numero, eventos] of Object.entries(e.seguimientoPedidos)) {
      expect(numero).toMatch(/^PED-\d{4}-\d{4}-\d+$/);
      expect(eventos.every((x) => x.tipo === 'estado' && x.estado)).toBe(true);
    }
  });
  it('cada garden tiene al menos una dirección de envío y una sola es la predeterminada (ficticia, sin correos reales)', () => {
    for (const g of gardens) {
      expect(g.direcciones.length).toBeGreaterThan(0);
      expect(g.direcciones.filter((d) => d.predeterminada)).toHaveLength(1);
    }
  });
});
