import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cumpleAA, hexARgb, MINIMO_AA, mezclar, ratioContraste } from './contraste';

const css = readFileSync(resolve(__dirname, '../estilos.css'), 'utf8');
/** Valor de un token `--color-*` del CSS fuente: la tabla de pares no puede desviarse de los tokens reales. */
function token(nombre: string): string {
  const m = new RegExp(`--color-${nombre}:\\s*(#[0-9a-fA-F]{3,6})`).exec(css);
  if (!m) throw new Error(`Falta el token --color-${nombre}`);
  return m[1]!;
}

describe('contraste (WCAG AA, texto normal ≥ 4,5)', () => {
  it('la función calcula los valores de referencia', () => {
    expect(ratioContraste('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(ratioContraste('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
    expect(ratioContraste('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
    expect(hexARgb('#fff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(() => hexARgb('verde')).toThrow();
    expect(mezclar('#ffffff', '#000000', 0.5)).toBe('#808080');
  });

  it('criterio del plan: #073c2d sobre #c6d400 y #ffffff sobre #006341', () => {
    expect(ratioContraste('#073c2d', '#c6d400')).toBeGreaterThanOrEqual(MINIMO_AA);
    expect(ratioContraste('#FFFFFF', '#006341')).toBeGreaterThanOrEqual(MINIMO_AA);
  });

  // Parejas de la interfaz que se usan para texto: [texto, fondo].
  const pares: [string, string][] = [
    ['superficie', 'marca'], // botón primario
    ['marca-oscuro', 'lima'], // badge «Nuevo», conmutador activo
    ['lima', 'marca-oscuro'], // subtítulo y acentos del menú del socio
    ['oro', 'central-oscuro'], // subtítulo y acentos del menú de Central
    ['oro', 'marca-oscuro'],
    ['central-oscuro', 'oro'], // etiquetas «Región/Zona» del panel Original
    ['central', 'central-soft'],
    ['central', 'superficie'],
    ['central', 'fondo'],
    ['texto', 'fondo'],
    ['texto', 'superficie'],
    ['texto-suave', 'fondo'],
    ['texto-suave', 'superficie'],
    ['marca', 'superficie'],
    ['marca', 'fondo'],
    ['marca-oscuro', 'superficie'],
    ['marca-oscuro', 'fondo'],
    ['planta', 'planta-soft'],
    ['brico', 'brico-soft'],
    ['exito-texto', 'exito-soft'],
    ['aviso-texto', 'aviso-soft'],
    ['error-texto', 'error-soft'],
    ['info-texto', 'info-soft'],
    ['exito', 'superficie'],
    ['aviso', 'superficie'],
    ['error', 'superficie'],
    ['error', 'error-soft'],
  ];
  it.each(pares)('%s sobre %s', (texto, fondo) => {
    expect(ratioContraste(token(texto), token(fondo))).toBeGreaterThanOrEqual(MINIMO_AA);
  });

  // Texto blanco con opacidad sobre los menús oscuros (text-white/NN).
  const translucidos: [number, string][] = [
    [0.85, 'marca-oscuro'], [0.8, 'marca-oscuro'], [0.75, 'marca-oscuro'], [0.7, 'marca-oscuro'], [0.65, 'marca-oscuro'], [0.6, 'marca-oscuro'],
    [0.55, 'marca-oscuro'], [0.85, 'central-oscuro'], [0.7, 'central-oscuro'], [0.6, 'central-oscuro'], [0.75, 'marca'], [0.8, 'marca'], // final de los degradados marca-oscuro → marca
  ];
  it.each(translucidos)('blanco al %s sobre %s', (alfa, fondo) => {
    expect(cumpleAA(mezclar('#ffffff', token(fondo), alfa), token(fondo))).toBe(true);
  });
});
