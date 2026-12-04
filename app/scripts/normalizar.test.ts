import { describe, expect, it } from 'vitest';
import {
  analizarDescripcion,
  asignarProveedor,
  disponibleSimulado,
  elegirFamilia,
  formatoDe,
  frecuenciaCategorias,
  htmlATexto,
  lineasLogicas,
  normalizarArticulo,
  parserNombreCoplant,
  textoPrecio,
  type ProductoWoo,
  type ProveedorCrudo,
} from './normalizar';

const spanPrecio = (v: string) =>
  `<span class="woocommerce-Price-amount amount">${v}&nbsp;<span class="woocommerce-Price-currencySymbol" dir="auto">&euro;</span></span>`;
const htmlPvpNeto = (pvp: string, neto: string) =>
  `<span class="jg-pvp">PVP: ${spanPrecio(pvp)}</span><span class="jg-neto">Precio neto: ${spanPrecio(neto)}</span>`;

const prov = (id: string, marca: string[], vertical: 'brico' | 'planta', fecha: string | null, extra = {}): ProveedorCrudo => ({
  id,
  nombre: id.toUpperCase(),
  vertical,
  slugOrigen: id,
  urlOrigen: `https://centrojardineria.eu/b2b/${id}/`,
  fechaActualizacion: fecha,
  logoUrl: null,
  totalArticulosOrigen: 0,
  asignacion: { marca, ...extra },
});
const PROVS = [
  prov('fansa-deroma', ['Deroma'], 'brico', '2026-12-02', { idsRango: '9204-9395,9597,9601-10397', fueraDeRango: 'coplant' }),
  prov('catral-nortene', ['Nortene'], 'brico', null),
  prov('fiskars-gerber', ['Fiskars', 'Gerber'], 'brico', '2026-11-27'),
  prov('hortalia', ['Hortalia'], 'brico', null),
  prov('sidipal', ['Rostaing'], 'brico', null),
  prov('coplant', ['Coplant'], 'planta', '2026-12-02'),
  prov('poleplants', ['Poleplants'], 'planta', null),
];
const P = (id: string) => PROVS.find((p) => p.id === id) as ProveedorCrudo;

function woo(o: Partial<ProductoWoo> & Pick<ProductoWoo, 'id' | 'name' | 'sku' | 'description'>, marca: string, cats: string[], multiple = 1): ProductoWoo {
  return {
    permalink: `https://centrojardineria.eu/producto/${o.sku}/`,
    prices: { price: '1000', regular_price: '1000', currency_minor_unit: 2 },
    price_html: spanPrecio('10,00'),
    images: [],
    categories: cats.map((name) => ({ name })),
    brands: [{ name: marca }],
    add_to_cart: { multiple_of: multiple, minimum: multiple },
    ...o,
  };
}
const norm = (p: ProductoWoo, provId: string, cats?: string[][]) =>
  normalizarArticulo(p, P(provId), {
    extraidoEl: '2026-12-04',
    frecuencia: frecuenciaCategorias(cats ?? [p.categories.map((c) => c.name)]),
  });

describe('htmlATexto', () => {
  it('decodifica entidades y quita etiquetas, también las escapadas', () => {
    expect(htmlATexto('<p>Guantes &#8211; talla 10 &amp; m&aacute;s</p>'.replace('&aacute;', 'á'))).toBe('Guantes – talla 10 & más');
    expect(htmlATexto('<p>a&lt;b&gt;x&lt;/b&gt;c</p>')).toBe('axc');
    expect(htmlATexto('<p>mín. &lt;2 mm</p>')).toBe('mín. <2 mm');
    expect(() => htmlATexto('&inventada;')).toThrow(/Entidad HTML desconocida/);
  });
});

