import { gardenPorId } from '../data/escenario-demo';
import { crearLote, iniciarRevision } from './lote-simulado';
import { productosVigentes } from './catalogo';
import { baseMinima, estadoMinimo } from './fixtures';
import { esAbierta, solicitudesAbiertas, solicitudesCentral, tarifasPorRevisar } from './selectores';
import type { EstadoSolicitud } from './tipos';

describe('solicitudes abiertas', () => {
  it('abierta = recibida o en revisión; tramitada no lo es', () => {
    expect(esAbierta({ estado: 'recibida' })).toBe(true);
    expect(esAbierta({ estado: 'en_revision' })).toBe(true);
    expect(esAbierta({ estado: 'tramitada' })).toBe(false);
    expect(solicitudesAbiertas([{ estado: 'recibida' }, { estado: 'tramitada' }])).toHaveLength(1);
  });
});

describe('bandeja de Central: filtro por texto y «por tramitar»', () => {
  const estado = estadoMinimo();
  const numeros = (filtro: Parameters<typeof solicitudesCentral>[1]) => solicitudesCentral(estado, filtro).map((s) => s.numero).sort();
  const esperados = (cond: (s: (typeof estado.solicitudes)[number]) => boolean) => estado.solicitudes.filter(cond).map((s) => s.numero).sort();

  it('el número completo y el parcial encuentran la solicitud (sin tildes ni mayúsculas)', () => {
    for (const s of estado.solicitudes) {
      const parcial = s.numero.slice(-4);
      expect(numeros({ texto: s.numero })).toContain(s.numero);
      expect(numeros({ texto: s.numero.toLowerCase() })).toEqual([s.numero]);
      expect(numeros({ texto: parcial })).toEqual([s.numero]);
    }
  });
  it('el garden y el proveedor filtran por su nombre, solos y combinados con el estado', () => {
    const garden = gardenPorId('cornella')!.nombre.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
    expect(numeros({ texto: garden })).toEqual(esperados((s) => s.gardenId === 'cornella'));
    expect(numeros({ texto: 'berroa' })).toEqual(esperados((s) => s.gardenId === 'berroa'));
    expect(numeros({ texto: 'coplant' })).toEqual(esperados((s) => s.bloques.some((b) => b.proveedorId === 'coplant')));
    expect(numeros({ texto: 'coplant', estado: 'tramitada' })).toEqual(esperados((s) => s.estado === 'tramitada' && s.bloques.some((b) => b.proveedorId === 'coplant')));
    expect(numeros({ texto: 'berroa', estado: 'pendientes' })).toEqual(esperados((s) => s.gardenId === 'berroa' && s.estado !== 'tramitada'));
  });
  it('encuentra el último proveedor aunque la solicitud tenga muchos (el tope de longitud es solo de la consulta)', () => {
    const base = estado.solicitudes[0]!;
    const bloque = base.bloques[0]!;
    const relleno = Array.from({ length: 6 }, (_, i) => ({ ...bloque, proveedorId: `relleno-${i}`, proveedorNombre: `PROVEEDOR DE RELLENO ${i}` }));
    const larga = { ...base, bloques: [...relleno, { ...bloque, proveedorId: 'ultimo', proveedorNombre: 'VIVEROS ÚLTIMO' }] };
    expect(solicitudesCentral({ solicitudes: [larga] }, { texto: 'ultimo' })).toEqual([larga]);
  });
  it('«pendientes» es recibida o en revisión; sin coincidencias, vacío', () => {
    const variado = { solicitudes: (['recibida', 'en_revision', 'tramitada'] as EstadoSolicitud[]).map((e, i) => ({ ...estado.solicitudes[i]!, estado: e })) };
    expect(solicitudesCentral(variado, { estado: 'pendientes' }).map((s) => s.estado).sort()).toEqual(['en_revision', 'recibida']);
    expect(solicitudesCentral(estado, { texto: 'zzzz-no-existe' })).toEqual([]);
    expect(solicitudesCentral(estado, { texto: '   ' })).toHaveLength(estado.solicitudes.length);
  });
});

describe('tarifasPorRevisar', () => {
  const base = baseMinima();
  const proveedores = base.proveedores;
  const lote = (proveedorId: string) =>
    iniciarRevision(
      crearLote({ id: `l-${proveedorId}`, proveedorId, tipoCarga: 'tarifa', fechaDocumento: null, archivos: [{ nombre: 't.xlsx', tamano: 1 }], el: '2026-12-05T10:00:00.000Z', por: 'x' }),
      productosVigentes(base, {}),
      proveedores[proveedorId]!.vertical,
      '2026-12-05T11:00:00.000Z',
    );

  it('sin cargas en curso no hay filas; con cargas salen con proveedor, estado e incidencias pendientes', () => {
    expect(tarifasPorRevisar({ lotes: [] }, proveedores)).toEqual([]);
    for (const id of ['fansa-deroma', 'coplant', 'fiskars-gerber']) {
      const l = lote(id);
      const [fila] = tarifasPorRevisar({ lotes: [l] }, proveedores);
      expect(fila).toMatchObject({ proveedorNombre: proveedores[id]!.nombre, incidenciasPendientes: l.filas.filter((f) => f.incidencia && f.decision === 'pendiente').length });
      expect(fila!.lote.estado).toBe('en_revision');
    }
  });
  it('las cargas publicadas o descartadas no cuentan', () => {
    const l = lote('fansa-deroma');
    expect(tarifasPorRevisar({ lotes: [{ ...l, estado: 'publicado' }, { ...l, id: 'otra', estado: 'descartado' }] }, proveedores)).toEqual([]);
  });
});
