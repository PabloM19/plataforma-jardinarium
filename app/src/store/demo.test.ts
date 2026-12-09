import { proveedorGuion } from '../data/escenario-demo';
import { semillaMinima } from '../data/semilla-minima';
import { versionVigente } from '../domain/catalogo';
import { ESQUEMA_ESTADO, estadoInicial } from '../domain/estado-inicial';
import { procesarArchivos } from '../domain/lote-simulado';
import { contadoresCentral, pasoGuion, solicitudesDeGarden } from '../domain/selectores';
import { estadoPorte, textoEstadoSolicitud, totalSolicitud } from '../domain/solicitudes';
import { carritosGuardados } from '../domain/carritos-guardados';
import { pedidosAProveedor } from '../domain/pedidos-proveedor';
import { crearStoreDemo, selectProductos } from './demo';

const NOMBRE = 'jardinarium-demo-test';
let reloj = '2026-12-05T10:00:00.000Z';
const nuevo = (o: Parameters<typeof crearStoreDemo>[0] = {}) => crearStoreDemo({ nombre: NOMBRE, reloj: () => reloj, ...o });

beforeEach(() => {
  localStorage.clear();
  reloj = '2026-12-05T10:00:00.000Z';
});

describe('store: persistencia y reinicio', () => {
  it('antes de cargar la semilla no hay base y tras iniciar el estado es el inicial del escenario', () => {
    const s = nuevo();
    expect(s.getState().listo).toBe(false);
    expect(Object.keys(selectProductos(s.getState()))).toHaveLength(0);
    s.getState().iniciar(semillaMinima);
    expect(s.getState().listo).toBe(true);
    expect(s.getState().estado).toEqual(estadoInicial(semillaMinima));
  });
  it('persiste solo el estado mutable, no el catálogo', () => {
    const s = nuevo();
    s.getState().iniciar(semillaMinima);
    const crudo = localStorage.getItem(NOMBRE)!;
    expect(Object.keys(JSON.parse(crudo).state)).toEqual(['estado']);
    expect(crudo).not.toContain('Jardinera Deroma Balcón 60 cm'); // artículo de la semilla fuera del histórico
  });
  it('persistir, cambiar ESQUEMA_ESTADO y rehidratar devuelve el estado inicial', () => {
    const a = nuevo({ esquema: 1 });
    a.getState().iniciar(semillaMinima);
    a.getState().entrar('usr-berroa');
    a.getState().anadirAlCarrito('fansa-deroma:DER-1001', 2);
    expect(a.getState().estado.carritos.berroa).toHaveLength(1);
    // misma versión de esquema: se conserva lo persistido
    const mismo = nuevo({ esquema: 1 });
    mismo.getState().iniciar(semillaMinima);
    expect(mismo.getState().estado.carritos.berroa).toHaveLength(1);
    // esquema distinto: se resetea al inicial
    const b = nuevo({ esquema: 2 });
    expect(b.getState().estado.semillaHash).toBe('');
    b.getState().iniciar(semillaMinima);
    expect(b.getState().estado).toEqual({ ...estadoInicial(semillaMinima), esquemaVersion: 2 });
    expect(b.getState().estado.sesion).toBeNull();
  });
  it('un localStorage del esquema anterior no rompe la demo: se reinicia al inicial con el esquema actual', () => {
    const vieja = nuevo({ esquema: ESQUEMA_ESTADO - 1 });
    vieja.getState().iniciar(semillaMinima);
    vieja.getState().entrar('usr-berroa');
    const actual = nuevo();
    actual.getState().iniciar(semillaMinima);
    expect(actual.getState().estado).toEqual(estadoInicial(semillaMinima));
    expect(actual.getState().estado.esquemaVersion).toBe(ESQUEMA_ESTADO);
    expect(actual.getState().estado.sesion).toBeNull();
  });
  it('si cambia la semilla (semillaHash) se reinicia lo persistido', () => {
    const a = nuevo();
    a.getState().iniciar(semillaMinima);
    a.getState().entrar('usr-berroa');
    a.getState().anadirAlCarrito('fansa-deroma:DER-1001', 2);
    const otra = { ...semillaMinima, articulos: semillaMinima.articulos.map((x, i) => (i === 0 ? { ...x, precioNeto: x.precioNeto * 2 } : x)) };
    const b = nuevo();
    b.getState().iniciar(otra);
    expect(b.getState().estado.carritos.berroa).toEqual([]);
    expect(b.getState().estado.semillaHash).not.toBe(a.getState().estado.semillaHash);
  });
  it('reiniciar() restaura las solicitudes del escenario, vacía los carritos y conserva el modo', () => {
    const s = nuevo();
    s.getState().iniciar(semillaMinima);
    s.getState().setModo('libre');
    s.getState().entrar('usr-berroa');
    s.getState().anadirAlCarrito('fansa-deroma:DER-1001', 2);
    s.getState().enviarSolicitud(null);
    s.getState().anadirAlCarrito('fansa-deroma:DER-1002', 1);
    expect(s.getState().estado.solicitudes).toHaveLength(6);
    s.getState().reiniciar();
    const e = s.getState().estado;
    expect(e.solicitudes).toEqual(estadoInicial(semillaMinima).solicitudes);
    expect(e.contadorSolicitudes).toBe(5);
    expect(Object.values(e.carritos).every((c) => c.length === 0)).toBe(true);
    expect(e.modo).toBe('libre');
    expect(e.sesion).toBeNull();
  });
});