describe('casos reales del portal', () => {
  it('catral-nortene 2023267: caja de 6 y precio con PVP y neto separados', () => {
    const a = norm(
      woo(
        { id: 849, name: 'PLANTA ARTIFICIAL UV ALOE VERA 42cm', sku: '2023267', description: '<p>PLANTA ARTIFICIAL UV ALOE VERA 42cm</p>', prices: { price: '1249', regular_price: '1921', currency_minor_unit: 2 }, price_html: htmlPvpNeto('19,21', '12,49') },
        'Nortene',
        ['Plantas Artificiales (UV Resist)'],
        6,
      ),
      'catral-nortene',
    );
    expect(a.precioNeto).toBe(12.49);
    expect(a.pvp).toBe(19.21);
    expect(a.precioOrigenTexto).toBe('PVP: 19,21 € · Precio neto: 12,49 €');
    expect(a.formato).toEqual({ tipo: 'caja', unidades: 6, etiqueta: 'Caja 6 ud' });
    expect(a.descripcion).toBeNull();
    expect(a.disponible).toBeNull();
  });

  it('fansa 9H24ZSZ286: atributos de colección, sin descripción, familia más amplia', () => {
    const p = woo({ id: 9885, name: 'Vaso Origin 29 cm. Gris', sku: '9H24ZSZ286', description: '<p>Colección: Origin. Medidas: 28,60 cm. Altura: 24,00 cm.</p>' }, 'Deroma', ['Origin', 'Reciclado y reciclable'], 4);
    const a = norm(p, 'fansa-deroma', [['Origin', 'Reciclado y reciclable'], ['Reciclado y reciclable'], ['Reciclado y reciclable']]);
    expect(a.atributos).toEqual({ Colección: 'Origin', Medidas: '28,60 cm', Altura: '24,00 cm' });
    expect(a.descripcion).toBeNull();
    expect(a.familia).toBe('Reciclado y reciclable');
    expect(a.formato.etiqueta).toBe('Caja 4 ud');
  });

  it('fiskars F1075315: viñetas, «Long» → Longitud, frases largas no son claves', () => {
    const a = norm(
      woo({ id: 6289, name: 'Tijera para plantas con funda', sku: 'F1075315', description: '<p>Tijera para plantas con funda<br />\n&#8211; Para dar forma a plantas de interior.<br />\n&#8211; Long: 241 mm<br />\n&#8211; Unidades por caja: 4</p>' }, 'Fiskars', ['Plant Care']),
      'fiskars-gerber',
    );
    expect(a.atributos).toEqual({ Longitud: '241 mm', 'Unidades por caja': '4' });
    expect(a.descripcion).toBe('Tijera para plantas con funda\nPara dar forma a plantas de interior.');
    expect(a.formato.tipo).toBe('unidad');
  });

  it('hortalia 700102: claves con paréntesis y valores que terminan en punto', () => {
    const d = analizarDescripcion(
      '<p>PUN 35 x 35 x 40. Dimensiones y capacidad: 35x35x40 cm 35 Litros. Peso: 7,0kg. Embalaje (mm): Montado 350x350x410.</p>',
      'PUN 35 x 35 x 40',
    );
    expect(d.atributos).toEqual({
      'Dimensiones y capacidad': '35x35x40 cm 35 Litros',
      Peso: '7,0kg',
      'Embalaje (mm)': 'Montado 350x350x410',
    });
    expect(d.descripcion).toBeNull();
  });

  it('poleplants POL-785919003041: equivalencias en cajas, sin nombre botánico, fecha de stock = extraidoEl', () => {
    const a = norm(
      woo({ id: 3788, name: 'CACTUS FLOR ARTIFICIAL Ø5´5  REF.1/13  Bandeja x20', sku: 'POL-785919003041', description: '<p>Nombre común: CACTUS FLOR ARTIFICIAL<br />\nInformación planta: MIX   BANDEJA X 20<br />\nCajas por piso: 9<br />\nPisos por carro: 9</p>', prices: { price: '1225', regular_price: '1225', currency_minor_unit: 2 }, price_html: spanPrecio('12,25') }, 'Poleplants', ['CACTUS']),
      'poleplants',
    );
    expect(a.nombreBotanico).toBeNull();
    expect(a.atributos).toEqual({ 'Nombre común': 'CACTUS FLOR ARTIFICIAL', 'Información planta': 'MIX BANDEJA X 20' });
    expect(a.equivalencias).toEqual({ cajasPorPiso: 9, pisosPorCarry: 9, plantasPorPiso: null, plantasPorCarry: null });
    expect(a.pvp).toBeNull();
    expect(a.precioOrigenTexto).toBe('12,25 €');
    expect(a.disponible?.fecha).toBe('2026-12-04');
    expect(a.disponible?.origen).toBe('simulado');
    expect(a.disponible!.cantidad % 9).toBe(0);
  });

  it('sidipal DURA1PRO-IT10: presentación y caja de 5', () => {
    const a = norm(
      woo({ id: 2783, name: 'Guantes Rostaing DURA1PRO &#8211; talla 10', sku: 'DURA1PRO-IT10', description: '<p>Guantes Rostaing. Presentación: caja de 5 unidades. Talla según referencia DURA1PRO-IT10.</p>' }, 'Rostaing', ['Guantes'], 5),
      'sidipal',
    );
    expect(a.nombre).toBe('Guantes Rostaing DURA1PRO – talla 10');
    expect(a.atributos).toEqual({ Presentación: 'caja de 5 unidades' });
    expect(a.descripcion).toBe('Guantes Rostaing. Talla según referencia DURA1PRO-IT10.');
    expect(a.formato).toEqual({ tipo: 'caja', unidades: 5, etiqueta: 'Caja 5 ud' });
  });

  it('coplant 010362V (Deroma fuera de rango): va a COPLANT, caja de juegos, el valor se corta en la frase', () => {
    const p = woo({ id: 9593, name: 'Bol Gypse Set/4 Gris (27-51)', sku: '010362V', description: '<p>Colección: Gypse. Medidas: 51,00 cm. Altura: 49,00 cm. La unidad de venta es un juego de 4 piezas.</p>' }, 'Deroma', ['Fibra', 'Gypse Gris'], 2);
    expect(asignarProveedor(p, PROVS).id).toBe('coplant');
    const a = norm(p, 'coplant');
    expect(a.atributos).toEqual({ Colección: 'Gypse', Medidas: '51,00 cm', Altura: '49,00 cm' });
    expect(a.descripcion).toBe('La unidad de venta es un juego de 4 piezas.');
    expect(a.formato).toEqual({ tipo: 'caja', unidades: 2, etiqueta: 'Caja 2 juegos' });
    expect(a.nombreBotanico).toBeNull();
    expect(a.equivalencias).toBeNull();
    expect(a.disponible?.fecha).toBe('2026-12-02');
  });

  it('coplant (marca propia): botánico, maceta, altura y equivalencias en plantas', () => {
    const a = norm(
      woo({ id: 5436, name: 'Bergenia cordifolia 3L 30/40', sku: '5436', description: '<p>Bergenia cordifolia 3L 30/40<br />\nPlantas por piso: 21<br />\nPlantas por carry: 84</p>' }, 'Coplant', ['TAPIZANTES - VIVACES']),
      'coplant',
    );
    expect(a.nombreBotanico).toBe('Bergenia cordifolia');
    expect(a.atributos).toEqual({ Maceta: '3L', Altura: '30/40' });
    expect(a.equivalencias).toEqual({ cajasPorPiso: null, pisosPorCarry: null, plantasPorPiso: 21, plantasPorCarry: 84 });
    expect(a.disponible!.cantidad % 21).toBe(0);
  });
});

