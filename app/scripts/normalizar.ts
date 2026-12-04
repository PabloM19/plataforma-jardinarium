/* Normalización pura (sin red ni disco) de la Store API de centrojardineria.eu al esquema de la semilla.
 * La usa scripts/construir-semilla.ts y la prueba scripts/normalizar.test.ts. */
import type { SemillaArticulo } from '../src/data/esquema-semilla.ts';

export interface ProductoWoo {
  id: number;
  name: string;
  sku: string;
  description: string;
  permalink: string;
  prices: { price: string; regular_price: string; currency_minor_unit: number };
  price_html: string;
  images: { src: string }[];
  categories: { name: string }[];
  brands: { name: string }[];
  add_to_cart: { multiple_of: number; minimum: number };
}

export interface ProveedorCrudo {
  id: string;
  nombre: string;
  vertical: 'brico' | 'planta';
  slugOrigen: string;
  urlOrigen: string;
  fechaActualizacion: string | null;
  logoUrl: string | null;
  totalArticulosOrigen: number;
  asignacion: { marca: string[]; idsRango?: string; fueraDeRango?: string };
}

// ---------- texto ----------
const ENTIDADES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', euro: '€', ldquo: '“', rdquo: '”', lsquo: '‘',
  rsquo: '’', hellip: '…', ndash: '–', mdash: '—', deg: '°', ordm: 'º', ordf: 'ª', laquo: '«', raquo: '»',
};

export function decodificar(t: string): string {
  return t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e.startsWith('#x') || e.startsWith('#X')) return String.fromCodePoint(parseInt(e.slice(2), 16));
    if (e.startsWith('#')) return String.fromCodePoint(parseInt(e.slice(1), 10));
    const r = ENTIDADES[e.toLowerCase()];
    if (r === undefined) throw new Error(`Entidad HTML desconocida: ${m}`);
    return r;
  });
}

export const compactar = (t: string): string =>
  t.replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').trim();

/** HTML → texto plano. Se decodifican las entidades y DESPUÉS se quitan las etiquetas (también las escapadas). */
export function htmlATexto(html: string): string {
  const conSaltos = html.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>\s*<p>/gi, '\n');
  return compactar(decodificar(conSaltos).replace(/<\/?[a-zA-Z!][^>]*>/g, ''));
}

