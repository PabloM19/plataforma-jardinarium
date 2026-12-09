import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { cargarSemillaPortal } from '../data/cargar-semilla';
import { DISPONIBLES_VIVERO } from '../data/disponibles-vivero';
import { actorDe, usuarioPorId } from '../data/escenario-demo';
import type { SemillaPortal } from '../data/esquema-semilla';
import {
  anadirAlCarrito,
  fijarFormatos,
  quitarDelCarrito,
  reconocerPrecios,
} from '../domain/carrito';
import { productosVigentes, publicarLote as publicarLoteDominio } from '../domain/catalogo';
import { acumular, fijarEnBorrador, pasarAPedido, resolverCodigo, type ResultadoCodigo } from '../domain/escaner';
import { construirBaseDemo, ESQUEMA_ESTADO, estadoInicialDesdeBase, estadoVacio } from '../domain/estado-inicial';
import {
  aceptarSinIncidencia,
  crearLote,
  decidirFila,
  descartarLote,
  exigirSinLoteEnCurso,
  iniciarRevision,
  retirarArchivo,
  sustituirArchivo,
  type DatosArchivo,
} from '../domain/lote-simulado';
import { crearPedidoCampana, type SeleccionCampana } from '../domain/pedidos-campana';
import { cambiarEstadoPedido as cambiarEstadoPedidoDominio, reenviarPedido as reenviarPedidoDominio } from '../domain/pedidos-proveedor';
import {
  ajustarLinea,
  anadirNota,
  cambiarEstado,
  confirmarPorte,
  enviarCarrito,
  repetirPedido,
  type HuellaPrecios,
} from '../domain/solicitudes';
import type {
  BaseCatalogo,
  Cent,
  DecisionFila,
  EstadoDemo,
  EstadoPedidoProveedor,
  EstadoSolicitud,
  LineaCarrito,
  Lote,
  PedidoCampana,
  Producto,
  Rol,
  Solicitud,
} from '../domain/tipos';

export interface StoreDemo {
  /** Estado mutable y persistido. */
  estado: EstadoDemo;
  /** Base derivada de la semilla (NO persistida). null mientras se carga. */
  base: BaseCatalogo | null;
  listo: boolean;

  /** Construye la base con la semilla dada y reinicia si el esquema o la semilla no coinciden. */
  iniciar: (semilla: SemillaPortal) => void;
  /** Carga la semilla real (chunk aparte) y llama a `iniciar`. */
  cargarSemilla: () => Promise<void>;
  reiniciar: () => void;

  entrar: (usuarioId: string) => void;
  salir: () => void;
  setModo: (modo: EstadoDemo['modo']) => void;

  // Socio (el garden sale de la sesión)
  anadirAlCarrito: (productoId: string, formatos: number) => { aviso: string | null; anadidos: number };
  fijarFormatos: (productoId: string, formatos: number) => { aviso: string | null };
  quitarDelCarrito: (productoId: string) => void;
  vaciarCarrito: () => void;
  reconocerPrecios: () => void;
  enviarSolicitud: (nota: string | null, preciosRevisados?: HuellaPrecios) => Solicitud;
  repetirPedido: (solicitudId: string) => { avisos: string[] };

  /** El socio envía a Central un pedido de campaña (el precio de cada línea es el que muestra la campaña). */
  enviarPedidoCampana: (campanaId: string, lineas: readonly SeleccionCampana[]) => PedidoCampana;

  // Pedido por escáner (borrador por garden; solo socios)
  /** Lee un código: un artículo único se suma al borrador; con varios, `elegido` decide cuál. Solo Brico y Deco. */
  /** `anadido` es true solo si la lectura ha sumado un formato al borrador (con el artículo en su máximo, no). */
  leerCodigo: (codigo: string, elegido?: string) => { resultado: ResultadoCodigo; aviso: string | null; anadido: boolean };
  fijarBorrador: (productoId: string, formatos: number) => { aviso: string | null };
  quitarDeBorrador: (productoId: string) => void;
  vaciarBorrador: () => void;
  pasarBorradorAPedido: () => { avisos: string[] };