describe('saltos suaves dentro de viñetas (Fiskars/Gerber)', () => {
  it('G1014864: la continuación se une a su viñeta y el atributo no se trunca', () => {
    const a = norm(
      woo({ id: 1, name: 'Impromptu™ Pen', sku: 'G1014864', description: '<p>Impromptu™ Pen<br />\n&#8211; Fabricado en acero.<br />\n&#8211; Dos funciones: bolígrafo y rompedor de<br />\nvidrio para emergencias.<br />\n&#8211; Unid. por caja: 3</p>' }, 'Gerber', ['Supervivencia']),
      'fiskars-gerber',
    );
    expect(a.atributos).toEqual({ 'Dos funciones': 'bolígrafo y rompedor de vidrio para emergencias', 'Unidades por caja': '3' });
    expect(a.descripcion).toBe('Impromptu™ Pen\nFabricado en acero.');
  });

  it('F1027226: no se crea el atributo falso «Comunes» y la frase queda entera', () => {
    const a = norm(
      woo({ id: 2, name: 'Cúter CarbonMax', sku: 'F1027226', description: '<p>Cúter para instaladores de yeso<br />\nCarbonMax™<br />\n&#8211; Contiene las dos herramientas más<br />\ncomunes: cúter y sierra para cortar a<br />\ntravés de los tabiques.<br />\n&#8211; Longitud: 26 cm<br />\n&#8211; Unidades por caja: 6</p>' }, 'Fiskars', ['Cúters']),
      'fiskars-gerber',
    );
    expect(a.atributos).toEqual({ Longitud: '26 cm', 'Unidades por caja': '6' });
    expect(a.descripcion).toBe(
      'Cúter para instaladores de yeso\nCarbonMax™\nContiene las dos herramientas más comunes: cúter y sierra para cortar a través de los tabiques.',
    );
  });

  it('una línea con mayúscula tras una frase completa no se une a la viñeta; sin viñetas no se une nada', () => {
    expect(lineasLogicas('– Varilla (90-140cm).\nExtensible: 50cm')).toEqual(['Varilla (90-140cm).', 'Extensible: 50cm']);
    // No regresión (catral/poleplants, sin viñetas): cada línea sigue siendo una línea lógica.
    expect(lineasLogicas('Nombre común: ROSA\nla otra línea\nCajas por piso: 9')).toEqual(['Nombre común: ROSA', 'la otra línea', 'Cajas por piso: 9']);
    const d = analizarDescripcion('<p>Nombre común: CACTUS<br />\ncon flor<br />\nPisos por carro: 9</p>', 'x');
    expect(d.atributos).toEqual({ 'Nombre común': 'CACTUS' });
    expect(d.descripcion).toBe('con flor');
    expect(d.equiv).toEqual({ 'pisos por carro': 9 });
  });

  it('casos nuevos: valor con punto interno y continuación de una frase no viñeteada', () => {
    const a = analizarDescripcion(
      '<p>Tijera<br />\n&#8211; Capacidad de corte: Hasta 16 mm en acero inox. de<br />\ncalibre 20.<br />\n&#8211; Unidades por caja: 8</p>',
      'Tijera',
    );
    expect(a.atributos).toEqual({ 'Capacidad de corte': 'Hasta 16 mm en acero inox. de calibre 20', 'Unidades por caja': '8' });
    const b = analizarDescripcion('<p>Afilador<br />\n&#8211; Devuelve el afilado a las hojas.<br />\nNo apto para hojas curvadas, dentadas o<br />\nestriadas.</p>', 'Afilador');
    expect(b.descripcion).toBe('Afilador\nDevuelve el afilado a las hojas.\nNo apto para hojas curvadas, dentadas o estriadas.');
  });

  it('«Long total» y «Longitud total» son la misma clave', () => {
    const d = analizarDescripcion('<p>&#8211; Long total: 40 cm<br />\n&#8211; Longitud total: 41 cm</p>', 'x');
    expect(Object.keys(d.atributos)).toEqual(['Longitud total']);
  });
});