describe('store: recorrido socio ↔ Central', () => {
  function preparado() {
    const s = nuevo();
    s.getState().iniciar(semillaMinima);
    return s;
  }
  it('el socio envía y la solicitud aparece en Central con el contador +1', () => {
    const s = preparado();
    const antes = contadoresCentral(s.getState().estado).recibidas;
    s.getState().entrar('usr-berroa');
    s.getState().anadirAlCarrito('fansa-deroma:DER-1001', 3);
    const sol = s.getState().enviarSolicitud('urgente');
    expect(s.getState().estado.carritos.berroa).toEqual([]);
    s.getState().entrar('usr-central');
    expect(contadoresCentral(s.getState().estado).recibidas).toBe(antes + 1);
    expect(s.getState().estado.solicitudes.at(-1)?.id).toBe(sol.id);
  });
  it('aislamiento: carrito y solicitudes de un garden no se ven en el otro', () => {
    const s = preparado();
    s.getState().entrar('usr-berroa');
    s.getState().anadirAlCarrito('fansa-deroma:DER-1001', 1);
    s.getState().entrar('usr-cornella');
    expect(s.getState().estado.carritos.cornella).toEqual([]);
    expect(() => s.getState().repetirPedido(solicitudesDeGarden(s.getState().estado, 'berroa')[0]!.id)).toThrow(/no encontrada/);
  });
  it('los roles se respetan: un socio no tramita y Central no pide', () => {
    const s = preparado();
    const id = s.getState().estado.solicitudes[0]!.id;
    expect(() => s.getState().cambiarEstadoSolicitud(id, 'en_revision')).toThrow(/sesión/);
    s.getState().entrar('usr-berroa');
    expect(() => s.getState().cambiarEstadoSolicitud(id, 'en_revision')).toThrow(/Central/);
    s.getState().entrar('usr-central');
    expect(() => s.getState().anadirAlCarrito('fansa-deroma:DER-1001', 1)).toThrow(/socios/);
  });
  it('Central tramita, ajusta y anota; el socio ve los eventos y el total recalculado', () => {
    const s = preparado();
    s.getState().entrar('usr-berroa');
    s.getState().anadirAlCarrito('fansa-deroma:DER-1001', 3);
    const sol = s.getState().enviarSolicitud(null);
    s.getState().entrar('usr-central');
    s.getState().cambiarEstadoSolicitud(sol.id, 'en_revision');
    s.getState().ajustarLineaSolicitud(sol.id, 'fansa-deroma:DER-1001', 2, 'Sin stock');
    s.getState().anadirNotaSolicitud(sol.id, 'Sale el lunes');
    s.getState().cambiarEstadoSolicitud(sol.id, 'tramitada');
    s.getState().entrar('usr-berroa');
    const vista = solicitudesDeGarden(s.getState().estado, 'berroa').find((x) => x.id === sol.id)!;
    expect(vista.estado).toBe('tramitada');
    expect(vista.eventos.map((e) => e.tipo)).toEqual(['creada', 'estado', 'ajuste', 'nota', 'estado']);
    expect(vista.bloques[0]!.lineas[0]).toMatchObject({ formatosSolicitados: 3, formatosActuales: 2 });
    expect(totalSolicitud(vista)).toBeLessThan(totalSolicitud(sol));
    expect(() => s.getState().anadirNotaSolicitud(sol.id, 'tarde')).toThrow(/tramitada/);
  });
  it('Central confirma un porte; un socio y una sesión sin abrir no pueden, y el dominio rechaza el resto', () => {
    const s = preparado();
    s.getState().entrar('usr-berroa');
    s.getState().anadirAlCarrito('fiskars-gerber:FIS-2001', 1);
    const sol = s.getState().enviarSolicitud(null);
    s.getState().salir();
    expect(() => s.getState().confirmarPorteSolicitud(sol.id, 'fiskars-gerber', 3500)).toThrow(/sesión/);
    s.getState().entrar('usr-berroa');
    expect(() => s.getState().confirmarPorteSolicitud(sol.id, 'fiskars-gerber', 3500)).toThrow(/Central/);
    s.getState().entrar('usr-central');
    // Recibida: todavía no se confirma.
    expect(() => s.getState().confirmarPorteSolicitud(sol.id, 'fiskars-gerber', 3500)).toThrow(/revisión o tramitada/);
    s.getState().cambiarEstadoSolicitud(sol.id, 'en_revision');
    expect(() => s.getState().confirmarPorteSolicitud(sol.id, 'fiskars-gerber', -100)).toThrow();
    expect(() => s.getState().confirmarPorteSolicitud(sol.id, 'fiskars-gerber', 12.5)).toThrow();
    s.getState().cambiarEstadoSolicitud(sol.id, 'tramitada');
    const pendiente = s.getState().estado.solicitudes.find((x) => x.id === sol.id)!;
    expect(textoEstadoSolicitud(pendiente)).toMatch(/^Tramitada · porte de .+ pendiente$/);
    s.getState().confirmarPorteSolicitud(sol.id, 'fiskars-gerber', 3500);
    s.getState().entrar('usr-berroa');
    const vista = solicitudesDeGarden(s.getState().estado, 'berroa').find((x) => x.id === sol.id)!;
    expect(estadoPorte(vista.bloques[0]!)).toBe('confirmado');
    expect(textoEstadoSolicitud(vista)).toBe('Tramitada');
    expect(vista.eventos.at(-1)).toMatchObject({ tipo: 'porte', por: 'Central de compras' });
    expect(() => s.getState().confirmarPorteSolicitud(sol.id, 'fiskars-gerber', 100)).toThrow(/Central/);
  });
  it('hilo completo: carga, revisión, publicación, pedido con precio nuevo y tramitación recorren los 4 pasos del guion', () => {
    const s = preparado();
    const paso = () => pasoGuion(s.getState().estado, proveedorGuion).map((p) => p.hecho);
    expect(paso()).toEqual([false, false, false, false]);
    s.getState().entrar('usr-central');
    const lote = s.getState().crearLote({ proveedorId: proveedorGuion, tipoCarga: 'tarifa', fechaDocumento: null, archivos: [{ nombre: 'tarifa.xlsx', tamano: 2048 }] });
    expect(paso()).toEqual([true, false, false, false]);
    expect(contadoresCentral(s.getState().estado).lotesPorRevisar).toBe(1);
    expect(() => s.getState().iniciarRevision(lote.id)).toThrow(/listo/);
    reloj = '2026-12-05T10:05:00.000Z';
    s.getState().iniciarRevision(lote.id);
    s.getState().aceptarSinIncidencia(lote.id);
    s.getState().publicarLote(lote.id);
    expect(paso()).toEqual([true, true, false, false]);
    const vigente = versionVigente(s.getState().estado.catalogos, proveedorGuion)!;
    expect(vigente.numero).toBe(2);
    expect(contadoresCentral(s.getState().estado).lotesPorRevisar).toBe(0);

    const cambiado = Object.values(selectProductos(s.getState())).find((p) => p.cambioPrecioEnVersion === 2)!;
    expect(cambiado.precioAnterior).not.toBe(cambiado.precioNeto);
    s.getState().entrar('usr-berroa');
    s.getState().anadirAlCarrito(cambiado.id, 1);
    const sol = s.getState().enviarSolicitud(null);
    expect(sol.bloques[0]!.lineas[0]!.versionTarifa).toBe(2);
    expect(sol.bloques[0]!.lineas[0]!.precioNetoUnidad).toBe(cambiado.precioNeto);
    expect(paso()).toEqual([true, true, true, false]);
    s.getState().entrar('usr-central');
    s.getState().cambiarEstadoSolicitud(sol.id, 'en_revision');
    s.getState().cambiarEstadoSolicitud(sol.id, 'tramitada');
    expect(paso()).toEqual([true, true, true, true]);
    s.getState().reiniciar();
    expect(pasoGuion(s.getState().estado, proveedorGuion).map((p) => p.hecho)).toEqual([false, false, false, false]);
  });
  it('el progreso del lote sobrevive a recargar (se deriva de inicioEl, no de un temporizador)', () => {
    const s = preparado();
    s.getState().entrar('usr-central');
    const lote = s.getState().crearLote({ proveedorId: 'coplant', tipoCarga: 'tarifa', fechaDocumento: null, archivos: [{ nombre: 'a.pdf', tamano: 5 }, { nombre: 'b.exe', tamano: 5 }] });
    const recargado = nuevo();
    recargado.getState().iniciar(semillaMinima);
    const l = recargado.getState().estado.lotes[0]!;
    expect(l.id).toBe(lote.id);
    expect(procesarArchivos(l.archivos, '2026-12-05T10:00:00.500Z').map((a) => a.estado)).toEqual(['analizando', 'error']);
    expect(procesarArchivos(l.archivos, '2026-12-05T10:01:00.000Z').map((a) => a.estado)).toEqual(['procesado', 'error']);
  });
  it('repetirPedido carga las líneas con el precio vigente y devuelve los avisos', () => {
    const s = preparado();
    s.getState().entrar('usr-berroa');
    const tramitada = solicitudesDeGarden(s.getState().estado, 'berroa').find((x) => x.numero === 'SOL-2026-0002')!;
    const r = s.getState().repetirPedido(tramitada.id);
    const carrito = s.getState().estado.carritos.berroa!;
    const lineas = tramitada.bloques.flatMap((b) => b.lineas);
    expect(carrito.map((l) => l.productoId).sort()).toEqual(lineas.map((l) => l.productoId).sort());
    // Solo avisa de las líneas que Central ajustó (se añade la cantidad tramitada, no la solicitada).
    const ajustadas = lineas.filter((l) => l.formatosActuales !== l.formatosSolicitados && l.formatosActuales > 0);
    expect(ajustadas.length).toBeGreaterThan(0);
    expect(r.avisos).toEqual(
      ajustadas.map((l) => `${l.nombre}: se añade la cantidad tramitada (${l.formatosActuales}), no la solicitada (${l.formatosSolicitados}).`),
    );
    const ps = selectProductos(s.getState());
    for (const l of carrito) expect(l.precioAlAnadir).toBe(ps[l.productoId]!.precioNeto);
  });
  it('no admite dos lotes en curso del mismo proveedor', () => {
    const s = preparado();
    s.getState().entrar('usr-central');
    const datos = { proveedorId: proveedorGuion, tipoCarga: 'tarifa' as const, fechaDocumento: null, archivos: [{ nombre: 't.xlsx', tamano: 5 }] };
    s.getState().crearLote(datos);
    expect(() => s.getState().crearLote(datos)).toThrow(/en curso/);
    expect(() => s.getState().crearLote({ ...datos, proveedorId: 'coplant' })).not.toThrow();
  });
  it('repetirPedido sobre una línea que ya está en el carrito respeta el tope y avisa', () => {
    const s = preparado();
    s.getState().entrar('usr-berroa');
    // COP-3001 está en la tramitada de Berroa (2 formatos); su disponible es 560 ud = 56 cajas de 10.
    s.getState().anadirAlCarrito('coplant:COP-3001', 55);
    const tramitada = solicitudesDeGarden(s.getState().estado, 'berroa').find((x) => x.numero === 'SOL-2026-0002')!;
    const r = s.getState().repetirPedido(tramitada.id);
    expect(s.getState().estado.carritos.berroa!.find((l) => l.productoId === 'coplant:COP-3001')?.formatos).toBe(56);
    expect(r.avisos.some((a) => a.includes('Central confirma al tramitar'))).toBe(true);
  });
  it('repetirPedido sobre una línea que ya estaba conserva su precioAlAnadir (no borra «Precio actualizado»)', () => {
    const s = preparado();
    s.getState().entrar('usr-berroa');
    s.getState().anadirAlCarrito('fansa-deroma:DER-1001', 1);
    const sol = s.getState().enviarSolicitud(null);
    s.getState().anadirAlCarrito('fansa-deroma:DER-1001', 1);
    // Simula que al añadir la línea el precio era otro (la tarifa ha cambiado después).
    s.setState((st) => ({
      estado: { ...st.estado, carritos: { ...st.estado.carritos, berroa: st.estado.carritos.berroa!.map((l) => ({ ...l, precioAlAnadir: 0.5 })) } },
    }));
    s.getState().repetirPedido(sol.id);
    const linea = s.getState().estado.carritos.berroa!.find((l) => l.productoId === 'fansa-deroma:DER-1001')!;
    expect(linea.formatos).toBe(2);
    expect(linea.precioAlAnadir).toBe(0.5);
  });
});

