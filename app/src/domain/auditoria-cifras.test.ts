import { cargarSemillaPortal } from '../data/cargar-semilla';
import { agruparPorProveedor, resumenCarrito, anadirAlCarrito } from './carrito';
import { desglosePublicacion, productosVigentes, publicarLote } from './catalogo';
import { textosPublicacion } from './catalogo-vista';
import { precioPorFormato } from './dinero';
import { construirBaseDemo, estadoInicialDesdeBase } from './estado-inicial';
import { ajustarLinea, cambiarEstado, confirmarPorte, crearSolicitud, resumenSolicitud, resumenTramitacion, textoEstadoSolicitud, totalSolicitud } from './solicitudes';
import { aceptarSinIncidencia, crearLote, decidirFila, iniciarRevision, pestanaInicial, recuentosLote } from './lote-simulado';

/**
 * Las cifras literales de la auditoría viven SOLO aquí, calculadas por el dominio con la semilla real.
 * Si cambian los datos o las reglas, este archivo es el que avisa.
 */
const BOL = 'fansa-deroma:013870';
const T0 = '2026-12-05T10:00:00.000Z';
const T1 = '2026-12-05T11:00:00.000Z';

async function escenario() {
  const base = construirBaseDemo(await cargarSemillaPortal());
  return { base, estado: estadoInicialDesdeBase(base) };
}

/** Publica la tarifa v2 del guion de FANSA con las filas sin incidencia aceptadas. */
function publicarV2(base: Awaited<ReturnType<typeof escenario>>['base'], estado: Awaited<ReturnType<typeof escenario>>['estado']) {
  const ps = productosVigentes(base, estado.overrides);
  const lote = aceptarSinIncidencia(
    iniciarRevision(
      crearLote({ id: 'l-v2', proveedorId: 'fansa-deroma', tipoCarga: 'tarifa', fechaDocumento: null, archivos: [{ nombre: 't.xlsx', tamano: 1 }], el: T0, por: 'x' }),
      ps,
      'brico',
      T1,
    ),
  );
  return publicarLote({ ...estado, lotes: [...estado.lotes, lote] }, ps, 'l-v2', 'Central de compras', T1);
}

