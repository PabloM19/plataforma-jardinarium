import { cargarSemillaPortal } from './cargar-semilla';
import { proveedorGuion } from './escenario-demo';
import { productosVigentes } from '../domain/catalogo';
import { construirBaseDemo, estadoInicialDesdeBase } from '../domain/estado-inicial';
import { crearArchivo, decidirFila, generarFilas, procesarArchivos, recuentosLote } from '../domain/lote-simulado';
import { buscar } from '../domain/busqueda';
import { maxFormatos } from '../domain/cantidades';
import { contadoresCentral } from '../domain/selectores';
import { subtotalBloque } from '../domain/solicitudes';
import { sumar, totalLinea } from '../domain/dinero';

describe('dominio con la semilla real (4.759 artículos)', () => {
  it('el escenario se construye con artículos reales, múltiplos y totales derivados', async () => {
    const semilla = await cargarSemillaPortal();
    const base = construirBaseDemo(semilla);
    const e = estadoInicialDesdeBase(base);
    expect(e.solicitudes).toHaveLength(5);
    for (const s of e.solicitudes) {
      for (const b of s.bloques) {
        expect(subtotalBloque(b)).toBe(sumar(b.lineas.map((l) => totalLinea(l.precioNetoUnidad, l.unidadesPorFormato, l.formatosActuales))));
        for (const l of b.lineas) {
          const p = base.productos[l.productoId]!;
          expect(l.precioNetoUnidad).toBe(p.precioNeto);
          expect(l.unidadesPorFormato).toBe(p.formato.unidades);
          expect(l.formatosSolicitados).toBeLessThanOrEqual(maxFormatos(p));
        }
      }
    }
    expect(contadoresCentral(e)).toEqual({ solicitudesPendientes: 2, recibidas: 1, lotesPorRevisar: 0 });
  });
  it('generarFilas con la semilla real: 1 incidencia de cada tipo en los 7 proveedores, también sin EAN', async () => {
    const semilla = await cargarSemillaPortal();
    const base = construirBaseDemo(semilla);
    const productos = productosVigentes(base, {});
    const archivos = procesarArchivos([crearArchivo('a', 't.xlsx', 1, '2026-12-05T10:00:00.000Z')], '2026-12-05T11:00:00.000Z');
    for (const p of semilla.proveedores.filter((x) => x.conArticulos)) {
      const filas = generarFilas(p.id, productos, archivos, p.vertical);
      const r = recuentosLote(filas);
      expect(r.altas).toBeGreaterThanOrEqual(2);
      expect(r.cambios).toBeGreaterThanOrEqual(1);
      expect(r.incidencias).toBe(3);
      expect(filas.filter((f) => f.incidencia === 'variacion_precio')).toHaveLength(1);
      expect(filas.filter((f) => f.incidencia === 'identificador_duplicado')).toHaveLength(1);
      expect(filas.filter((f) => f.incidencia === 'formato_incompleto')).toHaveLength(1);
    }
    expect(proveedorGuion).toBe('fansa-deroma');
  });
  it('la búsqueda real encuentra Cyclamen con «ciclamen» y respeta los reservados', async () => {
    const semilla = await cargarSemillaPortal();
    const base = construirBaseDemo(semilla);
    const r = buscar(base.productos, 'ciclamen', base.proveedores);
    expect(r.length).toBeGreaterThan(0);
    const reservado = semilla.articulos.find((a) => a.reservadoParaAlta)!;
    expect(buscar(base.productos, reservado.referencia, base.proveedores).some((p) => p.id === reservado.id)).toBe(false);
  });
  it('con la semilla real, el duplicado es de referencia: un EAN o una referencia ya publicada se rechazan', async () => {
    const semilla = await cargarSemillaPortal();
    const base = construirBaseDemo(semilla);
    const productos = productosVigentes(base, {});
    const archivos = procesarArchivos([crearArchivo('a', 't.xlsx', 1, '2026-12-05T10:00:00.000Z')], '2026-12-05T11:00:00.000Z');
    for (const id of ['fansa-deroma', 'sidipal']) {
      const filas = generarFilas(id, productos, archivos, 'brico');
      const f = filas.find((x) => x.incidencia === 'identificador_duplicado')!;
      const lote = { id: 'l', proveedorId: id, tipoCarga: 'tarifa' as const, fechaDocumento: null, creadoEl: '', creadoPor: '', estado: 'en_revision' as const, archivos, filas, versionResultante: null };
      expect(() => decidirFila(lote, f.id, 'corregida', { ean: '8410000099991' }, productos)).toThrow(/corrección/);
      expect(() => decidirFila(lote, f.id, 'corregida', { referencia: f.propuesto.referencia! }, productos)).toThrow(/corrección/);
      const publicada = Object.values(productos).find((p) => p.proveedorId === id && p.publicado && p.referencia !== f.propuesto.referencia)!;
      expect(() => decidirFila(lote, f.id, 'corregida', { referencia: publicada.referencia }, productos)).toThrow(/corrección/);
      expect(decidirFila(lote, f.id, 'corregida', { referencia: `${f.propuesto.referencia}-NUEVA` }, productos).filas.find((x) => x.id === f.id)?.decision).toBe('corregida');
    }
  });
});
