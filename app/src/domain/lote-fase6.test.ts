import { productosVigentes, publicarLote } from './catalogo';
import { baseMinima, estadoMinimo } from './fixtures';
import { textoActualizacion, textoResumenVersion } from './catalogo-vista';
import { precioPorFormato } from './dinero';
import { formatTamano, formatVariacion, parsearNumero } from './fechas';
import {
  aceptarSinIncidencia,
  conflictoIdentificadores,
  crearLote,
  decidirFila,
  descartarLote,
  exigirSinLoteEnCurso,
  explicacionIncidencia,
  formatoConUnidades,
  iniciarRevision,
  loteEnCurso,
  precioCambiado,
  resumenArchivos,
  retirarArchivo,
  variacionPrecio,
} from './lote-simulado';
import type { EstadoDemo, FilaLote, Lote } from './tipos';

const base = baseMinima();
const T0 = '2026-12-05T10:00:00.000Z';
const T1 = '2026-12-05T11:00:00.000Z';

function lote(proveedorId = 'fansa-deroma'): Lote {
  const l = crearLote({ id: 'l', proveedorId, tipoCarga: 'tarifa', fechaDocumento: null, archivos: [{ nombre: 't.xlsx', tamano: 1 }], el: T0, por: 'x' });
  return iniciarRevision(l, productosVigentes(base, {}), base.proveedores[proveedorId]!.vertical, T1);
}
const fila = (l: Lote, inc: FilaLote['incidencia']) => l.filas.find((f) => f.incidencia === inc)!;

describe('descartarLote', () => {
  it('un lote vacío o abandonado se descarta y deja de bloquear al proveedor', () => {
    const l0 = crearLote({ id: 'l', proveedorId: 'coplant', tipoCarga: 'tarifa', fechaDocumento: null, archivos: [{ nombre: 't.xlsx', tamano: 1 }], el: T0, por: 'x' });
    const vacio = retirarArchivo(l0, l0.archivos[0]!.id);
    expect(vacio.archivos).toHaveLength(0);
    expect(() => exigirSinLoteEnCurso([vacio], 'coplant')).toThrow(/en curso/);
    const d = descartarLote(vacio);
    expect(d.estado).toBe('descartado');
    expect(() => exigirSinLoteEnCurso([d], 'coplant')).not.toThrow();
  });
  it('también se descarta un lote en revisión, pero no uno publicado ni uno ya descartado', () => {
    expect(descartarLote(lote()).estado).toBe('descartado');
    expect(() => descartarLote({ ...lote(), estado: 'publicado' })).toThrow(/en curso/);
    expect(() => descartarLote(descartarLote(lote()))).toThrow(/en curso/);
  });
});

describe('correcciones: pvp ≥ precioNeto', () => {
  const l = lote();
  const cambio = l.filas.find((f) => f.tipo === 'cambio' && f.incidencia === null)!;
  it('el PVP propuesto de un cambio conserva la proporción y no queda por debajo del neto', () => {
    for (const f of l.filas.filter((x) => x.tipo === 'cambio')) {
      if (f.propuesto.pvp !== undefined) expect(f.propuesto.pvp).toBeGreaterThanOrEqual(f.propuesto.precioNeto!);
    }
  });
  it('rechaza un precio corregido por encima del PVP y un PVP por debajo del precio', () => {
    const pvp = cambio.propuesto.pvp ?? base.productos[cambio.productoId]!.pvp;
    expect(pvp).not.toBeNull();
    expect(() => decidirFila(l, cambio.id, 'corregida', { precioNeto: pvp! + 1 }, base.productos)).toThrow(/corrección/);
    expect(() => decidirFila(l, cambio.id, 'corregida', { pvp: cambio.propuesto.precioNeto! - 0.5 }, base.productos)).toThrow(/corrección/);
    const ok = decidirFila(l, cambio.id, 'corregida', { precioNeto: pvp! - 0.01 }, base.productos);
    expect(ok.filas.find((f) => f.id === cambio.id)?.decision).toBe('corregida');
  });
  it('subir el precio por encima del PVP es válido si se corrige también el PVP', () => {
    const alto = Math.round(cambio.propuesto.precioNeto! * 200) / 100;
    const pvpAlto = Math.round(alto * 130) / 100;
    const ok = decidirFila(l, cambio.id, 'corregida', { precioNeto: alto, pvp: pvpAlto }, base.productos);
    expect(ok.filas.find((f) => f.id === cambio.id)?.correccion?.pvp).toBe(pvpAlto);
  });
});