/** «PVP: 19,21 € · Precio neto: 12,49 €» (los spans contiguos se separan). */
export function textoPrecio(priceHtml: string): string {
  return htmlATexto(priceHtml.replace(/<\/span>(<span class="jg-)/g, '</span> · $1'));
}

export function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}
const mcd = (a: number, b: number): number => (b === 0 ? a : mcd(b, a % b));
const mcm = (a: number, b: number): number => (a * b) / mcd(a, b);
export const sanear = (ref: string): string => ref.replace(/[^A-Za-z0-9._-]/g, '_');
const redondear = (n: number): number => Math.round(n * 10000) / 10000;

// ---------- proveedor ----------
function enRango(id: number, rango: string): boolean {
  return rango.split(',').some((r) => {
    const [a, b] = r.split('-').map(Number) as [number, number | undefined];
    return b === undefined ? id === a : id >= a && id <= b;
  });
}

/** Por marca; si el proveedor declara `idsRango` + `fueraDeRango`, los ids fuera del rango van a ese otro proveedor. */
export function asignarProveedor(p: ProductoWoo, proveedores: ProveedorCrudo[]): ProveedorCrudo {
  const marca = p.brands[0]?.name ?? '';
  const prov = proveedores.find((x) => x.asignacion.marca.includes(marca));
  if (!prov) throw new Error(`Sin proveedor para la marca «${marca}» (id ${p.id})`);
  const { idsRango, fueraDeRango } = prov.asignacion;
  if (idsRango && fueraDeRango && !enRango(p.id, idsRango)) {
    const destino = proveedores.find((x) => x.id === fueraDeRango);
    if (!destino) throw new Error(`fueraDeRango apunta a un proveedor inexistente: ${fueraDeRango}`);
    return destino;
  }
  return prov;
}

// ---------- descripción y atributos ----------
const CLAVES_EQUIVALENCIA = /^(Cajas por piso|Pisos por carro|Plantas por piso|Plantas por carry)$/i;
const ALIAS_CLAVE: [RegExp, string][] = [
  [/^(unid(?:ad(?:es)?)?\.?|udad\.?) ?(por )?caja$|^por caja$/i, 'Unidades por caja'],
  [/^long\.? ?(de )?(la )?hoja( de acero)?$|^longitud (de )?(la )?hoja( de acero)?$/i, 'Longitud de hoja'],
  [/^long\.? total$|^longitud total$/i, 'Longitud total'],
  [/^long\.?$|^longitud$/i, 'Longitud'],
  [/^altura$/i, 'Altura'],
];
function normalizarClave(k: string): string {
  const t = k.trim().replace(/\s+/g, ' ');
  for (const [re, nombre] of ALIAS_CLAVE) if (re.test(t)) return nombre;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Clave corta (≤ 3 palabras, puede llevar paréntesis) seguida de «:» y un valor. */
const RE_CLAVE_VALOR = /^([A-ZÁÉÍÓÚa-záéíóúñ][A-Za-záéíóúñ.]*(?: [A-Za-záéíóúñ.()]+){0,2}(?: \([^)]{1,12}\))?):\s*(.+)$/;

export interface DescripcionAnalizada {
  atributos: Record<string, string>;
  equiv: Record<string, number>;
  descripcion: string | null;
  texto: string;
}

const RE_VINETA = /^[–—-]\s/;

/**
 * Líneas lógicas de un texto con viñetas «– ». El portal usa <br> también como salto suave dentro de una viñeta:
 * una línea sin viñeta, posterior a alguna viñeta, continúa la línea anterior si esa no acabó la frase
 * (sin punto/!/?) o si la línea empieza en minúscula o dígito. Se devuelven sin el marcador de viñeta.
 */
export function lineasLogicas(texto: string): string[] {
  const out: string[] = [];
  let enVinetas = false;
  for (const bruta of texto.split('\n')) {
    const linea = bruta.trim();
    if (!linea) continue;
    if (RE_VINETA.test(linea)) {
      enVinetas = true;
      out.push(linea.replace(RE_VINETA, '').trim());
      continue;
    }
    const previa = out.at(-1);
    if (enVinetas && previa !== undefined && (!/[.!?]$/.test(previa) || /^[a-záéíóúñ0-9]/.test(linea))) {
      out[out.length - 1] = `${previa} ${linea}`;
    } else {
      out.push(linea);
    }
  }
  return out;
}

export function analizarDescripcion(html: string, nombre: string): DescripcionAnalizada {
  const texto = htmlATexto(html);
  const atributos: Record<string, string> = {};
  const equiv: Record<string, number> = {};
  const resto: string[] = [];
  for (const l of lineasLogicas(texto)) {
    // Frases: se corta tras un punto seguido de espacio y mayúscula («49,00 cm. La unidad de venta…»).
    const sobrante: string[] = [];
    for (const frase of l.split(/(?<=\.)\s+(?=[A-ZÁÉÍÓÚ])/)) {
      const m = RE_CLAVE_VALOR.exec(frase.trim());
      const clave = m?.[1]?.trim();
      const valor = m?.[2]?.trim().replace(/\.$/, '');
      if (clave && valor && valor.length <= 100) {
        if (CLAVES_EQUIVALENCIA.test(clave)) {
          const n = parseInt(valor, 10);
          if (Number.isInteger(n) && n > 0) equiv[clave.toLowerCase()] = n;
        } else atributos[normalizarClave(clave)] = valor;
      } else sobrante.push(frase.trim());
    }
    if (sobrante.length) resto.push(sobrante.join(' '));
  }
  const descripcion = resto.join('\n').trim();
  const limpio = (t: string) => t.replace(/\s+/g, ' ').replace(/\.$/, '').toLowerCase();
  return { atributos, equiv, descripcion: descripcion && limpio(descripcion) !== limpio(nombre) ? descripcion : null, texto };
}

export function formatoDe(multiple: number, texto: string): SemillaArticulo['formato'] {
  const juego = /(?:juego|set) de (\d+) piezas/i.exec(texto);
  if (multiple > 1) return { tipo: 'caja', unidades: multiple, etiqueta: `Caja ${multiple} ${juego ? 'juegos' : 'ud'}` };
  if (juego) return { tipo: 'unidad', unidades: 1, etiqueta: `Juego ${juego[1]} pzs` };
  return { tipo: 'unidad', unidades: 1, etiqueta: 'Unidad' };
}

// ---------- nombre de planta (tabla por proveedor) ----------
export interface NombrePlanta {
  botanico: string;
  maceta: string | null;
  altura: string | null;
  /** Medidas con calificador (p. ej. «Diámetro planta» → «90/100»); no son la altura. */
  otras: Record<string, string>;
}
export type ParserNombre = (nombre: string) => NombrePlanta;

/** Calificadores de un N/N que lo convierten en un diámetro y no en la altura. */
const CALIFICADORES_DIAMETRO: Record<string, string> = { DP: 'Diámetro planta', DC: 'Diámetro copa' };
const RE_MEDIDA_CALIFICADA = /\b(DP|DC)\s+(\d{1,3}\/\d{1,3})\b/g;

/** Coplant: «Acer palmatum «X» 15L Deco 70/100» → botánico, maceta (15L, M9, P9) y altura (último N/N sin calificador). */
export const parserNombreCoplant: ParserNombre = (nombre) => {
  const mMaceta = /(?:^|\s)(\d+(?:[,.]\d+)?\s?L|[MP]\d{1,2})(?=\s|$)/i.exec(nombre);
  const corte = /\s(?:\d+(?:[,.]\d+)?\s?L|[MP]\d{1,2}|Airpot|Cono|Ejemplar|Ø\S*)(?=\s|$)/i.exec(nombre);
  const botanico = (corte ? nombre.slice(0, corte.index) : nombre).trim();
  const otras: Record<string, string> = {};
  for (const m of nombre.matchAll(RE_MEDIDA_CALIFICADA)) otras[CALIFICADORES_DIAMETRO[m[1] as string] as string] = m[2] as string;
  const sinCalificadas = nombre.replace(RE_MEDIDA_CALIFICADA, ' ');
  const alturas = sinCalificadas.match(/\b\d{1,3}\/\d{1,3}\b/g);
  return { botanico, maceta: mMaceta?.[1]?.replace(/\s/g, '') ?? null, altura: alturas?.at(-1) ?? null, otras };
};

/** Parser de nombre por id de proveedor; sin entrada = no hay nombre botánico (Poleplants usa «Nombre común»). */
export const PARSERS_NOMBRE: Record<string, ParserNombre> = { coplant: parserNombreCoplant };

// ---------- disponible simulado ----------
export function disponibleSimulado(
  id: string,
  formato: SemillaArticulo['formato'],
  eq: SemillaArticulo['equivalencias'],
  fecha: string,
): NonNullable<SemillaArticulo['disponible']> {
  let base = formato.unidades;
  let pisosMax = 12;
  if (eq?.plantasPorPiso) {
    base = mcm(eq.plantasPorPiso, formato.unidades);
    pisosMax = Math.max(1, Math.round(((eq.plantasPorCarry ?? eq.plantasPorPiso) / eq.plantasPorPiso) * 3));
  } else if (eq?.cajasPorPiso) {
    base = eq.cajasPorPiso * formato.unidades;
    pisosMax = Math.max(1, (eq.pisosPorCarry ?? 1) * 3);
  }
  const agotado = fnv1a(`disp:${id}`) % 100 < 5;
  const pisos = 1 + (fnv1a(`pisos:${id}`) % pisosMax);
  return { cantidad: agotado ? 0 : base * pisos, unidad: 'unidades', fecha, origen: 'simulado' };
}

// ---------- familia ----------
export const CATEGORIA_OUTLET = 'OUTLET';

/** Frecuencia de cada categoría (sin OUTLET) entre los artículos de un proveedor. */
export function frecuenciaCategorias(categoriasPorArticulo: string[][]): Map<string, number> {
  const f = new Map<string, number>();
  for (const cats of categoriasPorArticulo) {
    for (const c of new Set(cats)) if (c !== CATEGORIA_OUTLET) f.set(c, (f.get(c) ?? 0) + 1);
  }
  return f;
}

/**
 * La categoría más amplia del proveedor (más artículos); empate → alfabético. Nunca es OUTLET (eso es el indicador
 * `outlet`): si el artículo solo tiene OUTLET, se le asigna la familia principal del proveedor.
 */
export function elegirFamilia(categorias: string[], frecuencia: Map<string, number>): string {
  const mejor = (cs: string[]) =>
    [...cs].sort((a, b) => (frecuencia.get(b) ?? 0) - (frecuencia.get(a) ?? 0) || a.localeCompare(b, 'es'))[0];
  const propias = categorias.filter((c) => c !== CATEGORIA_OUTLET);
  return mejor(propias.length ? propias : [...frecuencia.keys()]) ?? 'Sin familia';
}

// ---------- artículo ----------
export interface ContextoNormalizacion {
  extraidoEl: string;
  frecuencia: Map<string, number>;
}

export function normalizarArticulo(p: ProductoWoo, prov: ProveedorCrudo, ctx: ContextoNormalizacion): SemillaArticulo {
  const nombre = compactar(decodificar(p.name));
  const d = analizarDescripcion(p.description, nombre);
  const unidadMenor = p.prices.currency_minor_unit;
  if (!Number.isInteger(unidadMenor) || unidadMenor < 0 || unidadMenor > 4) {
    throw new Error(`currency_minor_unit inválido (${String(unidadMenor)}) en ${p.sku}`);
  }
  const neto = redondear(parseInt(p.prices.price, 10) / 10 ** unidadMenor);
  const regular = redondear(parseInt(p.prices.regular_price, 10) / 10 ** unidadMenor);
  const formato = formatoDe(p.add_to_cart.multiple_of, d.texto);
  const atributos = d.atributos;
  const marca = p.brands[0]?.name ?? '';
  let nombreBotanico: string | null = null;
  const parser = PARSERS_NOMBRE[prov.id];
  if (parser && prov.asignacion.marca.includes(marca)) {
    const b = parser(nombre);
    nombreBotanico = b.botanico;
    if (b.maceta) atributos['Maceta'] = b.maceta;
    if (b.altura) atributos['Altura'] = b.altura;
    Object.assign(atributos, b.otras);
  }
  let equivalencias: SemillaArticulo['equivalencias'] = null;
  if (prov.vertical === 'planta') {
    const e = d.equiv;
    const cp = e['cajas por piso'] ?? null;
    const pc = e['pisos por carro'] ?? null;
    const pp = e['plantas por piso'] ?? null;
    const pk = e['plantas por carry'] ?? null;
    if (cp || pc || pp || pk) equivalencias = { cajasPorPiso: cp, pisosPorCarry: pc, plantasPorPiso: pp, plantasPorCarry: pk };
  }
  // Sin fecha de proveedor, el stock simulado se fecha en la extracción (no se inventa otra fecha).
  const fecha = prov.fechaActualizacion ?? ctx.extraidoEl;
  const id = `${prov.id}:${p.sku}`;
  const categorias = p.categories.map((c) => decodificar(c.name));
  return {
    id,
    proveedorId: prov.id,
    referencia: p.sku,
    ean: null,
    nombre,
    nombreBotanico,
    familia: elegirFamilia(categorias, ctx.frecuencia),
    descripcion: d.descripcion,
    atributos,
    imagenes: p.images.map((i) => i.src).filter(Boolean),
    precioNeto: neto,
    pvp: regular > neto ? regular : null,
    precioOrigenTexto: textoPrecio(p.price_html),
    formato,
    equivalencias,
    disponible: prov.vertical === 'planta' ? disponibleSimulado(id, formato, equivalencias, fecha) : null,
    urlOrigen: p.permalink,
    reservadoParaAlta: false,
    destacado: false,
    outlet: categorias.includes(CATEGORIA_OUTLET),
  };
}
