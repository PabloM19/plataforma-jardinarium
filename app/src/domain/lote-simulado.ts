import { formatPrecio } from './dinero';
import type {
  ArchivoLote,
  DecisionFila,
  FilaLote,
  Incidencia,
  Lote,
  Producto,
} from './tipos';

const EXT_HOJA = ['xlsx', 'xlsm', 'xls', 'csv'];
const EXT_IMAGEN = ['png', 'jpg', 'jpeg', 'webp'];

export function clasificarArchivo(nombre: string): ArchivoLote['tipo'] {
  const ext = nombre.toLowerCase().split('.').pop() ?? '';
  if (EXT_HOJA.includes(ext)) return 'hoja';
  if (ext === 'pdf') return 'pdf';
  if (EXT_IMAGEN.includes(ext)) return 'imagen';
  return 'no_admitido';
}

function hashNombre(t: string): number {
  let h = 0;
  for (let i = 0; i < t.length; i++) h = (Math.imul(h, 31) + t.charCodeAt(i)) >>> 0;
  return h;
}

/** Metadatos del archivo (no se lee su contenido). La duración es determinista según el nombre. */
export function crearArchivo(id: string, nombre: string, tamano: number, el: string): ArchivoLote {
  const tipo = clasificarArchivo(nombre);
  const error = tipo === 'no_admitido' ? 'Formato no admitido' : tamano === 0 ? 'El archivo está vacío' : null;
  return {
    id,
    nombre,
    tamano,
    tipo,
    estado: error ? 'error' : 'en_cola',
    inicioEl: error ? null : el,
    duracionMs: error ? 0 : 2000 + (hashNombre(nombre) % 3000),
    error,
  };
}

/** El estado sale del tiempo transcurrido, no de un temporizador: sobrevive a una recarga. */
export function procesarArchivos(archivos: readonly ArchivoLote[], ahora: string): ArchivoLote[] {
  const t = new Date(ahora).getTime();
  return archivos.map((a) => {
    if (a.tipo === 'no_admitido' || a.tamano === 0) {
      return { ...a, estado: 'error', error: a.error ?? (a.tamano === 0 ? 'El archivo está vacío' : 'Formato no admitido') };
    }
    if (a.inicioEl === null) return { ...a, estado: 'en_cola' };
    const transcurrido = t - new Date(a.inicioEl).getTime();
    if (transcurrido < 0) return { ...a, estado: 'en_cola' };
    return { ...a, estado: transcurrido < a.duracionMs ? 'analizando' : 'procesado' };
  });
}

/** Progreso 0–1 de un archivo derivado. */
export function progresoArchivo(a: ArchivoLote, ahora: string): number {
  if (a.estado === 'procesado') return 1;
  if (a.estado !== 'analizando' || a.inicioEl === null || a.duracionMs <= 0) return 0;
  return Math.min(1, Math.max(0, (new Date(ahora).getTime() - new Date(a.inicioEl).getTime()) / a.duracionMs));
}

/** «Revisar» se activa con ≥ 1 procesado y ningún archivo pendiente ni erróneo. */
export function loteListoParaRevisar(lote: Lote, ahora: string): boolean {
  if (lote.estado !== 'procesando') return false;
  const d = procesarArchivos(lote.archivos, ahora);
  return d.length > 0 && d.every((a) => a.estado === 'procesado');
}

function cuenta(prefijo: string, i: number) {
  return `${prefijo}${i}`;
}

const PCT_CICLO = [0.03, 0.05, -0.02];
const PCT_SALTO = 0.24; // > 20 % → incidencia variacion_precio

function redondear4(n: number): number {
  return Math.max(0.0001, Math.round(n * 1e4) / 1e4);
}