describe('store: pedido por escáner', () => {
  function preparado() {
    const s = nuevo();
    s.getState().iniciar(semillaMinima);
    s.getState().entrar('usr-berroa');
    return s;
  }
  it('leer suma 1 formato al borrador del garden y pasar lo lleva al pedido y lo vacía', () => {
    const s = preparado();
    s.getState().leerCodigo('der-1001');
    const r = s.getState().leerCodigo('DER-1001');
    expect(r.resultado.tipo).toBe('unico');
    expect(s.getState().estado.borradoresEscaner.berroa).toEqual([{ productoId: 'fansa-deroma:DER-1001', formatos: 2 }]);
    expect(s.getState().estado.carritos.berroa).toEqual([]);
    s.getState().pasarBorradorAPedido();
    expect(s.getState().estado.carritos.berroa!.map((l) => [l.productoId, l.formatos])).toEqual([['fansa-deroma:DER-1001', 2]]);
    expect(s.getState().estado.borradoresEscaner.berroa).toEqual([]);
  });
  it('un código de vivero o inexistente no toca el borrador', () => {
    const s = preparado();
    expect(s.getState().leerCodigo('COP-3001').resultado.tipo).toBe('fuera_de_area');
    expect(s.getState().leerCodigo('zzzz').resultado.tipo).toBe('ninguno');
    expect(s.getState().estado.borradoresEscaner.berroa).toEqual([]);
  });
  it('el borrador es por garden y se reinicia con reiniciar()', () => {
    const s = preparado();
    s.getState().leerCodigo('DER-1001');
    s.getState().entrar('usr-cornella');
    expect(s.getState().estado.borradoresEscaner.cornella).toEqual([]);
    s.getState().leerCodigo('FIS-2001');
    expect(s.getState().estado.borradoresEscaner.berroa).toHaveLength(1);
    s.getState().vaciarBorrador();
    expect(s.getState().estado.borradoresEscaner.cornella).toEqual([]);
    expect(s.getState().estado.borradoresEscaner.berroa).toHaveLength(1);
    s.getState().entrar('usr-berroa');
    s.getState().reiniciar();
    expect(Object.values(s.getState().estado.borradoresEscaner).every((b) => b.length === 0)).toBe(true);
  });
  it('con perfil de Central o sin sesión, las acciones fallan y no tocan ningún borrador', () => {
    const s = preparado();
    s.getState().leerCodigo('DER-1001');
    const antes = s.getState().estado.borradoresEscaner;
    s.getState().entrar('usr-central');
    for (const f of [
      () => s.getState().leerCodigo('DER-1002'),
      () => s.getState().fijarBorrador('fansa-deroma:DER-1001', 5),
      () => s.getState().quitarDeBorrador('fansa-deroma:DER-1001'),
      () => s.getState().vaciarBorrador(),
      () => s.getState().pasarBorradorAPedido(),
    ])
      expect(f).toThrow();
    s.getState().salir();
    expect(() => s.getState().leerCodigo('DER-1002')).toThrow();
    expect(s.getState().estado.borradoresEscaner).toEqual(antes);
  });
  it('fijar a otra cantidad, quitar y elegir entre varios', () => {
    const s = preparado();
    s.getState().leerCodigo('DER-1001');
    s.getState().fijarBorrador('fansa-deroma:DER-1001', 4);
    expect(s.getState().estado.borradoresEscaner.berroa![0]!.formatos).toBe(4);
    s.getState().quitarDeBorrador('fansa-deroma:DER-1001');
    expect(s.getState().estado.borradoresEscaner.berroa).toEqual([]);
    // Un id que no casa con el código no se acepta como elección.
    const r = s.getState().leerCodigo('DER-1001', 'fiskars-gerber:FIS-2001');
    expect(r.resultado.tipo).toBe('unico');
    expect(s.getState().estado.borradoresEscaner.berroa!.map((l) => l.productoId)).toEqual(['fansa-deroma:DER-1001']);
  });
});