  // Central
  cambiarEstadoSolicitud: (id: string, nuevo: EstadoSolicitud) => void;
  ajustarLineaSolicitud: (id: string, productoId: string, formatos: number, motivo: string) => void;
  anadirNotaSolicitud: (id: string, texto: string) => void;
  /** Central confirma el porte pendiente de un proveedor (importe en céntimos; el dominio lo valida). */
  confirmarPorteSolicitud: (id: string, proveedorId: string, importe: Cent) => void;
  crearLote: (p: { proveedorId: string; tipoCarga: Lote['tipoCarga']; fechaDocumento: string | null; archivos: DatosArchivo[] }) => Lote;
  retirarArchivo: (loteId: string, archivoId: string) => void;
  sustituirArchivo: (loteId: string, archivoId: string, nuevo: DatosArchivo) => void;
  iniciarRevision: (loteId: string) => void;
  descartarLote: (loteId: string) => void;
  decidirFila: (loteId: string, filaId: string, decision: DecisionFila, correccion?: Partial<Producto> | null) => void;
  aceptarSinIncidencia: (loteId: string) => void;
  publicarLote: (loteId: string) => void;
  /** Central cambia el estado de un pedido a proveedor (solo hacia delante). */
  cambiarEstadoPedido: (numero: string, estado: EstadoPedidoProveedor) => void;
  /** Central anota un reenvío al proveedor (en la demo no se envía correo). */
  reenviarPedido: (numero: string) => void;
  /** Central actualiza el disponible de un vivero (simulado): la fecha pasa a ser la de ahora. */
  actualizarDisponible: (origenId: string) => void;
}

export interface OpcionesStore {
  /** Reloj inyectable (los eventos nuevos usan el real). */
  reloj?: () => string;
  esquema?: number;
  nombre?: string;
  storage?: Storage;
}

/**
 * Fábrica del store (para poder probar el cambio de esquema y el reloj). Las acciones son finas:
 * leen el estado, llaman a `domain/` y guardan. Solo se persiste `estado`.
 */
