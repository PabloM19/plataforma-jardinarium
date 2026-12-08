import { formatPrecio } from './dinero';
import { formatVariacion } from './fechas';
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

/**
 * Precio propuesto tras aplicar `pct`, redondeado al CÉNTIMO por unidad (la semilla trae todos los precios en céntimos
 * exactos), de modo que el precio del formato sea siempre unidad × unidades exacto. Siempre cambia al menos un
 * céntimo. El PVP se mueve en la misma proporción, también al céntimo, y nunca queda por debajo del neto.
 */
export function precioCambiado(p: Pick<Producto, 'precioNeto' | 'pvp'>, pct: number): { nuevo: number; pvp: number | null } {
  const actual = Math.max(1, Math.round(p.precioNeto * 100));
  let cent = Math.max(1, Math.round(p.precioNeto * 100 * (1 + pct)));
  if (cent === actual) cent = Math.max(1, actual + (pct < 0 ? -1 : 1));
  if (p.pvp === null) return { nuevo: cent / 100, pvp: null };
  const centPvp = Math.max(cent, Math.round(p.pvp * 100 * (cent / actual)));
  return { nuevo: cent / 100, pvp: centPvp / 100 };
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
 *   el PVP, si existe, se mueve en la misma proporción;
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
    const { nuevo, pvp } = precioCambiado(p, pct);
    filas.push({
      id: cuenta('fila-', i + 1),
      tipo: 'cambio',
      productoId: p.id,
      incidencia: primero ? 'variacion_precio' : null,
      anterior: p.pvp === null ? { precioNeto: p.precioNeto } : { precioNeto: p.precioNeto, pvp: p.pvp },
      // El PVP orientativo se mueve en la misma proporción, para que nunca quede por debajo del neto.
      propuesto: pvp === null ? { precioNeto: nuevo } : { precioNeto: nuevo, pvp },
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
    /** Incidencias que nadie ha decidido todavía. */
    incidenciasPendientes: filas.filter((f) => f.incidencia !== null && f.decision === 'pendiente').length,
  };
}

/** Pestaña con la que abre la revisión: «incidencias» si queda alguna sin decidir; si no, «todas». */
export function pestanaInicial(filas: readonly FilaLote[]): 'incidencias' | 'todas' {
  return recuentosLote(filas).incidenciasPendientes > 0 ? 'incidencias' : 'todas';
}

function reemplazarFila(lote: Lote, filaId: string, cambio: (f: FilaLote) => FilaLote): Lote {
  if (lote.estado !== 'en_revision') throw new Error('El lote no está en revisión');
  if (!lote.filas.some((f) => f.id === filaId)) throw new Error('Fila no encontrada');
  return { ...lote, filas: lote.filas.map((f) => (f.id === filaId ? cambio(f) : f)) };
}

/** Los precios se corrigen en céntimos exactos: así el precio del formato siempre es unidad × unidades. */
const enCentimos = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;
/** Mensaje específico cuando un importe corregido no es válido (mayor que 0 y en céntimos exactos); null si vale. */
export function errorImporteCorreccion(n: number | null, etiqueta: string): string | null {
  if (n === null || n <= 0) return `${etiqueta} debe ser un importe mayor que 0.`;
  if (!enCentimos(n)) return `${etiqueta} admite como máximo 2 decimales (céntimos exactos): por ejemplo, 1,25.`;
  return null;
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

/** Qué artículo existente choca con el EAN o la referencia de una corrección, para decírselo a quien corrige. */
export function choqueIdentificador(fila: FilaLote, c: Partial<Producto>, productos: Record<string, Producto>): string | null {
  const propio = productos[fila.productoId];
  if (c.ean) {
    const otro = Object.values(productos).find((p) => p.id !== fila.productoId && p.ean === c.ean);
    if (otro) return `el EAN ${c.ean} ya pertenece a «${otro.nombre}»`;
  }
  if (c.referencia?.trim()) {
    const ref = c.referencia.trim();
    const otro = Object.values(productos).find((p) => p.id !== fila.productoId && p.proveedorId === propio?.proveedorId && p.referencia === ref);
    if (otro) return `la referencia ${ref} ya pertenece a «${otro.nombre}»`;
  }
  return null;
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
  if (c.precioNeto !== undefined && !(esPositivo(c.precioNeto) && enCentimos(c.precioNeto))) return false;
  if (c.pvp !== undefined && c.pvp !== null && !(esPositivo(c.pvp) && enCentimos(c.pvp))) return false;
  if (c.formato !== undefined && !(Number.isInteger(c.formato.unidades) && c.formato.unidades >= 1)) return false;
  const propio = productos[fila.productoId];
  // El PVP orientativo nunca puede quedar por debajo del precio neto (se evalúa con lo que valdría tras publicar).
  if (c.precioNeto !== undefined || c.pvp !== undefined) {
    const neto = c.precioNeto ?? fila.propuesto.precioNeto ?? propio?.precioNeto;
    const pvp = c.pvp !== undefined ? c.pvp : (fila.propuesto.pvp ?? propio?.pvp ?? null);
    if (neto !== undefined && pvp !== null && pvp < neto) return false;
  }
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
 * Unicidad de identificadores entre lo que se va a publicar: dos filas aceptadas/corregidas del mismo lote
 * (o una fila y un artículo ya existente) no pueden acabar con la misma referencia (por proveedor) ni el mismo EAN.
 * Devuelve el motivo del conflicto o null.
 */
export function conflictoIdentificadores(filas: readonly FilaLote[], productos: Record<string, Producto>): string | null {
  const efectivos = new Map<string, Partial<Producto>>();
  for (const f of filas) {
    if (f.decision === 'aceptada' || f.decision === 'corregida') efectivos.set(f.productoId, { ...f.propuesto, ...(f.correccion ?? {}) });
  }
  if (efectivos.size === 0) return null;
  const refs = new Map<string, string>();
  const eans = new Map<string, string>();
  for (const q of Object.values(productos)) {
    const ef = efectivos.get(q.id);
    const ref = (ef?.referencia ?? q.referencia).trim();
    const ean = ef?.ean !== undefined ? ef.ean : q.ean;
    const claveRef = `${q.proveedorId}|${ref}`;
    const otraRef = refs.get(claveRef);
    if (otraRef !== undefined && (ef || efectivos.has(otraRef))) return `La referencia ${ref} aparece repetida en el proveedor`;
    refs.set(claveRef, q.id);
    if (ean) {
      const otraEan = eans.get(ean);
      if (otraEan !== undefined && (ef || efectivos.has(otraEan))) return `El EAN ${ean} aparece repetido`;
      eans.set(ean, q.id);
    }
  }
  return null;
}

/** Acciones que admite cada fila según su incidencia. «Validar precio» solo existe en la variación > 20 %. */
export function accionesFila(f: Pick<FilaLote, 'incidencia' | 'tipo'>): { aceptar: 'aceptar' | 'validar' | null; corregir: boolean } {
  if (f.incidencia === 'identificador_duplicado' || f.incidencia === 'formato_incompleto') return { aceptar: null, corregir: true };
  if (f.incidencia === 'variacion_precio') return { aceptar: 'validar', corregir: true };
  return { aceptar: 'aceptar', corregir: f.tipo === 'cambio' };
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
  const nuevo = reemplazarFila(lote, filaId, (f) => {
    if (decision === 'aceptada' && accionesFila(f).aceptar === null) {
      throw new Error('La fila tiene una incidencia de datos: corrígela o exclúyela');
    }
    if (decision === 'corregida') {
      if (!correccion || !correccionValida(f, correccion, productos)) {
        const choque = correccion ? choqueIdentificador(f, correccion, productos) : null;
        throw new Error(`La corrección no resuelve la incidencia${choque ? `: ${choque}` : ''}`);
      }
      return { ...f, decision, correccion };
    }
    return { ...f, decision, correccion: null };
  });
  if (decision === 'aceptada' || decision === 'corregida') {
    const conflicto = conflictoIdentificadores(nuevo.filas, productos);
    if (conflicto) throw new Error(conflicto);
  }
  return nuevo;
}

/** Un lote está en curso mientras se procesa o se revisa. Única definición de la regla. */
export function esLoteEnCurso(l: Pick<Lote, 'estado'>): boolean {
  return l.estado === 'procesando' || l.estado === 'en_revision';
}

/** El lote en curso de un proveedor, si lo hay (como mucho uno). */
export function loteEnCurso(lotes: readonly Lote[], proveedorId: string): Lote | undefined {
  return lotes.find((l) => l.proveedorId === proveedorId && esLoteEnCurso(l));
}

/** Un proveedor solo admite un lote en curso (procesando o en revisión) a la vez. */
export function exigirSinLoteEnCurso(lotes: readonly Lote[], proveedorId: string): void {
  if (loteEnCurso(lotes, proveedorId)) {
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

/** Un lote vacío o abandonado se descarta: deja de bloquear al proveedor. Un lote publicado no se descarta. */
export function descartarLote(lote: Lote): Lote {
  if (lote.estado !== 'procesando' && lote.estado !== 'en_revision' && lote.estado !== 'borrador') {
    throw new Error('Solo se puede descartar una carga en curso');
  }
  return { ...lote, estado: 'descartado' };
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

/** Formato de compra con `n` unidades: conserva el tipo (caja, pack, bandeja) y rehace la etiqueta. */
export function formatoConUnidades(formato: Producto['formato'], n: number): Producto['formato'] {
  if (n === 1) return { tipo: 'unidad', unidades: 1, etiqueta: 'Unidad' };
  const tipo = formato.tipo === 'unidad' ? 'caja' : formato.tipo;
  const nombre = { caja: 'Caja', pack: 'Pack', bandeja: 'Bandeja', unidad: 'Caja' }[tipo];
  return { tipo, unidades: n, etiqueta: `${nombre} ${n} ud` };
}

/** Variación porcentual del precio neto de una fila «cambio» (0,24 = +24 %); null si no aplica. */
export function variacionPrecio(fila: Pick<FilaLote, 'anterior' | 'propuesto' | 'correccion'>): number | null {
  const antes = fila.anterior?.precioNeto;
  const despues = fila.correccion?.precioNeto ?? fila.propuesto.precioNeto;
  if (antes === undefined || despues === undefined || antes <= 0) return null;
  return despues / antes - 1;
}

/** Texto que explica por qué una fila tiene incidencia (derivado de los datos, nunca escrito por fila). */
export function explicacionIncidencia(fila: FilaLote, productos: Record<string, Producto>): string | null {
  switch (fila.incidencia) {
    case null:
      return null;
    case 'variacion_precio': {
      const v = variacionPrecio({ anterior: fila.anterior, propuesto: fila.propuesto, correccion: null });
      return `El precio propuesto varía ${v === null ? 'más de un 20 %' : `un ${formatVariacion(Math.abs(v)).replace('+', '')}`} respecto a la tarifa vigente. Valídalo expresamente o corrígelo.`;
    }
    case 'identificador_duplicado': {
      const campo = campoDuplicado(fila, productos);
      const valor = fila.propuesto[campo];
      const otro = Object.values(productos).find((p) => p.id !== fila.productoId && p[campo] === valor && (campo === 'ean' || p.proveedorId === productos[fila.productoId]?.proveedorId));
      return `${campo === 'ean' ? 'El EAN' : 'La referencia'} ${String(valor)} ya pertenece a ${otro ? `«${otro.nombre}»` : 'otro artículo'}. Corrígelo o excluye la fila.`;
    }
    case 'formato_incompleto': {
      const faltan = fila.propuesto.equivalencias !== undefined && fila.propuesto.equivalencias !== null
        ? 'Faltan las equivalencias de piso y carry'
        : 'Faltan las unidades del formato de compra';
      return `${faltan}. Complétalas para poder publicar la fila.`;
    }
  }
}

/** Recuento de archivos por estado derivado del tiempo, y progreso conjunto (0–1) de los que se procesan. */
export function resumenArchivos(archivos: readonly ArchivoLote[], ahora: string) {
  const d = procesarArchivos(archivos, ahora);
  const validos = d.filter((a) => a.estado !== 'error');
  const progreso = validos.length === 0 ? 0 : validos.reduce((s, a) => s + progresoArchivo(a, ahora), 0) / validos.length;
  return {
    total: d.length,
    procesados: d.filter((a) => a.estado === 'procesado').length,
    analizando: d.filter((a) => a.estado === 'analizando' || a.estado === 'en_cola').length,
    errores: d.filter((a) => a.estado === 'error').length,
    progreso,
  };
}
