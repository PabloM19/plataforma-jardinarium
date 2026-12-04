import type { SemillaArticulo, SemillaPortal } from './esquema-semilla';

export interface OpcionesValidacion {
  /** Comprueba si una ruta local ('img/...') existe bajo `public/`. Si falta, no se comprueba. */
  existeImagenLocal?: (ruta: string) => boolean;
  /** Exige que el nº de artículos por proveedor coincida con `totalArticulosOrigen` (semilla real). */
  exigirTotalesPortal?: boolean;
}

// Regex del plan, sin cruzar saltos de línea (solo espacios y tabuladores entre dígitos).
const RE_TELEFONO = /\+?\d[\d \t]{8,}/;
const RE_ETIQUETA = /<[a-z/!]/i;
const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;

const fechaValida = (f: string): boolean => RE_FECHA.test(f) && !Number.isNaN(Date.parse(`${f}T00:00:00Z`));
/** URL absoluta permitida: solo https al host del portal. */
const esUrl = (r: string): boolean => /^https:\/\/centrojardineria\.eu\//.test(r);

/** Textos libres de un artículo donde no puede haber contactos. Excluye `ean`, `referencia`, `id` y URLs. */
function textosLibres(a: SemillaArticulo): string[] {
  return [
    a.nombre,
    a.nombreBotanico ?? '',
    a.familia,
    a.descripcion ?? '',
    a.precioOrigenTexto,
    a.formato.etiqueta,
    ...Object.entries(a.atributos).flat(),
  ];
}

