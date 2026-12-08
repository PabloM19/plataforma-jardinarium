import { productosVigentes } from './catalogo';
import { baseMinima } from './fixtures';
import {
  clasificarArchivo,
  crearArchivo,
  crearLote,
  generarFilas,
  iniciarRevision,
  loteListoParaRevisar,
  pestanaInicial,
  procesarArchivos,
  progresoArchivo,
  recuentosLote,
  retirarArchivo,
  sustituirArchivo,
} from './lote-simulado';
import type { Incidencia } from './tipos';

const base = baseMinima();
const T0 = '2026-12-05T10:00:00.000Z';
const ms = (t: string, add: number) => new Date(new Date(t).getTime() + add).toISOString();

describe('lote simulado: archivos', () => {
  it('clasifica por extensión y .exe es no admitido', () => {
    expect(clasificarArchivo('Tarifa.XLSX')).toBe('hoja');
    expect(clasificarArchivo('t.csv')).toBe('hoja');
    expect(clasificarArchivo('t.pdf')).toBe('pdf');
    expect(clasificarArchivo('foto.jpeg')).toBe('imagen');
    expect(clasificarArchivo('virus.exe')).toBe('no_admitido');
    expect(clasificarArchivo('sin-extension')).toBe('no_admitido');
  });
  it('el estado del archivo derivado del tiempo es analizando a mitad de duración y procesado al final', () => {
    const a = crearArchivo('a1', 'tarifa.xlsx', 1000, T0);
    expect(a.duracionMs).toBeGreaterThanOrEqual(2000);
    expect(procesarArchivos([a], T0)[0]?.estado).toBe('analizando');
    expect(procesarArchivos([a], ms(T0, a.duracionMs / 2))[0]?.estado).toBe('analizando');
    expect(procesarArchivos([a], ms(T0, a.duracionMs))[0]?.estado).toBe('procesado');
    expect(procesarArchivos([a], ms(T0, -1000))[0]?.estado).toBe('en_cola');
    expect(progresoArchivo(procesarArchivos([a], ms(T0, a.duracionMs / 2))[0]!, ms(T0, a.duracionMs / 2))).toBeCloseTo(0.5, 2);
  });
  it('un .exe o un archivo de tamaño 0 dan error', () => {
    const exe = crearArchivo('a2', 'malware.exe', 500, T0);
    const vacio = crearArchivo('a3', 'tarifa.pdf', 0, T0);
    expect(procesarArchivos([exe, vacio], ms(T0, 99999)).map((a) => a.estado)).toEqual(['error', 'error']);
    expect(exe.error).toBe('Formato no admitido');
    expect(vacio.error).toBe('El archivo está vacío');
  });
  it('«Revisar» solo se activa tras retirar el erróneo y con todo procesado; sustituir reintenta', () => {
    const l = crearLote({ id: 'l1', proveedorId: 'fansa-deroma', tipoCarga: 'tarifa', fechaDocumento: null, archivos: [{ nombre: 't.xlsx', tamano: 10 }, { nombre: 't.pdf', tamano: 10 }, { nombre: 'x.exe', tamano: 10 }], el: T0, por: 'Central de compras' });
    const fin = ms(T0, 60000);
    expect(loteListoParaRevisar(l, fin)).toBe(false); // el .exe sigue en error
    const sin = retirarArchivo(l, l.archivos[2]!.id);
    expect(loteListoParaRevisar(sin, T0)).toBe(false); // aún analizando
    expect(loteListoParaRevisar(sin, fin)).toBe(true);
    const sust = sustituirArchivo(l, l.archivos[2]!.id, { nombre: 'ok.csv', tamano: 5 }, fin);
    expect(loteListoParaRevisar(sust, fin)).toBe(false);
    expect(loteListoParaRevisar(sust, ms(fin, 60000))).toBe(true);
    expect(() => crearLote({ id: 'l', proveedorId: 'p', tipoCarga: 'tarifa', fechaDocumento: null, archivos: [], el: T0, por: 'x' })).toThrow();
  });
});

