import { anadirAlCarrito } from './carrito';
import { avisoTarifaAntigua, DIAS_TARIFA_DESACTUALIZADA, diasEntre, tarifaAntigua } from './catalogo-vista';
import { baseMinima, estadoMinimo, prod } from './fixtures';
import { destinoPaso, progresoGuion, usuarioDelPerfil } from './guion';
import { filtrarNovedades } from './catalogo-vista';
import { crearLote, descartarLote } from './lote-simulado';
import { pasoGuion } from './selectores';
import {
  enviarCarrito,
  huellaPrecios,
  lineasConPrecioCambiado,
  MENSAJE_PRECIOS_CAMBIADOS,
  PreciosCambiadosError,
} from './solicitudes';
import type { EstadoDemo, Lote, Producto, VersionCatalogo } from './tipos';

const base = baseMinima();
const PROV = 'fansa-deroma';
const EL = '2026-12-05T10:00:00.000Z';

const loteDe = (estado: Lote['estado'], id = 'lote-1'): Lote => ({
  ...crearLote({ id, proveedorId: PROV, tipoCarga: 'tarifa', fechaDocumento: null, archivos: [{ nombre: 'tarifa.xlsx', tamano: 10 }], el: EL, por: 'Central de compras' }),
  estado,
});

describe('guion: pasos derivados de los datos', () => {
  it('un lote descartado no cuenta como «cargar tarifa» hecho', () => {
    const e: EstadoDemo = { ...estadoMinimo(), lotes: [descartarLote(loteDe('procesando'))] };
    expect(pasoGuion(e, PROV).map((p) => p.hecho)).toEqual([false, false, false, false]);
  });
  it('un lote vivo sí cuenta; un descartado y otro nuevo, también', () => {
    const e: EstadoDemo = { ...estadoMinimo(), lotes: [loteDe('descartado', 'lote-1'), loteDe('procesando', 'lote-2')] };
    expect(pasoGuion(e, PROV).map((p) => p.hecho)).toEqual([true, false, false, false]);
  });
  it('progreso: pendiente, actual y hecho en orden; sin lote, el actual es el primero', () => {
    const vacio = progresoGuion(estadoMinimo(), PROV);
    expect(vacio.pasos.map((p) => p.estado)).toEqual(['actual', 'pendiente', 'pendiente', 'pendiente']);
    expect(vacio).toMatchObject({ hechos: 0, total: 4, actual: 'cargar' });
    const cargado = progresoGuion({ ...estadoMinimo(), lotes: [loteDe('procesando')] }, PROV);
    expect(cargado.pasos.map((p) => p.estado)).toEqual(['hecho', 'actual', 'pendiente', 'pendiente']);
    expect(cargado.actual).toBe('publicar');
  });
  it('«Ir» elige perfil y ruta según lo ya hecho, con cualquier proveedor', () => {
    const e = estadoMinimo();
    expect(destinoPaso('cargar', e, PROV)).toEqual({ perfil: 'central', ruta: `/central/catalogos/nueva-carga?proveedor=${PROV}` });
    expect(destinoPaso('pedir', e, PROV)).toEqual({ perfil: 'socio', ruta: `/socio/proveedor/${PROV}` });
    expect(destinoPaso('seguir', e, PROV)).toEqual({ perfil: 'central', ruta: '/central/solicitudes' });
    const conLote: EstadoDemo = { ...e, lotes: [loteDe('en_revision')] };
    expect(destinoPaso('publicar', conLote, PROV).ruta).toBe('/central/lotes/lote-1');
    expect(destinoPaso('cargar', conLote, 'coplant').ruta).toBe('/central/catalogos/nueva-carga?proveedor=coplant');
    const descartado: EstadoDemo = { ...e, lotes: [descartarLote(loteDe('procesando'))] };
    expect(destinoPaso('publicar', descartado, PROV).ruta).toBe(`/central/catalogos/nueva-carga?proveedor=${PROV}`);
  });
});