function origenFila(i: number, archivos: readonly ArchivoLote[], valorLeido: string): FilaLote['origen'] {
  const utiles = archivos.filter((a) => a.tipo !== 'no_admitido' && a.estado !== 'error');
  const fuentes = utiles.length ? utiles : archivos;
  const a = fuentes[i % Math.max(1, fuentes.length)];
  const archivoId = a?.id ?? 'sin-archivo';
  let ubicacion: string;
  if (a?.tipo === 'pdf') ubicacion = `Pág. ${Math.floor(i / 10) + 1}, región ${(i % 10) + 1}`;
  else if (a?.tipo === 'imagen') ubicacion = `Foto, zona ${i + 1}`;
  else ubicacion = `Hoja Tarifa, fila ${i + 2}, col D`;
  return { archivoId, ubicacion, valorLeido };
}

/**
 * Filas del lote: DETERMINISTA y sin casos por proveedor (orden por referencia).
 * - altas: todos los reservados del proveedor;
 * - cambios: 1 de cada 4 publicados con ciclo +3 %, +5 %, −2 %; el primero salta +24 % (variacion_precio);
 * - la última alta repite un identificador ya publicado (EAN, o referencia si el proveedor no tiene EAN);
 * - la primera alta llega con el formato incompleto (sin pisosPorCarry/plantasPorCarry en planta; sin unidades en brico).
 */
export function generarFilas(
  proveedorId: string,
  productos: Record<string, Producto>,
  archivos: readonly ArchivoLote[],
  vertical: 'brico' | 'planta',
): FilaLote[] {
  const delProveedor = Object.values(productos)
    .filter((p) => p.proveedorId === proveedorId)
    .sort((a, b) => (a.referencia < b.referencia ? -1 : a.referencia > b.referencia ? 1 : 0));
  const altas = delProveedor.filter((p) => !p.publicado);
  const publicados = delProveedor.filter((p) => p.publicado);
  const filas: FilaLote[] = [];
  let i = 0;

  altas.forEach((p, k) => {
    let incidencia: Incidencia | null = null;
    let propuesto: Partial<Producto> = { precioNeto: p.precioNeto, formato: p.formato, equivalencias: p.equivalencias, ean: p.ean, referencia: p.referencia };
    if (altas.length >= 2 && k === 0) {
      incidencia = 'formato_incompleto';
      if (vertical === 'planta') {
        const e = p.equivalencias;
        propuesto = {
          ...propuesto,
          equivalencias: {
            cajasPorPiso: e?.cajasPorPiso ?? null,
            pisosPorCarry: null,
            plantasPorPiso: e?.plantasPorPiso ?? null,
            plantasPorCarry: null,
          },
        };
      } else {
        propuesto = { ...propuesto, formato: { ...p.formato, unidades: 0 } };
      }
    } else if (k === altas.length - 1) {
      incidencia = 'identificador_duplicado';
      const conEan = publicados.find((q) => q.ean);
      if (conEan) propuesto = { ...propuesto, ean: conEan.ean };
      else if (publicados[0]) propuesto = { ...propuesto, referencia: publicados[0].referencia };
    }
    filas.push({
      id: cuenta('fila-', i + 1),
      tipo: 'alta',
      productoId: p.id,
      incidencia,
      anterior: null,
      propuesto,
      origen: origenFila(i, archivos, `${p.referencia} · ${formatPrecio(p.precioNeto)}`),
      decision: 'pendiente',
      correccion: null,
    });
    i++;
  });

  let ciclo = 0;
  publicados.forEach((p, idx) => {
    if (idx % 4 !== 0) return;
    const primero = ciclo === 0;
    const pct = primero ? PCT_SALTO : (PCT_CICLO[(ciclo - 1) % PCT_CICLO.length] ?? 0.03);
    ciclo++;
    const nuevo = redondear4(p.precioNeto * (1 + pct));
    filas.push({
      id: cuenta('fila-', i + 1),
      tipo: 'cambio',
      productoId: p.id,
      incidencia: primero ? 'variacion_precio' : null,
      anterior: { precioNeto: p.precioNeto },
      propuesto: { precioNeto: nuevo },
      origen: origenFila(i, archivos, formatPrecio(nuevo)),
      decision: 'pendiente',
      correccion: null,
    });
    i++;
  });
  return filas;
}

