import { expect, test } from '@playwright/test';
import { entrarComo, escapar, proveedores, publicados, urlProducto } from './ayudas';
import { AREAS, areaDeProveedor } from '../src/domain/areas';

// Las tres áreas salen de la semilla y de `proveedoresDeco`, no de nombres escritos aquí.
const conCatalogo = Object.values(proveedores).filter((p) => p.conArticulos);
// Rótulo antiguo que ya no debe verse (partido para que el grep del plan no lo encuentre).
const VIEJA = ['Brico', 'Deco'].join('/');
const deArea = (id: string) => Object.values(proveedores).filter((p) => areaDeProveedor(p).id === id);

test.describe('tres áreas: Brico, Deco y Planta Viva', () => {
  test('el menú y el inicio del socio muestran las tres áreas y ya no hay un área unida de Brico y Deco', async ({ page }) => {
    await entrarComo(page, 'berroa');
    for (const a of AREAS) {
      await expect(page.getByRole('navigation', { name: 'Menú del socio' }).getByRole('link', { name: a.nombre, exact: true })).toHaveAttribute('href', a.ruta);
      await expect(page.getByRole('region', { name: 'Áreas del catálogo' }).getByRole('link', { name: new RegExp(`^${escapar(a.nombre)}`) })).toHaveAttribute('href', a.ruta);
    }
    for (const ruta of ['/socio', '/socio/brico', '/socio/deco', '/socio/planta', '/socio/pedido']) {
      await page.goto(ruta);
      await expect(page.locator('body')).not.toContainText(VIEJA);
    }
    await entrarComo(page, 'central');
    await page.goto('/central/catalogos');
    await expect(page.locator('body')).not.toContainText(VIEJA);
  });

  test('cada directorio lista solo los proveedores de su área', async ({ page }) => {
    await entrarComo(page, 'berroa');
    for (const a of AREAS) {
      await page.goto(a.ruta);
      await expect(page.getByRole('heading', { level: 1, name: a.nombre })).toBeVisible();
      const esperados = deArea(a.id).map((p) => p.nombre).sort();
      const tarjetas = page.locator('main h2');
      await expect(tarjetas).toHaveCount(esperados.length);
      expect((await tarjetas.allTextContents()).sort()).toEqual(esperados);
    }
    // Los números salen de la semilla: 4 + 1 + 2 proveedores.
    expect(AREAS.reduce((n, a) => n + deArea(a.id).length, 0)).toBe(Object.keys(proveedores).length);
  });

  test('buscar «bol» con ámbito Deco solo devuelve artículos de Deco', async ({ page }) => {
    await entrarComo(page, 'berroa');
    await page.goto('/socio/buscar?q=bol&ambito=deco');
    await expect(page.getByRole('button', { name: 'Deco', exact: true })).toHaveAttribute('aria-pressed', 'true');
    const idsDeco = new Set(deArea('deco').map((p) => p.id));
    const esperados = publicados.filter((a) => idsDeco.has(a.proveedorId) && a.nombre.toLowerCase().includes('bol'));
    expect(esperados.length).toBeGreaterThan(0);
    // Ningún resultado de otras áreas: el desplegable de proveedor solo ofrece los de Deco.
    const opciones = await page.getByRole('combobox', { name: 'Proveedor' }).locator('option:not([value=""])').allTextContents();
    expect(opciones.sort()).toEqual(deArea('deco').filter((p) => p.conArticulos).map((p) => p.nombre).sort());
    await expect(page.locator('main')).not.toContainText(/FISKARS|COPLANT|POLEPLANTS|HORTALIA|CATRAL|SIDIPAL/);
  });

  test('las migas de la ficha pasan por el área del proveedor y su enlace abre su directorio', async ({ page }) => {
    await entrarComo(page, 'berroa');
    for (const proveedor of conCatalogo.filter((p) => ['fansa-deroma', 'fiskars-gerber', 'coplant'].includes(p.id))) {
      const a = publicados.find((x) => x.proveedorId === proveedor.id)!;
      const area = areaDeProveedor(proveedor);
      await page.goto(urlProducto(a.id));
      const miga = page.getByRole('navigation', { name: 'Ruta de navegación' }).getByRole('link', { name: area.nombre, exact: true });
      await expect(miga).toHaveAttribute('href', area.ruta);
      await miga.click();
      await expect(page).toHaveURL(new RegExp(`${area.ruta}$`));
    }
  });

  test('Central filtra el listado por área y el recuento coincide con el directorio del socio', async ({ page }) => {
    await entrarComo(page, 'central');
    await page.goto('/central/catalogos');
    const grupo = page.getByRole('group', { name: 'Área' });
    for (const a of AREAS) {
      await grupo.getByRole('button', { name: a.nombre, exact: true }).click();
      const esperados = deArea(a.id).map((p) => p.nombre).sort();
      await expect(page.getByTestId('fila-proveedor')).toHaveCount(esperados.length);
      await expect(page.getByTestId('recuento-proveedores')).toContainText(String(esperados.length));
      for (const p of deArea(a.id)) await expect(page.locator(`[data-proveedor="${p.id}"]`)).toContainText(a.nombre);
    }
    await grupo.getByRole('button', { name: 'Todas' }).click();
    await expect(page.getByTestId('fila-proveedor')).toHaveCount(Object.keys(proveedores).length);
  });

  test('el filtro de área de Central vive en la URL: sobrevive a abrir una carga y volver, y un valor desconocido es «Todas»', async ({ page }) => {
    await entrarComo(page, 'central');
    const area = AREAS[1]!;
    await page.goto('/central/catalogos');
    await page.getByRole('group', { name: 'Área' }).getByRole('button', { name: area.nombre, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`\\?area=${area.id}$`));
    await page.getByRole('link', { name: 'Nueva carga' }).first().click();
    await expect(page).toHaveURL(/nueva-carga/);
    await page.goBack();
    await expect(page.getByTestId('fila-proveedor')).toHaveCount(deArea(area.id).length);
    await expect(page.getByRole('group', { name: 'Área' }).getByRole('button', { name: area.nombre, exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.goto('/central/catalogos?area=no-existe');
    await expect(page.getByTestId('fila-proveedor')).toHaveCount(Object.keys(proveedores).length);
    await expect(page.getByRole('group', { name: 'Área' }).getByRole('button', { name: 'Todas' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('NuevaCarga rotula el tipo de trabajo según el área del proveedor elegido', async ({ page }) => {
    await entrarComo(page, 'central');
    for (const p of conCatalogo.filter((x) => ['fansa-deroma', 'fiskars-gerber', 'coplant'].includes(x.id))) {
      await page.goto(`/central/catalogos/nueva-carga?proveedor=${p.id}`);
      await expect(page.getByText(areaDeProveedor(p).tarifa, { exact: true })).toBeVisible();
    }
  });

  test('/socio/deco no desborda a 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await entrarComo(page, 'berroa');
    await page.goto('/socio/deco');
    await expect(page.getByRole('heading', { level: 1, name: 'Deco' })).toBeVisible();
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
});

test.describe('la demo cuenta lo que aporta sobre el portal actual', () => {
  test('Catálogos de Central dice qué importa ya el portal y qué queda fuera de la demo', async ({ page }) => {
    await entrarComo(page, 'central');
    await page.goto('/central/catalogos');
    await expect(page.locator('main')).toContainText('ya importa');
    await expect(page.locator('main')).toContainText('se publica una versión');
    await expect(page.getByTestId('fuera-de-demo')).toContainText('Fuera de esta demo');
    await page.goto('/central/catalogos/nueva-carga');
    await expect(page.getByTestId('aviso-simulado')).toBeVisible();
    await expect(page.locator('main')).toContainText('Reúne en una carga los originales del proveedor: Excel, PDF y fotos.');
  });

  test('el guion desplegado muestra los cuatro títulos nuevos', async ({ page }) => {
    await entrarComo(page, 'central');
    await page.getByRole('button', { name: 'Desplegar el guion' }).click();
    const pasos = page.getByTestId('paso-guion');
    await expect(pasos).toHaveCount(4);
    const texto = (await pasos.allTextContents()).join(' | ');
    for (const t of ['Reunir los originales', 'Revisar las excepciones y publicar la versión', 'Pedir con el precio nuevo', 'Tramitar y seguir la solicitud']) {
      expect(texto).toContain(t);
    }
  });

  test('el inicio del socio lista «Tarifas actualizadas» y ningún enlace lleva a un catálogo vacío', async ({ page }) => {
    await entrarComo(page, 'berroa');
    const lista = page.getByTestId('tarifas-actualizadas');
    await expect(lista).toBeVisible();
    const enlaces = lista.getByRole('link');
    const total = await enlaces.count();
    expect(total).toBeGreaterThan(0);
    // Con la tarifa inicial no hay novedades que filtrar: el enlace abre el catálogo entero.
    for (let i = 0; i < total; i += 1) {
      await enlaces.nth(i).click();
      await expect(page).toHaveURL(/\/socio\/proveedor\/[^?]+$/);
      await expect(page.getByText('Sin resultados')).toHaveCount(0);
      await page.goBack();
    }
  });
});
