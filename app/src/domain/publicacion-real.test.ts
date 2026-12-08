import { cargarSemillaPortal } from '../data/cargar-semilla';
import { publicarLote } from './catalogo';
import { productosVigentes } from './catalogo';
import { precioPorFormato } from './dinero';
import { construirBaseDemo, estadoInicialDesdeBase } from './estado-inicial';
import { aceptarSinIncidencia, crearLote, decidirFila, iniciarRevision } from './lote-simulado';
import type { EstadoDemo } from './tipos';

const T0 = '2026-12-05T10:00:00.000Z';
const T1 = '2026-12-05T11:00:00.000Z';

/** Publica una versión en cada proveedor: lo limpio aceptado y la variación > 20 % validada. */
function publicarTodos(estado: EstadoDemo, base: ReturnType<typeof construirBaseDemo>, ronda: number): EstadoDemo {
  let e = estado;
  for (const prov of Object.values(base.proveedores).filter((p) => p.conArticulos)) {
    const ps = productosVigentes(base, e.overrides);
    const id = `lote-${ronda}-${prov.id}`;
    let lote = iniciarRevision(
      crearLote({ id, proveedorId: prov.id, tipoCarga: 'tarifa', fechaDocumento: null, archivos: [{ nombre: 't.xlsx', tamano: 1 }], el: T0, por: 'x' }),
      ps,
      prov.vertical,
      T1,
    );
    lote = aceptarSinIncidencia(lote);
    for (const f of lote.filas.filter((x) => x.incidencia === 'variacion_precio')) lote = decidirFila(lote, f.id, 'aceptada', null, ps);
    e = publicarLote({ ...e, lotes: [...e.lotes, lote] }, ps, id, 'Central de compras', T1);
  }
  return e;
}

describe('publicar en los 7 proveedores con la semilla real', () => {
  it('el precio del formato es siempre precio por unidad × unidades exactos, y el PVP nunca baja del neto (v2 y v3)', async () => {
    const base = construirBaseDemo(await cargarSemillaPortal());
    let e = estadoInicialDesdeBase(base);
    for (const ronda of [2, 3]) {
      e = publicarTodos(e, base, ronda);
      const productos = Object.values(productosVigentes(base, e.overrides));
      let noCuadran = 0;
      let cambiados = 0;
      for (const p of productos) {
        const cent = Math.round(p.precioNeto * 100);
        const enCentimos = Math.abs(p.precioNeto * 100 - cent) < 1e-6 && (p.pvp === null || Math.abs(p.pvp * 100 - Math.round(p.pvp * 100)) < 1e-6);
        const cuadra = precioPorFormato(p.precioNeto, p.formato.unidades) === cent * Math.max(1, p.formato.unidades);
        if (!enCentimos || !cuadra || (p.pvp !== null && p.pvp < p.precioNeto)) noCuadran++;
        if (p.cambioPrecioEnVersion === ronda) cambiados++;
      }
      expect(cambiados).toBeGreaterThan(100);
      expect(noCuadran).toBe(0);
    }
  });
});