/** Recuentos derivados de las filas (nunca escritos a mano). */
export function recuentosLote(filas: readonly FilaLote[]) {
  return {
    altas: filas.filter((f) => f.tipo === 'alta').length,
    cambios: filas.filter((f) => f.tipo === 'cambio').length,
    incidencias: filas.filter((f) => f.incidencia !== null).length,
  };
}

function reemplazarFila(lote: Lote, filaId: string, cambio: (f: FilaLote) => FilaLote): Lote {
  if (lote.estado !== 'en_revision') throw new Error('El lote no está en revisión');
  if (!lote.filas.some((f) => f.id === filaId)) throw new Error('Fila no encontrada');
  return { ...lote, filas: lote.filas.map((f) => (f.id === filaId ? cambio(f) : f)) };
}

const esPositivo = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

function equivalenciasCompletas(e: NonNullable<Producto['equivalencias']> | null | undefined): boolean {
  if (!e) return false;
  const par = (a: number | null, b: number | null) => esPositivo(a) && esPositivo(b);
  return par(e.cajasPorPiso, e.pisosPorCarry) || par(e.plantasPorPiso, e.plantasPorCarry);
}

/** Campo que causó la incidencia de duplicado: el EAN si colisiona con otro artículo; si no, la referencia. */
export function campoDuplicado(fila: FilaLote, productos: Record<string, Producto>): 'ean' | 'referencia' {
  const ean = fila.propuesto.ean;
  if (ean && Object.values(productos).some((p) => p.id !== fila.productoId && p.ean === ean)) return 'ean';
  return 'referencia';
}

/**
 * Una corrección debe arreglar lo que la incidencia señala sin romper invariantes del catálogo:
 * precio > 0, unidades enteras ≥ 1, identificadores únicos (EAN en todo el catálogo, referencia por proveedor),
 * equivalencias completas en planta, y en un «cambio» solo se corrigen precio y pvp.
 */
export function correccionValida(fila: FilaLote, c: Partial<Producto>, productos: Record<string, Producto>): boolean {
  const claves = Object.keys(c).filter((k) => c[k as keyof Producto] !== undefined);
  if (claves.length === 0) return false;
  if (fila.tipo === 'cambio' && claves.some((k) => k !== 'precioNeto' && k !== 'pvp')) return false;
  if (c.precioNeto !== undefined && !esPositivo(c.precioNeto)) return false;
  if (c.pvp !== undefined && c.pvp !== null && !esPositivo(c.pvp)) return false;
  if (c.formato !== undefined && !(Number.isInteger(c.formato.unidades) && c.formato.unidades >= 1)) return false;
  const propio = productos[fila.productoId];
  if (c.ean !== undefined && c.ean !== null) {
    if (!/^(\d{8}|\d{13})$/.test(c.ean)) return false;
    if (Object.values(productos).some((p) => p.id !== fila.productoId && p.ean === c.ean)) return false;
  }
  if (c.referencia !== undefined) {
    const ref = c.referencia.trim();
    if (!ref) return false;
    if (Object.values(productos).some((p) => p.id !== fila.productoId && p.proveedorId === propio?.proveedorId && p.referencia === ref)) return false;
  }
  if (fila.incidencia === 'identificador_duplicado') {
    const campo = campoDuplicado(fila, productos);
    const nuevo = c[campo];
    return nuevo !== undefined && nuevo !== null && nuevo !== fila.propuesto[campo];
  }
  if (fila.incidencia === 'formato_incompleto') {
    const esPlanta = Boolean(fila.propuesto.equivalencias) || Boolean(propio?.equivalencias);
    if (esPlanta) return equivalenciasCompletas(c.equivalencias);
    return c.formato !== undefined;
  }
  return true;
}

/**
 * Decisión explícita sobre una fila. Con incidencia de datos (duplicado, formato incompleto) solo se puede
 * excluir o corregir; la variación > 20 % exige decisión explícita («Validar precio» = aceptada).
 */