describe('tarifa desactualizada', () => {
  const v = (publicadaEl: string | null): VersionCatalogo => ({ numero: 1, publicadaEl, publicadaPor: 'x', loteId: null, resumen: { altas: 0, cambios: 0, pendientes: 0, excluidas: 0 } });
  it('cuenta días naturales, también con fecha-hora y entre meses y años', () => {
    expect(diasEntre('2026-12-01', '2026-12-31')).toBe(30);
    expect(diasEntre('2026-11-30', '2026-12-31T23:59:00.000Z')).toBe(31);
    expect(diasEntre('2026-12-20T10:00:00.000Z', '2027-01-05')).toBe(16);
  });
  it('avisa con más de 30 días, no con 30 ni menos', () => {
    expect(DIAS_TARIFA_DESACTUALIZADA).toBe(30);
    expect(tarifaAntigua(v('2026-11-04'), '2026-12-04T10:00:00.000Z')).toEqual({ desactualizada: false, dias: 30 });
    expect(tarifaAntigua(v('2026-11-03'), '2026-12-04T10:00:00.000Z')).toEqual({ desactualizada: true, dias: 31 });
    expect(tarifaAntigua(v('2026-12-02'), '2026-12-04T10:00:00.000Z').desactualizada).toBe(false);
    expect(tarifaAntigua(v('2025-12-04'), '2026-12-04T10:00:00.000Z').desactualizada).toBe(true);
  });
  it('sin fecha registrada no se afirma nada; el texto lleva la fecha y los días', () => {
    expect(tarifaAntigua(null, '2026-12-04')).toEqual({ desactualizada: false, dias: null });
    expect(tarifaAntigua(v(null), '2026-12-04')).toEqual({ desactualizada: false, dias: null });
    expect(avisoTarifaAntigua(v('2026-12-02'), '2026-12-04')).toBeNull();
    expect(avisoTarifaAntigua(v('2026-10-20'), '2026-12-04')).toBe(
      'Tarifa desactualizada: la versión vigente es del 20/10/2026, hace 45 días. Los precios pueden haber cambiado.',
    );
  });
});

describe('envío con precios cambiados desde la revisión', () => {
  const id = 'fansa-deroma:DER-1001';
  const conCarrito = (): EstadoDemo => {
    const e = estadoMinimo();
    return { ...e, carritos: { ...e.carritos, berroa: anadirAlCarrito([], prod(id, base), 2).carrito } };
  };
  const datos = (productos: Record<string, Producto>, preciosRevisados?: Record<string, number>) => ({
    productos,
    proveedores: base.proveedores,
    gardenId: 'berroa',
    nota: null,
    el: EL,
    por: 'Berroa Garden',
    preciosRevisados,
  });
  const subido = (factor: number): Record<string, Producto> => ({ ...base.productos, [id]: { ...base.productos[id]!, precioNeto: base.productos[id]!.precioNeto * factor } });

  it('si el precio no ha cambiado desde la revisión, el envío funciona y vacía el carrito', () => {
    const e = conCarrito();
    const huella = huellaPrecios(e.carritos.berroa!, base.productos);
    const r = enviarCarrito(e, datos(base.productos, huella));
    expect(r.estado.carritos.berroa).toEqual([]);
    expect(r.solicitud.estado).toBe('recibida');
  });
  it('si cambia, falla con «Revisa los precios actualizados» y no toca el estado; al volver a revisar, envía con el precio nuevo', () => {
    const e = conCarrito();
    const huella = huellaPrecios(e.carritos.berroa!, base.productos);
    const nuevos = subido(1.05);
    expect(() => enviarCarrito(e, datos(nuevos, huella))).toThrow(PreciosCambiadosError);
    expect(() => enviarCarrito(e, datos(nuevos, huella))).toThrow(MENSAJE_PRECIOS_CAMBIADOS);
    expect(e.solicitudes).toHaveLength(estadoMinimo().solicitudes.length);
    expect(lineasConPrecioCambiado(huella, e.carritos.berroa!, nuevos)).toEqual([id]);
    const r = enviarCarrito(e, datos(nuevos, huellaPrecios(e.carritos.berroa!, nuevos)));
    expect(r.solicitud.bloques[0]!.lineas[0]!.precioNetoUnidad).toBe(nuevos[id]!.precioNeto);
  });
  it('también con una bajada, con otro artículo y sin revisión previa (sin huella no se exige)', () => {
    const otro = 'fansa-deroma:DER-1002';
    const e = estadoMinimo();
    const carrito = anadirAlCarrito([], prod(otro, base), 1).carrito;
    const conOtro: EstadoDemo = { ...e, carritos: { ...e.carritos, berroa: carrito } };
    const huella = huellaPrecios(carrito, base.productos);
    const barato = { ...base.productos, [otro]: { ...base.productos[otro]!, precioNeto: base.productos[otro]!.precioNeto * 0.98 } };
    expect(() => enviarCarrito(conOtro, datos(barato, huella))).toThrow(MENSAJE_PRECIOS_CAMBIADOS);
    expect(() => enviarCarrito(conOtro, datos(barato))).not.toThrow();
  });
});