export function crearStoreDemo(opciones: OpcionesStore = {}) {
  const reloj = opciones.reloj ?? (() => new Date().toISOString());
  const esquema = opciones.esquema ?? ESQUEMA_ESTADO;

  return create<StoreDemo>()(
    persist(
      (set, get) => {
        const baseOError = () => {
          const b = get().base;
          if (!b) throw new Error('La semilla todavía no está cargada');
          return b;
        };
        const productos = () => productosVigentes(baseOError(), get().estado.overrides);
        const muta = (f: (e: EstadoDemo) => EstadoDemo) => set((s) => ({ estado: f(s.estado) }));
        const usuario = () => {
          const id = get().estado.sesion?.usuarioId;
          const u = id ? usuarioPorId(id) : undefined;
          if (!u) throw new Error('No hay sesión iniciada');
          return u;
        };
        const socio = () => {
          const u = usuario();
          if (u.rol !== 'socio' || !u.gardenId) throw new Error('Acción solo para socios');
          return { u, gardenId: u.gardenId };
        };
        const central = () => {
          const u = usuario();
          if (u.rol !== ('central' satisfies Rol)) throw new Error('Acción solo para Central');
          return u;
        };
        const cambiarSolicitud = (id: string, f: (s: Solicitud) => Solicitud) =>
          muta((e) => {
            if (!e.solicitudes.some((s) => s.id === id)) throw new Error('Solicitud no encontrada');
            return { ...e, solicitudes: e.solicitudes.map((s) => (s.id === id ? f(s) : s)) };
          });
        const cambiarLote = (id: string, f: (l: Lote) => Lote) =>
          muta((e) => {
            if (!e.lotes.some((l) => l.id === id)) throw new Error('Lote no encontrado');
            return { ...e, lotes: e.lotes.map((l) => (l.id === id ? f(l) : l)) };
          });
        const carritoActual = (e: EstadoDemo, gardenId: string) => e.carritos[gardenId] ?? [];
        /** Único punto que escribe un carrito: guarda también cuándo lo tocó el garden (lo que ve Central). */
        const guardarCarrito = (e: EstadoDemo, gardenId: string, carrito: LineaCarrito[]): EstadoDemo => ({
          ...e,
          carritos: { ...e.carritos, [gardenId]: carrito },
          carritosActualizadosEl: { ...e.carritosActualizadosEl, [gardenId]: reloj() },
        });
        const borradorActual = (e: EstadoDemo, gardenId: string) => e.borradoresEscaner[gardenId] ?? [];
        const producto = (id: string) => {
          const p = productos()[id];
          if (!p || !p.publicado) throw new Error('Producto no disponible en el catálogo');
          return p;
        };

        return {
          estado: estadoVacio(esquema),
          base: null,
          listo: false,

          iniciar: (semilla) => {
            const base = construirBaseDemo(semilla);
            const actual = get().estado;
            const valido = actual.esquemaVersion === esquema && actual.semillaHash === base.semillaHash;
            set({
              base,
              listo: true,
              estado: valido ? actual : { ...estadoInicialDesdeBase(base, actual.modo), esquemaVersion: esquema },
            });
          },
          cargarSemilla: async () => {
            get().iniciar(await cargarSemillaPortal());
          },
          reiniciar: () => {
            const { base, estado } = get();
            if (!base) {
              set({ estado: estadoVacio(esquema, estado.modo) });
              return;
            }
            // Se reconstruye desde la base ya calculada: conserva el modo y cierra la sesión.
            set({ estado: { ...estadoInicialDesdeBase(base, estado.modo), esquemaVersion: esquema } });
          },

          entrar: (usuarioId) => {
            if (!usuarioPorId(usuarioId)) throw new Error('Usuario desconocido');
            muta((e) => ({ ...e, sesion: { usuarioId } }));
          },
          salir: () => muta((e) => ({ ...e, sesion: null })),
          setModo: (modo) => muta((e) => ({ ...e, modo })),

          anadirAlCarrito: (productoId, formatos) => {
            const { gardenId } = socio();
            let aviso: string | null = null;
            let anadidos = 0;
            muta((e) => {
              const r = anadirAlCarrito(carritoActual(e, gardenId), producto(productoId), formatos);
              aviso = r.aviso;
              anadidos = r.anadidos ?? 0;
              return guardarCarrito(e, gardenId, r.carrito);
            });
            return { aviso, anadidos };
          },
          fijarFormatos: (productoId, formatos) => {
            const { gardenId } = socio();
            let aviso: string | null = null;
            muta((e) => {
              const r = fijarFormatos(carritoActual(e, gardenId), producto(productoId), formatos);
              aviso = r.aviso;
              return guardarCarrito(e, gardenId, r.carrito);
            });
            return { aviso };
          },
          quitarDelCarrito: (productoId) => {
            const { gardenId } = socio();
            muta((e) => guardarCarrito(e, gardenId, quitarDelCarrito(carritoActual(e, gardenId), productoId)));
          },
          vaciarCarrito: () => {
            const { gardenId } = socio();
            muta((e) => guardarCarrito(e, gardenId, []));
          },
          reconocerPrecios: () => {
            const { gardenId } = socio();
            const ps = productos();
            muta((e) => guardarCarrito(e, gardenId, reconocerPrecios(carritoActual(e, gardenId), ps)));
          },
          enviarSolicitud: (nota, preciosRevisados) => {
            const { u, gardenId } = socio();
            const b = baseOError();
            const r = enviarCarrito(get().estado, {
              productos: productos(),
              proveedores: b.proveedores,
              gardenId,
              nota,
              el: reloj(),
              por: actorDe(u),
              preciosRevisados,
            });
            set({ estado: r.estado });
            return r.solicitud;
          },
          repetirPedido: (solicitudId) => {
            const { gardenId } = socio();
            const s = get().estado.solicitudes.find((x) => x.id === solicitudId && x.gardenId === gardenId);
            if (!s) throw new Error('Solicitud no encontrada');
            const r = repetirPedido(s, productos());
            const avisos = [...r.avisos];
            muta((e) => {
              let carrito = carritoActual(e, gardenId);
              for (const l of r.lineas) {
                const p = producto(l.productoId);
                const previa = carrito.find((x) => x.productoId === l.productoId);
                const res = anadirAlCarrito(carrito, p, l.formatos);
                if (res.aviso) avisos.push(`«${p.nombre}»: ${res.aviso}`);
                // Una línea que ya estaba conserva el precio que se vio al añadirla (no se borra su «Precio actualizado»).
                const precio = previa?.precioAlAnadir ?? l.precioAlAnadir;
                carrito = res.carrito.map((x) => (x.productoId === l.productoId ? { ...x, precioAlAnadir: precio } : x));
              }
              return guardarCarrito(e, gardenId, carrito);
            });
            return { avisos };
          },

          enviarPedidoCampana: (campanaId, lineas) => {
            const { gardenId } = socio();
            const r = crearPedidoCampana(get().estado, { gardenId, campanaId, lineas, el: reloj() });
            set({ estado: r.estado });
            return r.pedido;
          },

          leerCodigo: (codigo, elegido) => {
            const { gardenId } = socio();
            const b = baseOError();
            const resultado = resolverCodigo(codigo, productos(), b.proveedores);
            const objetivo =
              resultado.tipo === 'unico'
                ? resultado.producto
                : resultado.tipo === 'varios' && elegido
                  ? resultado.productos.find((p) => p.id === elegido)
                  : undefined;
            if (!objetivo) return { resultado, aviso: null, anadido: false };
            let aviso: string | null = null;
            let anadido = false;
            muta((e) => {
              const r = acumular(borradorActual(e, gardenId), objetivo);
              aviso = r.aviso;
              anadido = r.anadido;
              return { ...e, borradoresEscaner: { ...e.borradoresEscaner, [gardenId]: r.borrador } };
            });
            return { resultado: { tipo: 'unico', producto: objetivo }, aviso, anadido };
          },
          fijarBorrador: (productoId, formatos) => {
            const { gardenId } = socio();
            let aviso: string | null = null;
            muta((e) => {
              const r = fijarEnBorrador(borradorActual(e, gardenId), producto(productoId), formatos);
              aviso = r.aviso;
              return { ...e, borradoresEscaner: { ...e.borradoresEscaner, [gardenId]: r.borrador } };
            });
            return { aviso };
          },
          quitarDeBorrador: (productoId) => {
            const { gardenId } = socio();
            muta((e) => ({
              ...e,
              borradoresEscaner: { ...e.borradoresEscaner, [gardenId]: borradorActual(e, gardenId).filter((l) => l.productoId !== productoId) },
            }));
          },
          vaciarBorrador: () => {
            const { gardenId } = socio();
            muta((e) => ({ ...e, borradoresEscaner: { ...e.borradoresEscaner, [gardenId]: [] } }));
          },
          pasarBorradorAPedido: () => {
            const { gardenId } = socio();
            const ps = productos();
            let avisos: string[] = [];
            muta((e) => {
              const r = pasarAPedido(carritoActual(e, gardenId), borradorActual(e, gardenId), ps);
              avisos = r.avisos;
              return { ...guardarCarrito(e, gardenId, r.carrito), borradoresEscaner: { ...e.borradoresEscaner, [gardenId]: [] } };
            });
            return { avisos };
          },

          cambiarEstadoSolicitud: (id, nuevo) => {
            const u = central();
            const el = reloj();
            cambiarSolicitud(id, (s) => cambiarEstado(s, nuevo, el, actorDe(u)));
          },
          ajustarLineaSolicitud: (id, productoId, formatos, motivo) => {
            const u = central();
            const el = reloj();
            const ps = productos();
            cambiarSolicitud(id, (s) => ajustarLinea(s, ps, { productoId, formatos, motivo, el, por: actorDe(u) }));
          },
          confirmarPorteSolicitud: (id, proveedorId, importe) => {
            const u = central();
            const el = reloj();
            cambiarSolicitud(id, (s) => confirmarPorte(s, { proveedorId, importe, el, por: actorDe(u) }));
          },
          anadirNotaSolicitud: (id, texto) => {
            const u = usuario();
            const el = reloj();
            cambiarSolicitud(id, (s) => {
              if (u.rol === 'socio' && s.gardenId !== u.gardenId) throw new Error('Solicitud no encontrada');
              return anadirNota(s, texto, el, actorDe(u));
            });
          },
          crearLote: (p) => {
            const u = central();
            const el = reloj();
            const e = get().estado;
            if (!e.catalogos[p.proveedorId]) throw new Error('El proveedor no tiene catálogo vigente');
            exigirSinLoteEnCurso(e.lotes, p.proveedorId);
            const lote = crearLote({ ...p, id: `lote-${e.lotes.length + 1}`, el, por: actorDe(u) });
            muta((x) => ({ ...x, lotes: [...x.lotes, lote] }));
            return lote;
          },
          retirarArchivo: (loteId, archivoId) => {
            central();
            cambiarLote(loteId, (l) => retirarArchivo(l, archivoId));
          },
          sustituirArchivo: (loteId, archivoId, nuevo) => {
            central();
            const el = reloj();
            cambiarLote(loteId, (l) => sustituirArchivo(l, archivoId, nuevo, el));
          },
          iniciarRevision: (loteId) => {
            central();
            const b = baseOError();
            const ps = productos();
            const el = reloj();
            cambiarLote(loteId, (l) => iniciarRevision(l, ps, b.proveedores[l.proveedorId]?.vertical ?? 'brico', el));
          },
          descartarLote: (loteId) => {
            central();
            cambiarLote(loteId, descartarLote);
          },
          decidirFila: (loteId, filaId, decision, correccion = null) => {
            central();
            const ps = productos();
            cambiarLote(loteId, (l) => decidirFila(l, filaId, decision, correccion, ps));
          },
          aceptarSinIncidencia: (loteId) => {
            central();
            cambiarLote(loteId, aceptarSinIncidencia);
          },
          cambiarEstadoPedido: (numero, nuevo) => {
            const u = central();
            const el = reloj();
            const b = baseOError();
            muta((e) => cambiarEstadoPedidoDominio(e, b.proveedores, numero, nuevo, el, actorDe(u)));
          },
          reenviarPedido: (numero) => {
            const u = central();
            const el = reloj();
            const b = baseOError();
            muta((e) => reenviarPedidoDominio(e, b.proveedores, numero, el, actorDe(u)));
          },
          actualizarDisponible: (origenId) => {
            central();
            if (!DISPONIBLES_VIVERO.some((d) => d.id === origenId)) throw new Error('Origen de disponible desconocido');
            const el = reloj();
            muta((e) => ({ ...e, disponiblesActualizadosEl: { ...e.disponiblesActualizadosEl, [origenId]: el } }));
          },
          publicarLote: (loteId) => {
            const u = central();
            const ps = productos();
            const el = reloj();
            muta((e) => publicarLoteDominio(e, ps, loteId, actorDe(u), el));
          },
        };
      },
      {
        name: opciones.nombre ?? 'jardinarium-demo',
        version: esquema,
        storage: createJSONStorage(() => opciones.storage ?? localStorage),
        partialize: (s) => ({ estado: s.estado }),
        // Cualquier cambio de esquema reinicia: el estado vacío se reconstruye en `iniciar`.
        migrate: () => ({ estado: estadoVacio(esquema) }),
      },
    ),
  );
}

export const useDemo = crearStoreDemo();

/** Productos vigentes (semilla + overrides), memoizados. Vacío mientras no hay semilla. */
export function selectProductos(s: StoreDemo): Record<string, Producto> {
  return s.base ? productosVigentes(s.base, s.estado.overrides) : {};
}
