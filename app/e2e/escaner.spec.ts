import { expect, test } from '@playwright/test';
import { entrarComo, porId, publicados } from './ayudas';
import { formatEuros, totalLinea } from '../src/domain/dinero';

/** Artículo publicado de un proveedor cuya referencia no se repite en ningún otro (lectura sin ambigüedad). */
const referenciaUnica = (proveedorId: string) =>
  publicados.find(
    (a) =>
      a.proveedorId === proveedorId &&
      a.formato.unidades > 1 &&
      publicados.filter((x) => x.referencia.toLowerCase() === a.referencia.toLowerCase()).length === 1 &&
      (!a.disponible || (a.disponible.unidad === 'cajas' ? a.disponible.cantidad >= 2 : a.disponible.cantidad >= 2 * a.formato.unidades)),
  )!;
const fansa = porId['fansa-deroma:013870']!;
const fiskars = referenciaUnica('fiskars-gerber');
const coplant = referenciaUnica('coplant');

const ESCANER = '/socio/escaner';
const lector = (page: import('@playwright/test').Page) => page.getByLabel('Código o referencia');
const leer = async (page: import('@playwright/test').Page, codigo: string) => {
  await lector(page).fill(codigo);
  await lector(page).press('Enter');
};

test.beforeEach(async ({ page }) => {
  await entrarComo(page, 'berroa');
  await page.goto(ESCANER);
});

test('un código añade 1 caja, repetirlo suma otra y el importe es el de 2 cajas', async ({ page }) => {
  await expect(lector(page)).toBeFocused();
  await expect(page.getByText(/Sin cámara en la demo\. La tarifa no trae EAN: se usa la referencia\./)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Pasar a mi pedido/ })).toBeDisabled();

  await leer(page, fansa.referencia);
  const linea = page.getByTestId('linea-borrador');
  await expect(linea).toHaveCount(1);
  await expect(linea).toContainText(fansa.nombre);
  await expect(linea).toContainText(fansa.referencia);
  await expect(linea).toContainText('FANSA - DEROMA');
  await expect(linea).toContainText('Deco');
  await expect(linea).toContainText(fansa.formato.etiqueta);
  await expect(linea.getByRole('textbox', { name: /Cantidad de/ })).toHaveValue('1');
  await expect(linea.getByTestId('importe-borrador')).toHaveText(formatEuros(totalLinea(fansa.precioNeto, fansa.formato.unidades, 1)));
  await expect(lector(page)).toHaveValue('');

  await leer(page, fansa.referencia.toLowerCase());
  await expect(linea).toHaveCount(1);
  await expect(linea.getByRole('textbox', { name: /Cantidad de/ })).toHaveValue('2');
  const dos = formatEuros(totalLinea(fansa.precioNeto, fansa.formato.unidades, 2));
  await expect(linea.getByTestId('importe-borrador')).toHaveText(dos);
  await expect(page.getByRole('button', { name: `Pasar a mi pedido (1 línea · ${dos})` })).toBeEnabled();
});

test('una referencia de vivero se rechaza por área y un código desconocido ofrece buscarlo', async ({ page }) => {
  await leer(page, coplant.referencia);
  await expect(page.getByText('No es de Brico ni Deco')).toBeVisible();
  await expect(page.getByTestId('linea-borrador')).toHaveCount(0);

  await leer(page, 'zzzz');
  await expect(page.getByText('No encontramos zzzz')).toBeVisible();
  await expect(page.getByTestId('linea-borrador')).toHaveCount(0);
  await page.getByRole('link', { name: 'Buscar “zzzz” en el catálogo' }).click();
  await expect(page).toHaveURL(/\/socio\/buscar\?q=zzzz$/);
  await expect(page.getByRole('combobox', { name: /Producto, referencia, EAN o proveedor/ })).toHaveValue('zzzz');
});

test('el texto escrito se muestra tal cual, no se interpreta y el enlace lo codifica', async ({ page }) => {
  const raro = '<b>x</b> & a/b?';
  await leer(page, raro);
  await expect(page.getByText(`No encontramos ${raro}`)).toBeVisible();
  await expect(page.locator('[data-testid="resultado-lectura"] b')).toHaveCount(0);
  await page.getByRole('link', { name: `Buscar “${raro}” en el catálogo` }).click();
  expect(new URL(page.url()).searchParams.get('q')).toBe(raro);
  await page.goto(ESCANER);
  await expect(lector(page)).toHaveAttribute('maxlength', '64');
});