describe('guion: catálogo filtrado a lo nuevo y perfiles', () => {
  const usuarios = [
    { id: 'usr-berroa', rol: 'socio', gardenId: 'berroa' },
    { id: 'usr-cornella', rol: 'socio', gardenId: 'cornella' },
    { id: 'usr-central', rol: 'central', gardenId: null },
  ];
  it('el perfil del guion se resuelve en el dominio: Central, o el socio del garden del guion', () => {
    expect(usuarioDelPerfil('central', usuarios, 'berroa')?.id).toBe('usr-central');
    expect(usuarioDelPerfil('socio', usuarios, 'berroa')?.id).toBe('usr-berroa');
    expect(usuarioDelPerfil('socio', usuarios, 'cornella')?.id).toBe('usr-cornella');
    expect(usuarioDelPerfil('socio', usuarios, 'otro')).toBeUndefined();
  });
  it('«Ir» al paso 3 abre el catálogo con el filtro de novedades solo si hay una tarifa nueva publicada', () => {
    const e = estadoMinimo();
    expect(destinoPaso('pedir', e, PROV).ruta).toBe(`/socio/proveedor/${PROV}`);
    const v1 = e.catalogos[PROV]!.versiones[0]!;
    const publicada: EstadoDemo = { ...e, catalogos: { ...e.catalogos, [PROV]: { ...e.catalogos[PROV]!, versiones: [v1, { ...v1, numero: 2 }] } } };
    expect(destinoPaso('pedir', publicada, PROV).ruta).toBe(`/socio/proveedor/${PROV}?novedades=1`);
    expect(destinoPaso('pedir', publicada, 'coplant').ruta).toBe('/socio/proveedor/coplant');
  });
  it('filtrarNovedades deja solo «Nuevo precio» y «Novedad» de la versión vigente y respeta el orden', () => {
    const p = (id: string) => prod(id, base);
    const a = { ...p('fansa-deroma:DER-1001'), cambioPrecioEnVersion: 2, altaEnVersion: null };
    const b = { ...p('fansa-deroma:DER-1002'), cambioPrecioEnVersion: null, altaEnVersion: 2 };
    const c = { ...p('fansa-deroma:DER-1003'), cambioPrecioEnVersion: 1, altaEnVersion: null };
    const v = (numero: number): VersionCatalogo => ({ numero, publicadaEl: null, publicadaPor: 'x', loteId: null, resumen: { altas: 0, cambios: 0, pendientes: 0, excluidas: 0 } });
    expect(filtrarNovedades([c, a, b], v(2)).map((x) => x.id)).toEqual([a.id, b.id]);
    expect(filtrarNovedades([a, b], v(1))).toEqual([]);
    expect(filtrarNovedades([a, b], null)).toEqual([]);
  });
});