describe('lote simulado: generarFilas (sin parches por proveedor)', () => {
  const archivos = procesarArchivos(
    [crearArchivo('a1', 't.xlsx', 1, T0), crearArchivo('a2', 't.pdf', 1, T0), crearArchivo('a3', 'f.png', 1, T0)],
    ms(T0, 99999),
  );
  const proveedores = ['fansa-deroma', 'fiskars-gerber', 'coplant'] as const;
  const tipos: Incidencia[] = ['identificador_duplicado', 'formato_incompleto', 'variacion_precio'];

  for (const id of proveedores) {
    it(`es determinista y da ≥1 alta, ≥1 cambio y exactamente 1 incidencia de cada tipo (${id})`, () => {
      const vertical = base.proveedores[id]!.vertical;
      const a = generarFilas(id, base.productos, archivos, vertical);
      const b = generarFilas(id, { ...base.productos }, archivos, vertical);
      expect(b).toEqual(a);
      const r = recuentosLote(a);
      expect(r.altas).toBeGreaterThanOrEqual(1);
      expect(r.cambios).toBeGreaterThanOrEqual(1);
      for (const t of tipos) expect(a.filter((f) => f.incidencia === t)).toHaveLength(1);
      expect(r.incidencias).toBe(3);
      expect(new Set(a.map((f) => f.id)).size).toBe(a.length);
      expect(a.every((f) => f.decision === 'pendiente' && f.origen.ubicacion && f.origen.valorLeido)).toBe(true);
    });
  }
  it('las altas son los reservados del proveedor y la variación >20 % cae en el primer cambio', () => {
    const filas = generarFilas('fansa-deroma', base.productos, archivos, 'brico');
    expect(filas.filter((f) => f.tipo === 'alta').map((f) => f.productoId)).toEqual(['fansa-deroma:DER-9001', 'fansa-deroma:DER-9002'].filter((id) => base.productos[id]));
    const v = filas.find((f) => f.incidencia === 'variacion_precio')!;
    expect(v.tipo).toBe('cambio');
    expect(v.propuesto.precioNeto! / v.anterior!.precioNeto!).toBeGreaterThan(1.2);
    for (const f of filas.filter((x) => x.tipo === 'cambio' && x.incidencia === null)) {
      expect(Math.abs(f.propuesto.precioNeto! / f.anterior!.precioNeto! - 1)).toBeLessThan(0.06);
    }
  });
  it('el origen se reparte por tipo de archivo (hoja, pdf, imagen)', () => {
    const filas = generarFilas('fansa-deroma', base.productos, archivos, 'brico');
    const ub = filas.map((f) => f.origen.ubicacion);
    expect(ub.some((u) => /^Hoja Tarifa, fila \d+, col D$/.test(u))).toBe(true);
    expect(ub.some((u) => /^Pág\. \d+, región \d+$/.test(u))).toBe(true);
    expect(ub.some((u) => /^Foto, zona \d+$/.test(u))).toBe(true);
  });
  it('en planta el formato incompleto es la falta de pisosPorCarry y en brico la falta de unidades', () => {
    const fp = generarFilas('coplant', base.productos, archivos, 'planta').find((f) => f.incidencia === 'formato_incompleto')!;
    expect(fp.propuesto.equivalencias?.pisosPorCarry).toBeNull();
    expect(fp.propuesto.equivalencias?.plantasPorCarry).toBeNull();
    const fb = generarFilas('fansa-deroma', base.productos, archivos, 'brico').find((f) => f.incidencia === 'formato_incompleto')!;
    expect(fb.propuesto.formato?.unidades).toBe(0);
  });
  it('iniciarRevision genera filas solo con el lote listo', () => {
    const l = crearLote({ id: 'l1', proveedorId: 'coplant', tipoCarga: 'tarifa', fechaDocumento: null, archivos: [{ nombre: 't.xlsx', tamano: 10 }], el: T0, por: 'x' });
    const ps = productosVigentes(base, {});
    expect(() => iniciarRevision(l, ps, 'planta', T0)).toThrow(/listo/);
    const r = iniciarRevision(l, ps, 'planta', ms(T0, 60000));
    expect(r.estado).toBe('en_revision');
    expect(r.filas.length).toBeGreaterThan(0);
  });
});

describe('pestaña inicial de la revisión', () => {
  const lote = (proveedorId: string) =>
    iniciarRevision(
      crearLote({ id: `l-${proveedorId}`, proveedorId, tipoCarga: 'tarifa', fechaDocumento: null, archivos: [{ nombre: 't.xlsx', tamano: 1 }], el: T0, por: 'x' }),
      productosVigentes(base, {}),
      base.proveedores[proveedorId]!.vertical,
      ms(T0, 3_600_000),
    );

  it('abre en «incidencias» mientras quede alguna sin decidir y en «todas» cuando ninguna está pendiente', () => {
    for (const id of ['fansa-deroma', 'coplant', 'fiskars-gerber']) {
      const l = lote(id);
      const r = recuentosLote(l.filas);
      expect(r.incidenciasPendientes).toBe(r.incidencias);
      expect(pestanaInicial(l.filas)).toBe(r.incidencias > 0 ? 'incidencias' : 'todas');
      const decididas = l.filas.map((f) => (f.incidencia ? { ...f, decision: 'excluida' as const } : f));
      expect(recuentosLote(decididas).incidenciasPendientes).toBe(0);
      expect(pestanaInicial(decididas)).toBe('todas');
    }
  });
});