/** Devuelve la lista de errores (vacía = semilla válida). */
export function validarSemilla(semilla: SemillaPortal, opciones: OpcionesValidacion = {}): string[] {
  const errores: string[] = [];
  const err = (m: string) => errores.push(m);
  const textoSospechoso = (donde: string, t: string) => {
    if (t.includes('@')) err(`${donde}: contiene «@»`);
    if (RE_ETIQUETA.test(t)) err(`${donde}: contiene una etiqueta HTML`);
    if (RE_TELEFONO.test(t)) err(`${donde}: parece un teléfono («${t.slice(0, 40)}»)`);
  };

  if (!fechaValida(semilla.extraidoEl)) err(`extraidoEl inválido: ${semilla.extraidoEl}`);

  const provIds = new Set<string>();
  for (const p of semilla.proveedores) {
    if (provIds.has(p.id)) err(`proveedor duplicado: ${p.id}`);
    provIds.add(p.id);
    if (p.fechaActualizacion !== null && !fechaValida(p.fechaActualizacion)) err(`${p.id}: fechaActualizacion inválida`);
    for (const t of [p.nombre, p.condiciones.textoOrigen ?? '', ...p.familias]) textoSospechoso(`proveedor ${p.id}`, t);
    if (p.logo && !esUrl(p.logo) && opciones.existeImagenLocal && !opciones.existeImagenLocal(p.logo)) {
      err(`${p.id}: el logo ${p.logo} no existe en public/`);
    }
  }

  const ids = new Set<string>();
  const refs = new Set<string>();
  const eans = new Set<string>();
  const familiasDe = new Map(semilla.proveedores.map((p) => [p.id, new Set(p.familias)]));
  const vertical = new Map(semilla.proveedores.map((p) => [p.id, p.vertical]));
  const fechaProveedor = new Map(semilla.proveedores.map((p) => [p.id, p.fechaActualizacion]));
  const cuenta = new Map<string, { publicables: number; reservados: number }>();
  let plantaCajaCompleta = 0;

  for (const a of semilla.articulos) {
    const d = `artículo ${a.id}`;
    if (ids.has(a.id)) err(`${d}: id duplicado`);
    ids.add(a.id);
    if (!provIds.has(a.proveedorId)) err(`${d}: proveedorId inexistente (${a.proveedorId})`);
    if (a.id !== `${a.proveedorId}:${a.referencia}`) err(`${d}: id distinto de proveedorId:referencia`);
    const clave = `${a.proveedorId}|${a.referencia}`;
    if (refs.has(clave)) err(`${d}: referencia repetida en el proveedor`);
    refs.add(clave);
    if (a.ean !== null) {
      if (!/^(\d{8}|\d{13})$/.test(a.ean)) err(`${d}: EAN inválido (${a.ean})`);
      if (eans.has(a.ean)) err(`${d}: EAN repetido (${a.ean})`);
      eans.add(a.ean);
    }
    const fams = familiasDe.get(a.proveedorId);
    if (fams && !fams.has(a.familia)) err(`${d}: la familia «${a.familia}» no figura en las familias del proveedor`);
    if (!(a.precioNeto > 0)) err(`${d}: precioNeto debe ser > 0`);
    if (a.pvp !== null && !(a.pvp >= a.precioNeto)) err(`${d}: pvp < precioNeto`);
    if (!Number.isInteger(a.formato.unidades) || a.formato.unidades < 1) err(`${d}: formato.unidades no es entero ≥ 1`);
    const v = vertical.get(a.proveedorId);
    if (a.equivalencias && v !== 'planta') err(`${d}: equivalencias en un proveedor que no es de planta`);
    if (a.disponible) {
      const q = a.disponible.cantidad;
      if (!Number.isInteger(q) || q < 0) err(`${d}: disponible.cantidad no es entero ≥ 0`);
      if (!fechaValida(a.disponible.fecha) || a.disponible.fecha > semilla.extraidoEl) {
        err(`${d}: disponible.fecha inválida o posterior a extraidoEl`);
      }
      if (v !== 'planta') err(`${d}: disponible en un proveedor que no es de planta`);
      if (fechaProveedor.get(a.proveedorId) === null && a.disponible.fecha !== semilla.extraidoEl) {
        err(`${d}: el proveedor no tiene fecha de actualización, disponible.fecha debe ser extraidoEl`);
      }
    }
    if (opciones.existeImagenLocal) {
      for (const img of a.imagenes) {
        if (!esUrl(img) && !opciones.existeImagenLocal(img)) err(`${d}: la imagen ${img} no existe en public/`);
      }
    }
    if (!esUrl(a.urlOrigen)) err(`${d}: urlOrigen no es una URL https del portal`);
    for (const img of a.imagenes) {
      if (/^[a-z]+:/i.test(img) && !esUrl(img)) err(`${d}: URL de imagen no permitida (${img.slice(0, 60)})`);
    }
    if (a.destacado && a.imagenes.length === 0) err(`${d}: destacado sin imagen`);
    for (const t of textosLibres(a)) textoSospechoso(d, t);

    const e = a.equivalencias;
    if (v === 'planta' && a.formato.tipo === 'caja' && e && e.cajasPorPiso && e.pisosPorCarry) plantaCajaCompleta++;

    const c = cuenta.get(a.proveedorId) ?? { publicables: 0, reservados: 0 };
    if (a.reservadoParaAlta) c.reservados++;
    else c.publicables++;
    cuenta.set(a.proveedorId, c);
  }

  for (const p of semilla.proveedores) {
    const c = cuenta.get(p.id) ?? { publicables: 0, reservados: 0 };
    if (p.conArticulos) {
      if (c.publicables < 5) err(`${p.id}: menos de 5 artículos publicables (${c.publicables})`);
      if (c.reservados < 2) err(`${p.id}: menos de 2 artículos reservados (${c.reservados})`);
    }
    if (opciones.exigirTotalesPortal && p.conArticulos && p.totalArticulosOrigen !== null) {
      const total = c.publicables + c.reservados;
      if (total !== p.totalArticulosOrigen) err(`${p.id}: ${total} artículos, totalArticulosOrigen declara ${p.totalArticulosOrigen}`);
    }
  }

  const completo = semilla.articulos.some((a) => {
    const e = a.equivalencias;
    return !!e && ((e.cajasPorPiso && e.pisosPorCarry) || (e.plantasPorPiso && e.plantasPorCarry));
  });
  if (!completo) err('no hay ningún artículo de planta con equivalencias completas');
  if (plantaCajaCompleta === 0) err('no hay ninguna planta en caja con cajas por piso y pisos por carry');
  if (!semilla.proveedores.some((p) => p.fechaActualizacion === null)) err('ningún proveedor con fechaActualizacion null');

  return errores;
}