export function decidirFila(
  lote: Lote,
  filaId: string,
  decision: DecisionFila,
  correccion: Partial<Producto> | null,
  productos: Record<string, Producto>,
): Lote {
  return reemplazarFila(lote, filaId, (f) => {
    if (decision === 'aceptada' && (f.incidencia === 'identificador_duplicado' || f.incidencia === 'formato_incompleto')) {
      throw new Error('La fila tiene una incidencia de datos: corrígela o exclúyela');
    }
    if (decision === 'corregida') {
      if (!correccion || !correccionValida(f, correccion, productos)) throw new Error('La corrección no resuelve la incidencia');
      return { ...f, decision, correccion };
    }
    return { ...f, decision, correccion: null };
  });
}

/** Un proveedor solo admite un lote en curso (procesando o en revisión) a la vez. */
export function exigirSinLoteEnCurso(lotes: readonly Lote[], proveedorId: string): void {
  if (lotes.some((l) => l.proveedorId === proveedorId && (l.estado === 'procesando' || l.estado === 'en_revision'))) {
    throw new Error('Ese proveedor ya tiene un lote en curso');
  }
}

/** «Aceptar todas las filas sin incidencia»: las que tienen incidencia quedan pendientes. */
export function aceptarSinIncidencia(lote: Lote): Lote {
  if (lote.estado !== 'en_revision') throw new Error('El lote no está en revisión');
  return {
    ...lote,
    filas: lote.filas.map((f) => (f.incidencia === null && f.decision === 'pendiente' ? { ...f, decision: 'aceptada' } : f)),
  };
}

export interface DatosArchivo {
  nombre: string;
  tamano: number;
}

export function crearLote(p: {
  id: string;
  proveedorId: string;
  tipoCarga: Lote['tipoCarga'];
  fechaDocumento: string | null;
  archivos: readonly DatosArchivo[];
  el: string;
  por: string;
}): Lote {
  if (p.archivos.length === 0) throw new Error('Añade al menos un archivo');
  return {
    id: p.id,
    proveedorId: p.proveedorId,
    tipoCarga: p.tipoCarga,
    fechaDocumento: p.fechaDocumento,
    creadoEl: p.el,
    creadoPor: p.por,
    estado: 'procesando',
    archivos: p.archivos.map((a, i) => crearArchivo(`${p.id}-a${i + 1}`, a.nombre, a.tamano, p.el)),
    filas: [],
    versionResultante: null,
  };
}

function exigirProcesando(lote: Lote) {
  if (lote.estado !== 'procesando') throw new Error('El lote ya no admite cambios de archivos');
}

export function retirarArchivo(lote: Lote, archivoId: string): Lote {
  exigirProcesando(lote);
  return { ...lote, archivos: lote.archivos.filter((a) => a.id !== archivoId) };
}

/** «Sustituir y reintentar»: el archivo nuevo ocupa su sitio y empieza a procesarse desde `el`. */
export function sustituirArchivo(lote: Lote, archivoId: string, nuevo: DatosArchivo, el: string): Lote {
  exigirProcesando(lote);
  if (!lote.archivos.some((a) => a.id === archivoId)) throw new Error('Archivo no encontrado');
  return {
    ...lote,
    archivos: lote.archivos.map((a) => (a.id === archivoId ? crearArchivo(`${archivoId}r`, nuevo.nombre, nuevo.tamano, el) : a)),
  };
}

/** Pasa a revisión generando las filas (solo con todos los archivos procesados). */
export function iniciarRevision(
  lote: Lote,
  productos: Record<string, Producto>,
  vertical: 'brico' | 'planta',
  ahora: string,
): Lote {
  if (!loteListoParaRevisar(lote, ahora)) throw new Error('El lote todavía no está listo para revisar');
  const archivos = procesarArchivos(lote.archivos, ahora);
  return { ...lote, estado: 'en_revision', archivos, filas: generarFilas(lote.proveedorId, productos, archivos, vertical) };
}
