import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(__dirname, 'estilos.css'), 'utf8');

describe('tokens de marca', () => {
  it.each([
    ['--color-marca', '#006341'],
    ['--color-marca-oscuro', '#073c2d'],
    ['--color-lima', '#c6d400'],
  ])('%s vale %s', (token, valor) => {
    expect(css).toMatch(new RegExp(`${token}:\\s*${valor}`));
  });

  it('no carga fuentes ni recursos de CDN externos', () => {
    expect(css).not.toMatch(/fonts\.googleapis|fonts\.gstatic|cdn\./);
  });
});