describe('unicidad de identificadores entre filas del mismo lote', () => {
  const l = lote();
  const incompleta = fila(l, 'formato_incompleto');
  const dup = fila(l, 'identificador_duplicado');
  const arreglo = { formato: { tipo: 'caja' as const, unidades: 6, etiqueta: 'Caja 6 ud' } };

  it('dos altas no pueden acabar con la misma referencia: se rechaza al decidir la segunda', () => {
    const l1 = decidirFila(l, dup.id, 'corregida', { referencia: 'NUEVA-1', ean: '8410000077771' }, base.productos);
    expect(() => decidirFila(l1, incompleta.id, 'corregida', { ...arreglo, referencia: 'NUEVA-1' }, base.productos)).toThrow(/referencia NUEVA-1/);
    const ok = decidirFila(l1, incompleta.id, 'corregida', { ...arreglo, referencia: 'NUEVA-2' }, base.productos);
    expect(conflictoIdentificadores(ok.filas, base.productos)).toBeNull();
  });
  it('ni el mismo EAN', () => {
    const l1 = decidirFila(l, dup.id, 'corregida', { referencia: 'NUEVA-1', ean: '8410000077771' }, base.productos);
    expect(() => decidirFila(l1, incompleta.id, 'corregida', { ...arreglo, ean: '8410000077771' }, base.productos)).toThrow(/EAN 8410000077771/);
  });
  it('conflictoIdentificadores ignora las filas no aplicadas', () => {
    const filas = l.filas.map((f) => (f.id === dup.id ? { ...f, correccion: { referencia: 'NUEVA-1' } } : f.id === incompleta.id ? { ...f, correccion: { referencia: 'NUEVA-1' } } : f));
    expect(conflictoIdentificadores(filas, base.productos)).toBeNull(); // siguen pendientes
    const aplicadas = filas.map((f) => ({ ...f, decision: f.incidencia && f.tipo === 'alta' ? ('corregida' as const) : f.decision }));
    expect(conflictoIdentificadores(aplicadas, base.productos)).toMatch(/referencia NUEVA-1/);
  });
  it('publicarLote lo vuelve a comprobar y no publica un lote con identificadores repetidos', () => {
    const filas = l.filas.map((f) => (f.tipo === 'alta' ? { ...f, decision: 'corregida' as const, correccion: { referencia: 'REPE-1', ...arreglo } } : f));
    const estado: EstadoDemo = { ...estadoMinimo(), lotes: [{ ...l, filas }] };
    expect(() => publicarLote(estado, base.productos, 'l', 'Central de compras', T1)).toThrow(/repetida/);
  });
  it('un lote limpio (solo filas sin incidencia aceptadas) no tiene conflictos', () => {
    const limpio = aceptarSinIncidencia(l);
    expect(conflictoIdentificadores(limpio.filas, base.productos)).toBeNull();
  });
});

describe('ayudas de revisión', () => {
  it('formatoConUnidades conserva el tipo y rehace la etiqueta', () => {
    expect(formatoConUnidades({ tipo: 'caja', unidades: 0, etiqueta: 'Caja 6 ud' }, 12)).toEqual({ tipo: 'caja', unidades: 12, etiqueta: 'Caja 12 ud' });
    expect(formatoConUnidades({ tipo: 'caja', unidades: 0, etiqueta: 'x' }, 1)).toEqual({ tipo: 'unidad', unidades: 1, etiqueta: 'Unidad' });
    expect(formatoConUnidades({ tipo: 'unidad', unidades: 1, etiqueta: 'Unidad' }, 4).tipo).toBe('caja');
    expect(formatoConUnidades({ tipo: 'pack', unidades: 2, etiqueta: 'x' }, 3).etiqueta).toBe('Pack 3 ud');
  });
  it('variacionPrecio y su texto salen de la fila', () => {
    const l = lote();
    const v = fila(l, 'variacion_precio');
    expect(variacionPrecio(v)).toBeGreaterThan(0.2);
    expect(formatVariacion(0.24)).toBe('+24 %');
    expect(formatVariacion(-0.02)).toBe('−2 %');
    expect(explicacionIncidencia(v, base.productos)).toMatch(/Valídalo/);
    expect(explicacionIncidencia(fila(l, 'identificador_duplicado'), base.productos)).toMatch(/ya pertenece a «/);
    expect(explicacionIncidencia(fila(l, 'formato_incompleto'), base.productos)).toMatch(/Faltan las unidades del formato/);
    expect(explicacionIncidencia(l.filas.find((f) => !f.incidencia)!, base.productos)).toBeNull();
  });
  it('parsearNumero entiende la coma decimal y rechaza lo que no es un número', () => {
    expect(parsearNumero('1,25')).toBe(1.25);
    expect(parsearNumero('1.250,5')).toBe(1250.5);
    expect(parsearNumero('3.5')).toBe(3.5);
    expect(parsearNumero('')).toBeNull();
    expect(parsearNumero('abc')).toBeNull();
    expect(parsearNumero('-2')).toBeNull();
  });
  it('formatTamano y resumenArchivos', () => {
    expect(formatTamano(512)).toBe('512 B');
    expect(formatTamano(2048)).toBe('2 KB');
    expect(formatTamano(3 * 1024 * 1024)).toBe('3 MB');
    const l0 = crearLote({ id: 'l', proveedorId: 'coplant', tipoCarga: 'tarifa', fechaDocumento: null, archivos: [{ nombre: 'a.xlsx', tamano: 5 }, { nombre: 'b.exe', tamano: 5 }], el: T0, por: 'x' });
    const r0 = resumenArchivos(l0.archivos, T0);
    expect(r0).toMatchObject({ total: 2, procesados: 0, analizando: 1, errores: 1 });
    const r1 = resumenArchivos(l0.archivos, '2026-12-05T10:05:00.000Z');
    expect(r1).toMatchObject({ procesados: 1, analizando: 0, errores: 1, progreso: 1 });
  });
});

