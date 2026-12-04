import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { entrarComo } from './ayudas';
import { formatEuros, totalLinea } from '../src/domain/dinero';

interface Articulo {
  id: string;
  proveedorId: string;
  referencia: string;
  nombre: string;
  familia: string;
  precioNeto: number;
  formato: { unidades: number };
  disponible?: { cantidad: number; unidad: 'unidades' | 'cajas' };
  reservadoParaAlta?: boolean;
}
const semilla = JSON.parse(readFileSync(resolve('src/data/semilla-portal.json'), 'utf8')) as { articulos: Articulo[] };
const publicados = semilla.articulos.filter((a) => !a.reservadoParaAlta);
const referenciaUnica = (a: Articulo) => publicados.filter((x) => x.referencia.toLowerCase().includes(a.referencia.toLowerCase())).length === 1;

// Artículo en caja (≥ 2 ud) con al menos 2 cajas disponibles y referencia sin ambigüedad.
const conCaja = publicados.find(
  (a) => a.proveedorId === 'fansa-deroma' && a.formato.unidades > 1 && (a.disponible === undefined || a.disponible.cantidad >= 2 * a.formato.unidades) && referenciaUnica(a),
)!;
// Desviación: no hay «caja 24 con disponible de 72 ud»; se usa la misma estructura (caja N, tope de 3 cajas).
const tope3 = publicados.find(
  (a) => a.proveedorId === 'coplant' && a.formato.unidades > 1 && a.disponible?.unidad === 'unidades' && a.disponible.cantidad === 3 * a.formato.unidades && referenciaUnica(a),
)!;

test.beforeEach(async ({ page }) => {
  await entrarComo(page, 'berroa');
});

test('buscar una referencia real, abrir la ficha, fijar 2 cajas y añadir', async ({ page }) => {
  await page.goto('/socio');
  const buscador = page.getByRole('searchbox', { name: /Buscar producto/ });
  await buscador.fill(conCaja.referencia);
  await buscador.press('Enter');
  await expect(page).toHaveURL(/\/socio\/buscar\?q=/);
  await page.getByRole('heading', { name: conCaja.nombre, exact: true }).getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1, name: conCaja.nombre })).toBeVisible();

  await page.getByRole('textbox', { name: /Cantidad de/ }).fill('2');
  const importe = formatEuros(totalLinea(conCaja.precioNeto, conCaja.formato.unidades, 2));
  await expect(page.getByTestId('subtotal')).toHaveText(importe);

  await page.getByRole('button', { name: 'Añadir al pedido' }).click();
  await expect(page.getByTestId('indicador-pedido')).toHaveText(`1 línea · ${importe}`);
  await expect(page.getByRole('link', { name: /Pedido: 1 línea/ })).toHaveAttribute('href', '/socio/pedido');
});

test('tabla de pedido rápido: el tope baja la cantidad con aviso y los filtros sobreviven al cambio de vista', async ({ page }) => {
  await page.goto('/socio/proveedor/coplant?vista=tabla');
  await page.getByLabel('Familia').selectOption(tope3.familia);
  await page.getByRole('searchbox', { name: /Filtrar el catálogo/ }).fill(tope3.referencia);
  await expect(page).toHaveURL(/familia=/);

  const campo = page.getByRole('textbox', { name: new RegExp(`Cantidad de ${tope3.nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) });
  await campo.fill('5');
  await expect(campo).toHaveValue('3');
  await expect(page.getByRole('status').filter({ hasText: /Solo caben 3/ })).toBeVisible();

  await page.getByRole('button', { name: 'Cuadrícula' }).click();
  await expect(page).toHaveURL(/familia=/);
  await expect(page.getByLabel('Familia')).toHaveValue(tope3.familia);
  await page.getByRole('button', { name: 'Tabla' }).click();
  await expect(page).toHaveURL(/familia=/);
  await expect(page).toHaveURL(/vista=tabla/);
  await expect(campo).toHaveValue('3');

  const importe = formatEuros(totalLinea(tope3.precioNeto, tope3.formato.unidades, 3));
  await page.getByRole('button', { name: `Añadir selección (${importe})` }).click();
  await expect(page.getByTestId('indicador-pedido')).toHaveText(`1 línea · ${importe}`);
});

test('búsqueda sin resultados: estado vacío con el término y «Quitar filtros»', async ({ page }) => {
  await page.goto('/socio/buscar?q=zzzz-sin-resultados&ambito=planta');
  await expect(page.getByRole('heading', { name: /Sin resultados para «zzzz-sin-resultados»/ })).toBeVisible();
  await expect(page.getByRole('searchbox', { name: /Buscar producto/ })).toHaveValue('zzzz-sin-resultados');
  await page.getByRole('button', { name: 'Quitar filtros' }).first().click();
  await expect(page).not.toHaveURL(/ambito=/);
  await expect(page).toHaveURL(/q=zzzz-sin-resultados/);
});

test('la cifra de artículos del inicio coincide con la búsqueda sin término y con los accesos', async ({ page }) => {
  await page.goto('/socio');
  const texto = (await page.getByText(/Busca entre/).textContent()) ?? '';
  const total = /Busca entre ([\d.]+) artículos/.exec(texto)![1]!;
  expect(total).toBe(new Intl.NumberFormat('es-ES', { useGrouping: 'always' }).format(publicados.length));
  const accesos = (await page.getByText(/proveedores · [\d.]+ artículos/).allTextContents()).map((t) => Number(/· ([\d.]+) artículos/.exec(t)![1]!.replace('.', '')));
  expect(accesos.reduce((a, b) => a + b, 0)).toBe(publicados.length);
  await page.goto('/socio/buscar');
  await expect(page.getByText(`${total} resultados`)).toBeVisible();
});

test('directorio con fecha de actualización o «no registrada» y condiciones rotuladas', async ({ page }) => {
  await page.goto('/socio/brico');
  await expect(page.getByText('Fecha de actualización no registrada').first()).toBeVisible();
  await expect(page.getByText('Condiciones de demo').first()).toBeVisible();
});

test.describe('a 390 px', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const ruta of ['/socio', '/socio/planta', '/socio/proveedor/coplant', '/socio/proveedor/coplant?vista=tabla', '/socio/buscar?q=maceta']) {
    test(`${ruta} no desborda en horizontal`, async ({ page }) => {
      await page.goto(ruta);
      await page.waitForSelector('main');
      await page.waitForTimeout(500);
      const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      expect(sw).toBeLessThanOrEqual(cw);
    });
  }
});