describe('nombre Coplant con calificadores', () => {
  it('DP/DC son diámetros, no la altura', () => {
    expect(parserNombreCoplant('Gardenia jasminoides «Grandiflora» 30L 50/60 DP 90/100')).toMatchObject({
      altura: '50/60',
      otras: { 'Diámetro planta': '90/100' },
    });
    expect(parserNombreCoplant('Acer palmatum 15L Ht 80/90 100/130 DC 60/80')).toMatchObject({
      altura: '100/130',
      otras: { 'Diámetro copa': '60/80' },
    });
    expect(parserNombreCoplant('Acer palmatum 15L Deco Ht 80 100 DC 70/90')).toMatchObject({ altura: null, otras: { 'Diámetro copa': '70/90' } });
    const a = norm(woo({ id: 3, name: 'Gardenia jasminoides 30L 50/60 DP 90/100', sku: 'c1', description: '' }, 'Coplant', ['ARBUSTOS']), 'coplant');
    expect(a.atributos).toEqual({ Maceta: '30L', Altura: '50/60', 'Diámetro planta': '90/100' });
  });

  it('«Ø70-80» corta el nombre botánico', () => {
    expect(parserNombreCoplant('Olea europaea Ø70-80 Ejemplar').botanico).toBe('Olea europaea');
    expect(parserNombreCoplant('Olea europaea 90L Ht 190/20 290/300 Ø20-25').botanico).toBe('Olea europaea');
  });
});