describe('store: carritos guardados y pedidos a proveedores', () => {
  function preparado() {
    const s = nuevo();
    s.getState().iniciar(semillaMinima);
    return s;
  }
  it('cada acción que toca el carrito guarda cuándo lo hizo el garden; reiniciar lo borra y enviar no deja carrito', () => {
    const s = preparado();
    expect(s.getState().estado.carritosActualizadosEl).toEqual({});
    s.getState().entrar('usr-berroa');
    s.getState().anadirAlCarrito('fansa-deroma:DER-1001', 1);
    expect(s.getState().estado.carritosActualizadosEl).toEqual({ berroa: reloj });
    reloj = '2026-12-05T11:00:00.000Z';
    s.getState().fijarFormatos('fansa-deroma:DER-1001', 2);
    expect(s.getState().estado.carritosActualizadosEl.berroa).toBe(reloj);
    reloj = '2026-12-05T12:00:00.000Z';
    s.getState().quitarDelCarrito('fansa-deroma:DER-1001');
    expect(s.getState().estado.carritosActualizadosEl.berroa).toBe(reloj);
    // El garden de al lado no se toca.
    expect(s.getState().estado.carritosActualizadosEl.cornella).toBeUndefined();
    s.getState().reiniciar();
    expect(s.getState().estado.carritosActualizadosEl).toEqual({});
  });
  it('lo que Berroa deja a medias lo lee Central y desaparece al enviarlo', () => {
    const s = preparado();
    s.getState().entrar('usr-berroa');
    s.getState().anadirAlCarrito('fansa-deroma:DER-1001', 1);
    const productos = selectProductos(s.getState());
    const proveedores = s.getState().base!.proveedores;
    const filas = () => carritosGuardados(s.getState().estado, productos, proveedores);
    expect(filas()).toHaveLength(1);
    expect(filas()[0]).toMatchObject({ gardenId: 'berroa', proveedorId: 'fansa-deroma', area: 'deco' });
    s.getState().enviarSolicitud(null);
    expect(filas()).toEqual([]);
  });
  it('tramitar una solicitud crea sus pedidos en «Enviado al proveedor»; Central cambia el estado y reenvía, el socio no', () => {
    const s = preparado();
    s.getState().entrar('usr-berroa');
    s.getState().anadirAlCarrito('fansa-deroma:DER-1001', 2);
    const sol = s.getState().enviarSolicitud(null);
    const pedidos = () => pedidosAProveedor(s.getState().estado, s.getState().base!.proveedores).filter((p) => p.solicitudId === sol.id);
    s.getState().entrar('usr-central');
    expect(pedidos()).toEqual([]);
    s.getState().cambiarEstadoSolicitud(sol.id, 'en_revision');
    expect(pedidos()).toEqual([]);
    s.getState().cambiarEstadoSolicitud(sol.id, 'tramitada');
    const [p] = pedidos();
    expect(p).toMatchObject({ estado: 'enviado', gardenId: 'berroa' });
    s.getState().cambiarEstadoPedido(p!.numero, 'confirmado');
    s.getState().reenviarPedido(p!.numero);
    expect(pedidos()[0]).toMatchObject({ estado: 'confirmado' });
    expect(pedidos()[0]!.eventos.map((e) => e.tipo)).toEqual(['estado', 'reenvio']);
    // Un socio no puede ejecutar ninguna de las dos acciones, ni sin sesión.
    s.getState().entrar('usr-berroa');
    expect(() => s.getState().cambiarEstadoPedido(p!.numero, 'servido')).toThrow(/Central/);
    expect(() => s.getState().reenviarPedido(p!.numero)).toThrow(/Central/);
    s.getState().salir();
    expect(() => s.getState().cambiarEstadoPedido(p!.numero, 'servido')).toThrow(/sesión/);
    expect(pedidos()[0]!.estado).toBe('confirmado');
  });
  it('enviarPedidoCampana: el socio envía y aparece en el estado; Central no puede y reiniciar lo deja como al principio', () => {
    const s = preparado();
    const antes = s.getState().estado.pedidosCampana.length;
    const lineas = [{ propuestaId: 'FEB 02', formato: '1 CC', cantidad: 2 }];
    s.getState().entrar('usr-central');
    expect(() => s.getState().enviarPedidoCampana('cc-primavera-verano-2027', lineas)).toThrow(/solo para socios/);
    s.getState().entrar('usr-berroa');
    const p = s.getState().enviarPedidoCampana('cc-primavera-verano-2027', lineas);
    expect(p.numero).toBe(`CAM-2026-${String(antes + 1).padStart(4, '0')}`);
    expect(p.gardenId).toBe('berroa');
    expect(p.lineas[0]).toMatchObject({ precio: 71238, cantidad: 2 });
    expect(s.getState().estado.pedidosCampana).toHaveLength(antes + 1);
    s.getState().reiniciar();
    expect(s.getState().estado.pedidosCampana).toHaveLength(antes);
  });
  it('actualizarDisponible: Central pone la fecha de ahora; un socio no puede, un origen desconocido falla y reiniciar lo restaura', () => {
    const s = preparado();
    const antes = s.getState().estado.disponiblesActualizadosEl.coplant;
    expect(antes).toBe('2026-12-04T12:00:00.000Z');
    s.getState().entrar('usr-berroa');
    expect(() => s.getState().actualizarDisponible('coplant')).toThrow(/Central/);
    s.getState().entrar('usr-central');
    expect(() => s.getState().actualizarDisponible('inexistente')).toThrow(/desconocido/);
    s.getState().actualizarDisponible('coplant');
    expect(s.getState().estado.disponiblesActualizadosEl.coplant).toBe(reloj);
    expect(s.getState().estado.disponiblesActualizadosEl.corma).toBe('2026-12-05T12:00:00.000Z');
    s.getState().reiniciar();
    expect(s.getState().estado.disponiblesActualizadosEl.coplant).toBe(antes);
  });
  it('cambiarEstadoPedido lanza con un número inexistente y con una transición hacia atrás', () => {
    const s = preparado();
    s.getState().entrar('usr-central');
    expect(() => s.getState().cambiarEstadoPedido('PED-9999-0001-1', 'servido')).toThrow(/no encontrado/);
    expect(() => s.getState().cambiarEstadoPedido('PED-2026-0001-1', 'enviado')).toThrow(/Transición/);
    expect(() => s.getState().reenviarPedido('PED-9999-0001-1')).toThrow(/no encontrado/);
  });
  it('el seguimiento y la hora de los carritos sobreviven a recargar y se pierden al cambiar de esquema', () => {
    const a = nuevo();
    a.getState().iniciar(semillaMinima);
    a.getState().entrar('usr-central');
    a.getState().cambiarEstadoPedido('PED-2026-0005-1', 'confirmado');
    const b = nuevo();
    b.getState().iniciar(semillaMinima);
    expect(b.getState().estado.seguimientoPedidos['PED-2026-0005-1']).toHaveLength(1);
    const c = nuevo({ esquema: ESQUEMA_ESTADO + 1 });
    c.getState().iniciar(semillaMinima);
    expect(c.getState().estado.seguimientoPedidos['PED-2026-0005-1']).toBeUndefined();
  });
});