describe('precio propuesto de un cambio', () => {
  it('se calcula sobre el precio del formato, en céntimos exactos, y nunca deja el PVP por debajo', () => {
    for (const [precio, pct] of [[1.23, 0.03], [10.22, 0.05], [0.98, -0.02], [3.1, 0.24]] as const) {
      const r = precioCambiado({ precioNeto: precio, pvp: precio * 1.4 }, pct);
      expect(Math.abs(r.nuevo * 100 - Math.round(r.nuevo * 100))).toBeLessThan(1e-9); // el precio por unidad está en céntimos
      expect(precioPorFormato(r.nuevo, 6)).toBe(Math.round(r.nuevo * 100) * 6); // y el del formato es unidad × unidades exacto
      expect(r.pvp).not.toBeNull();
      expect(r.pvp!).toBeGreaterThanOrEqual(r.nuevo);
    }
  });
  it('siempre cambia al menos un céntimo, también en precios muy bajos', () => {
    const sube = precioCambiado({ precioNeto: 0.1, pvp: null }, 0.03);
    const baja = precioCambiado({ precioNeto: 0.1, pvp: null }, -0.02);
    expect(sube.nuevo).toBeCloseTo(0.11);
    expect(baja.nuevo).toBeCloseTo(0.09);
    expect(sube.pvp).toBeNull();
  });
  it('precioPorFormato y el texto de resumen de versión', () => {
    expect(precioPorFormato(10.2214, 4)).toBe(4089);
    expect(precioPorFormato(2.5, 0)).toBe(250);
    expect(textoResumenVersion({ altas: 1, cambios: 246, pendientes: 3, excluidas: 0 })).toBe('1 alta · 246 cambios de precio · 3 pendientes · 0 excluidas');
    expect(textoResumenVersion({ altas: 2, cambios: 1, pendientes: 1, excluidas: 1 })).toBe('2 altas · 1 cambio de precio · 1 pendiente · 1 excluida');
  });
});

describe('selector de lote en curso y mensajes de choque', () => {
  it('loteEnCurso solo ve procesando o en revisión', () => {
    const l = lote();
    expect(loteEnCurso([l], 'fansa-deroma')?.id).toBe('l');
    expect(loteEnCurso([l], 'coplant')).toBeUndefined();
    expect(loteEnCurso([{ ...l, estado: 'publicado' }, { ...l, id: 'm', estado: 'descartado' }], 'fansa-deroma')).toBeUndefined();
  });
  it('una corrección rechazada dice qué artículo choca', () => {
    const l = lote();
    const dup = fila(l, 'identificador_duplicado');
    expect(() => decidirFila(l, dup.id, 'corregida', { referencia: 'DER-1002' }, base.productos)).toThrow(/ya pertenece a «/);
    expect(() => decidirFila(l, dup.id, 'corregida', { ean: dup.propuesto.ean! }, base.productos)).toThrow(/EAN .* ya pertenece a «/);
  });
  it('la fecha de actualización sale de la versión', () => {
    expect(textoActualizacion({ numero: 2, publicadaEl: '2026-12-04T10:00:00.000Z', publicadaPor: 'x', loteId: 'l', resumen: { altas: 0, cambios: 0, pendientes: 0, excluidas: 0 } })).toMatch(/^Actualizado el \d{2}\/12\/2026$/);
    expect(textoActualizacion(null)).toBe('Fecha de actualización no registrada');
  });
});

describe('correcciones en céntimos', () => {
  it('rechaza precio o PVP con más de 2 decimales', () => {
    const l = lote();
    const f = l.filas.find((x) => x.tipo === 'cambio' && !x.incidencia)!;
    const pvp = f.propuesto.pvp ?? 9999;
    expect(() => decidirFila(l, f.id, 'corregida', { precioNeto: 1.2345, pvp }, base.productos)).toThrow(/corrección/);
    expect(() => decidirFila(l, f.id, 'corregida', { precioNeto: 1.23, pvp: pvp + 0.001 }, base.productos)).toThrow(/corrección/);
    expect(decidirFila(l, f.id, 'corregida', { precioNeto: 1.23, pvp: 99.5 }, base.productos).filas.find((x) => x.id === f.id)?.decision).toBe('corregida');
  });
});