describe('cifras de la auditoría con la semilla real', () => {
  it('«Bol Arrozal 32 cm.»: una caja cuesta 175,80 € en v1 y 181,10 € tras publicar la v2', async () => {
    const { base, estado } = await escenario();
    const v1 = productosVigentes(base, estado.overrides)[BOL]!;
    expect(v1.nombre).toBe('Bol Arrozal 32 cm.');
    expect(v1.formato.unidades).toBe(10);
    expect(precioPorFormato(v1.precioNeto, v1.formato.unidades)).toBe(17580);

    const v2 = productosVigentes(base, publicarV2(base, estado).overrides)[BOL]!;
    expect(precioPorFormato(v2.precioNeto, v2.formato.unidades)).toBe(18110);
  });

  it('dos cajas suman 362,20 € y, con el porte de demo de 45 €, 407,20 €', async () => {
    const { base, estado } = await escenario();
    const productos = productosVigentes(base, publicarV2(base, estado).overrides);
    const carrito = anadirAlCarrito([], productos[BOL]!, 2).carrito;
    const r = resumenCarrito(agruparPorProveedor(carrito, productos, base.proveedores));
    expect(r.mercancia).toBe(36220);
    expect(r.portes).toBe(4500);
    expect(r.total).toBe(40720);
  });

  it('«Acer campestre 10L 150/175»: 2 unidades cuestan 48,00 € y el tope es 2', async () => {
    const { base } = await escenario();
    const acer = Object.values(base.productos).find((p) => p.proveedorId === 'coplant' && p.nombre === 'Acer campestre 10L 150/175')!;
    expect(acer.formato.unidades).toBe(1);
    const r = resumenCarrito(agruparPorProveedor(anadirAlCarrito([], acer, 2).carrito, base.productos, base.proveedores));
    expect(r.mercancia).toBe(4800);
    expect(anadirAlCarrito([], acer, 3).carrito[0]?.formatos).toBe(2);
  });

  it('cesta mixta: con FANSA a 0 el total es 48,00 € y solo queda el porte pendiente de COPLANT', async () => {
    const { base } = await escenario();
    const acer = Object.values(base.productos).find((p) => p.proveedorId === 'coplant' && p.nombre === 'Acer campestre 10L 150/175')!;
    const carrito = anadirAlCarrito(anadirAlCarrito([], base.productos[BOL]!, 1).carrito, acer, 2).carrito;
    const creada = crearSolicitud({ carrito, productos: base.productos, proveedores: base.proveedores, versiones: {}, gardenId: 'berroa', nota: null, el: T0, por: 'x', contador: 0 });
    const s = ajustarLinea(cambiarEstado(creada, 'en_revision', T0, 'Central de compras'), base.productos, { productoId: BOL, formatos: 0, motivo: 'Sin existencias', el: T1, por: 'Central de compras' });
    const r = resumenSolicitud(s);
    expect(r.portes).toBe(0);
    expect(r.portesPendientes).toBe(1);
    expect(totalSolicitud(s)).toBe(4800);
  });

  it('porte pendiente: la cesta mixta se tramita con 48,00 € parciales y, al confirmar 35,00 €, vale 83,00 €', async () => {
    const { base } = await escenario();
    const acer = Object.values(base.productos).find((p) => p.proveedorId === 'coplant' && p.nombre === 'Acer campestre 10L 150/175')!;
    const carrito = anadirAlCarrito(anadirAlCarrito([], base.productos[BOL]!, 1).carrito, acer, 2).carrito;
    const creada = crearSolicitud({ carrito, productos: base.productos, proveedores: base.proveedores, versiones: {}, gardenId: 'berroa', nota: null, el: T0, por: 'x', contador: 0 });
    const revision = ajustarLinea(cambiarEstado(creada, 'en_revision', T0, 'Central de compras'), base.productos, { productoId: BOL, formatos: 0, motivo: 'Sin existencias', el: T1, por: 'Central de compras' });
    const r = resumenTramitacion(revision);
    expect(r).toMatchObject({ noServidas: 1, portesPendientes: ['COPLANT'] });
    expect(r.importes.total).toBe(4800);
    const tramitada = cambiarEstado(revision, 'tramitada', T1, 'Central de compras');
    expect(textoEstadoSolicitud(tramitada)).toBe('Tramitada · porte de COPLANT pendiente');
    const confirmada = confirmarPorte(tramitada, { proveedorId: 'coplant', importe: 3500, el: T1, por: 'Central de compras' });
    expect(textoEstadoSolicitud(confirmada)).toBe('Tramitada');
    expect(totalSolicitud(confirmada)).toBe(8300);
  });

  it('FANSA: 250 filas = 3 altas + 247 cambios; tras aceptar las limpias, 1 + 246 aplicadas y 1 cambio + 2 altas sin aplicar', async () => {
    const { base, estado } = await escenario();
    const ps = productosVigentes(base, estado.overrides);
    const crudo = iniciarRevision(
      crearLote({ id: 'l-v2', proveedorId: 'fansa-deroma', tipoCarga: 'tarifa', fechaDocumento: null, archivos: [{ nombre: 't.xlsx', tamano: 1 }], el: T0, por: 'x' }),
      ps,
      'brico',
      T1,
    );
    expect(crudo.filas).toHaveLength(250);
    expect(recuentosLote(crudo.filas)).toMatchObject({ altas: 3, cambios: 247, incidencias: 3, incidenciasPendientes: 3 });
    expect(pestanaInicial(crudo.filas)).toBe('incidencias');

    const aceptado = aceptarSinIncidencia(crudo);
    const d = desglosePublicacion(aceptado.filas);
    expect(d).toMatchObject({ altas: 1, cambios: 246, mantienenPrecio: 1, altasSinPublicar: 2, pendientes: 3, excluidas: 0 });
    expect(textosPublicacion(d, 2)).toEqual({
      titulo: 'Publicar tarifa v2',
      boton: 'Publicar v2',
      incluye: 'La tarifa v2 incluye 1 alta y 246 cambios de precio.',
      pendientes: 'Quedan 3 filas pendientes. Las referencias existentes mantienen su precio vigente y las nuevas siguen fuera del catálogo.',
      desglose: ['1 referencia mantiene su precio', '2 altas quedan sin publicar'],
    });

    // Con las incidencias excluidas, el lote ya no abre en «Incidencias» y el desglose sigue derivándose de las filas.
    const excluido = aceptado.filas.filter((f) => f.incidencia !== null).reduce((l, f) => decidirFila(l, f.id, 'excluida', null, ps), aceptado);
    expect(pestanaInicial(excluido.filas)).toBe('todas');
    expect(desglosePublicacion(excluido.filas)).toMatchObject({ altas: 1, cambios: 246, mantienenPrecio: 1, altasSinPublicar: 2, pendientes: 0, excluidas: 3 });
  });
});