describe('piezas sueltas', () => {
  it('asignarProveedor respeta rango y marcas múltiples; falla con marca desconocida', () => {
    const base = { id: 9204, name: 'x', sku: 'x', description: '' };
    expect(asignarProveedor(woo(base, 'Deroma', []), PROVS).id).toBe('fansa-deroma');
    expect(asignarProveedor(woo({ ...base, id: 9597 }, 'Deroma', []), PROVS).id).toBe('fansa-deroma');
    expect(asignarProveedor(woo({ ...base, id: 9500 }, 'Deroma', []), PROVS).id).toBe('coplant');
    expect(asignarProveedor(woo(base, 'Gerber', []), PROVS).id).toBe('fiskars-gerber');
    expect(() => asignarProveedor(woo(base, 'Otra', []), PROVS)).toThrow(/Sin proveedor/);
  });

  it('formatoDe: juego sin múltiplo, caja de juegos y caja normal', () => {
    expect(formatoDe(1, 'La unidad de venta es un juego de 5 piezas.')).toEqual({ tipo: 'unidad', unidades: 1, etiqueta: 'Juego 5 pzs' });
    expect(formatoDe(3, 'Set de 6 piezas')).toEqual({ tipo: 'caja', unidades: 3, etiqueta: 'Caja 3 juegos' });
    expect(formatoDe(12, '')).toEqual({ tipo: 'caja', unidades: 12, etiqueta: 'Caja 12 ud' });
  });

  it('elegirFamilia: la más amplia, sin OUTLET; empate alfabético; solo OUTLET → familia principal', () => {
    const f = frecuenciaCategorias([['B', 'A'], ['B'], ['A', 'C', 'OUTLET']]);
    expect(elegirFamilia(['A', 'B'], f)).toBe('A');
    expect(elegirFamilia(['C', 'OUTLET', 'B'], f)).toBe('B');
    expect(elegirFamilia(['OUTLET'], f)).toBe('A'); // solo OUTLET → familia principal del proveedor, nunca OUTLET
    expect(elegirFamilia([], new Map())).toBe('Sin familia');
    const a = norm(woo({ id: 1, name: 'n', sku: 's', description: '' }, 'Nortene', ['OUTLET', 'Z']), 'catral-nortene');
    expect(a.familia).toBe('Z');
    expect(a.outlet).toBe(true);
    // Solo OUTLET: familia principal del proveedor (la más frecuente), nunca OUTLET.
    const solo = norm(woo({ id: 2, name: 'n', sku: 's2', description: '' }, 'Nortene', ['OUTLET']), 'catral-nortene', [['Y'], ['Y'], ['Z']]);
    expect(solo.familia).toBe('Y');
    expect(solo.outlet).toBe(true);
  });

  it('currency_minor_unit se respeta y uno inválido falla', () => {
    const p = woo({ id: 1, name: 'n', sku: 's', description: '' }, 'Nortene', ['Z']);
    p.prices = { price: '12500', regular_price: '12500', currency_minor_unit: 3 };
    expect(norm(p, 'catral-nortene').precioNeto).toBe(12.5);
    p.prices.currency_minor_unit = undefined as unknown as number;
    expect(() => norm(p, 'catral-nortene')).toThrow(/currency_minor_unit/);
  });

  it('parserNombreCoplant: macetas M9, Airpot y sin patrón', () => {
    expect(parserNombreCoplant('Ophiopogon «Kyoto» M9')).toEqual({ botanico: 'Ophiopogon «Kyoto»', maceta: 'M9', altura: null, otras: {} });
    expect(parserNombreCoplant('Fagus sylvatica Airpot 700').botanico).toBe('Fagus sylvatica');
    expect(parserNombreCoplant('Castanea sativa Ejemplar').botanico).toBe('Castanea sativa');
  });

  it('disponibleSimulado es determinista y múltiplo de la logística; textoPrecio separa los spans', () => {
    const eq = { cajasPorPiso: 5, pisosPorCarry: 2, plantasPorPiso: null, plantasPorCarry: null };
    const f = formatoDe(18, '');
    const a = disponibleSimulado('x:1', f, eq, '2026-12-04');
    expect(a).toEqual(disponibleSimulado('x:1', f, eq, '2026-12-04'));
    expect(a.cantidad % 90).toBe(0);
    expect(textoPrecio(htmlPvpNeto('1,00', '0,50'))).toBe('PVP: 1,00 € · Precio neto: 0,50 €');
  });
});