test('«Pasar a mi pedido» lleva al pedido con las mismas líneas y deja el borrador vacío', async ({ page }) => {
  await leer(page, fansa.referencia);
  await leer(page, fansa.referencia);
  await leer(page, fiskars.referencia);
  await expect(page.getByTestId('linea-borrador')).toHaveCount(2);
  const total = formatEuros(
    totalLinea(fansa.precioNeto, fansa.formato.unidades, 2) + totalLinea(fiskars.precioNeto, fiskars.formato.unidades, 1),
  );
  await page.getByRole('button', { name: `Pasar a mi pedido (2 líneas · ${total})` }).click();
  await expect(page).toHaveURL(/\/socio\/pedido$/);
  await expect(page.getByTestId('bloque-proveedor')).toHaveCount(2);
  await expect(page.getByRole('textbox', { name: new RegExp(`^Cantidad de ${fansa.nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) })).toHaveValue('2');
  await expect(page.getByRole('textbox', { name: new RegExp(`^Cantidad de ${fiskars.nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) })).toHaveValue('1');

  await page.goto(ESCANER);
  await expect(page.getByTestId('linea-borrador')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Pasar a mi pedido/ })).toBeDisabled();
});

test('el borrador es de cada garden y «Reiniciar demo» lo vacía', async ({ page }) => {
  await leer(page, fansa.referencia);
  await expect(page.getByTestId('linea-borrador')).toHaveCount(1);
  await entrarComo(page, 'cornella');
  await page.goto(ESCANER);
  await expect(page.getByTestId('linea-borrador')).toHaveCount(0);
  await entrarComo(page, 'berroa');
  await page.goto(ESCANER);
  await expect(page.getByTestId('linea-borrador')).toHaveCount(1);
  await page.getByRole('button', { name: 'Reiniciar demo' }).click();
  await page.getByRole('button', { name: 'Sí, reiniciar' }).click();
  await expect(page).toHaveURL(/\/acceso$/);
  await entrarComo(page, 'berroa');
  await page.goto(ESCANER);
  await expect(page.getByTestId('linea-borrador')).toHaveCount(0);
});

test('«Pedido por escáner» aparece en Brico y Deco, en el inicio y no en Planta Viva', async ({ page }) => {
  const entrada = page.getByRole('link', { name: 'Pedido por escáner' });
  for (const ruta of ['/socio/brico', '/socio/deco']) {
    await page.goto(ruta);
    await expect(entrada).toBeVisible();
  }
  await page.goto('/socio/planta');
  await expect(page.getByRole('heading', { name: 'Planta Viva' })).toBeVisible();
  await expect(entrada).toHaveCount(0);
  await page.goto('/socio');
  await entrada.click();
  await expect(page).toHaveURL(/\/socio\/escaner$/);
});

test('sin cámara y sin peticiones a otro origen durante el flujo', async ({ page }) => {
  const origen = new URL(page.url()).origin;
  const ajenas: string[] = [];
  page.on('request', (r) => {
    if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== origen && !/centrojardineria\.eu/.test(r.url())) ajenas.push(r.url());
  });
  await page.addInitScript(() => {
    (window as unknown as { __camara: number }).__camara = 0;
    const md = navigator.mediaDevices;
    if (md) md.getUserMedia = () => { (window as unknown as { __camara: number }).__camara++; return Promise.reject(new Error('sin cámara')); };
  });
  await page.goto(ESCANER);
  await leer(page, fansa.referencia);
  await leer(page, 'zzzz');
  await page.getByRole('button', { name: /^Pasar a mi pedido/ }).click();
  await expect(page).toHaveURL(/\/socio\/pedido$/);
  expect(await page.evaluate(() => (window as unknown as { __camara: number }).__camara)).toBe(0);
  expect(ajenas).toEqual([]);
});

test.describe('a 390 px', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('no desborda y el botón principal queda visible', async ({ page }) => {
    await page.goto(ESCANER);
    await leer(page, fansa.referencia);
    await leer(page, fiskars.referencia);
    const boton = page.getByRole('button', { name: /^Pasar a mi pedido/ });
    await boton.scrollIntoViewIfNeeded();
    await expect(boton).toBeInViewport({ ratio: 1 });
    const { scrollWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth }));
    expect(scrollWidth).toBeLessThanOrEqual(390);
  });

  test('un código de 64 caracteres sin espacios no desborda en los avisos ni en el enlace de búsqueda', async ({ page }) => {
    const largo = 'x'.repeat(64);
    const ancho = () => page.evaluate(() => document.documentElement.scrollWidth);
    await page.goto(ESCANER);
    await leer(page, largo);
    await expect(page.getByText(`No encontramos ${largo}`)).toBeVisible();
    await expect(page.getByRole('link', { name: `Buscar “${largo}” en el catálogo` })).toBeVisible();
    expect(await ancho()).toBeLessThanOrEqual(390);
    // «No es de Brico ni Deco» pinta el código tecleado: referencia de vivero pegada a un texto largo en el mismo párrafo.
    await leer(page, coplant.referencia);
    await expect(page.getByText('No es de Brico ni Deco')).toBeVisible();
    expect(await ancho()).toBeLessThanOrEqual(390);
  });
});
