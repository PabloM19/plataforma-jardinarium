import { expect, test } from '@playwright/test';
import { entrarComo } from './ayudas';

test.beforeEach(async ({ page }) => {
  await page.route(/centrojardineria\.eu/, (r) => r.abort());
});

const AVISO_MINIMO = /para el pedido mínimo|Pedido mínimo alcanzado/;

test('en solicitudes tramitadas no sale ningún aviso de pedido mínimo, ni en Central ni en el socio', async ({ page }) => {
  await entrarComo(page, 'central');
  await page.goto('/central/solicitudes?estado=tramitada');
  const filas = page.getByTestId('solicitud-central');
  await expect(filas).toHaveCount(3);
  const hrefs = await filas.getByRole('link').evaluateAll((els) => els.map((e) => e.getAttribute('href')!));
  for (const href of hrefs) {
    await page.goto(href);
    await expect(page.getByTestId('chapa-cierre')).toBeVisible(); // «Solicitud cerrada», o «falta confirmar el porte» si queda alguno
    await expect(page.locator('main')).not.toContainText(AVISO_MINIMO);
  }
  // Una abierta sí conserva el aviso de mínimo cuando no se alcanza (la recibida de Cornellà del escenario).
  await page.goto('/central/solicitudes?estado=recibida');
  await page.getByTestId('solicitud-central').first().getByRole('link').click();
  await expect(page.locator('main')).toContainText(AVISO_MINIMO);

  await entrarComo(page, 'berroa');
  await page.goto('/socio/solicitudes?pestana=historico');
  await expect(page.getByTestId('solicitud').first()).toBeVisible();
  const propias = page.getByTestId('solicitud').getByRole('link');
  const n = await propias.count();
  expect(n).toBeGreaterThan(0);
  const enlaces = await propias.evaluateAll((els) => els.map((e) => e.getAttribute('href')!).filter(Boolean));
  for (const href of new Set(enlaces)) {
    await page.goto(href);
    await expect(page.locator('main')).not.toContainText(AVISO_MINIMO);
  }
});

test('el buscador global es un combobox con teclado: flechas, opción activa e Intro', async ({ page }) => {
  await entrarComo(page, 'berroa');
  await page.goto('/socio');
  const buscador = page.getByRole('combobox', { name: /Producto, referencia, EAN o proveedor/ });
  await expect(buscador).toHaveAttribute('aria-expanded', 'false');
  await buscador.fill('balconera');
  await expect(buscador).toHaveAttribute('aria-expanded', 'true');
  const lista = page.getByRole('listbox', { name: 'Sugerencias' });
  await expect(lista.getByRole('option').first()).toBeVisible();
  await buscador.press('ArrowDown');
  const activa = await buscador.getAttribute('aria-activedescendant');
  expect(activa).toBeTruthy();
  await expect(page.locator(`[id="${activa}"]`)).toHaveAttribute('aria-selected', 'true');
  await buscador.press('Enter');
  await expect(page).toHaveURL(/\/socio\/producto\//);
});
