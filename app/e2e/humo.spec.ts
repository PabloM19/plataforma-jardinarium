import { expect, test } from '@playwright/test';
import { abrirAccesosDemo, entrarComo } from './ayudas';

test('sin sesión, /socio y /central llevan a /acceso, que muestra el formulario y los usuarios de la demo', async ({ page }) => {
  for (const ruta of ['/socio', '/central', '/']) {
    await page.goto(ruta);
    await expect(page).toHaveURL(/\/acceso$/);
  }
  await expect(page.getByRole('heading', { name: 'Acceder al portal' })).toBeVisible();
  // Los accesos de la demo van plegados hasta que se pulsa «Entrar en la demo».
  await expect(page.getByRole('button', { name: 'Entrar en la demo' })).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('list', { name: 'Usuarios de la demo' })).toHaveCount(0);
  await abrirAccesosDemo(page);
  await expect(page.getByRole('list', { name: 'Usuarios de la demo' }).getByRole('button', { name: /^Entrar como/ })).toHaveCount(3);
  await expect(page.getByAltText('Emblema de Jardinarium').first()).toBeVisible();
  await expect(page.getByText(/Datos reales de centrojardineria\.eu/).first()).toBeVisible();
});

test('/socio renderiza el shell con emblema y menú del socio', async ({ page }) => {
  await entrarComo(page, 'berroa');
  await expect(page.getByAltText('Emblema de Jardinarium')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Menú del socio' })).toBeVisible();
  await expect(page.getByTestId('sidebar').getByText('Área de socios')).toBeVisible();
});

test('/central renderiza el shell con emblema y menú de Central', async ({ page }) => {
  await entrarComo(page, 'central');
  await expect(page.getByAltText('Emblema de Jardinarium')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Menú de Central' })).toBeVisible();
  await expect(page.getByTestId('sidebar').getByText('Central de compras', { exact: true })).toBeVisible();
});

test('/socio/inexistente muestra «No encontrado»', async ({ page }) => {
  await entrarComo(page, 'berroa');
  await page.goto('/socio/inexistente');
  await expect(page.getByRole('heading', { name: 'No encontrado' })).toBeVisible();
});

test('la app no hace peticiones a otros orígenes', async ({ page, baseURL }) => {
  const externas: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith(baseURL!) && !r.url().startsWith('data:')) externas.push(r.url());
  });
  await entrarComo(page, 'berroa');
  await expect(page.getByRole('heading', { name: 'Destacados de la tarifa' })).toBeVisible({ timeout: 15_000 });
  await page.waitForLoadState('networkidle');
  expect(externas).toEqual([]);
});

test('en /acceso, «Entrar como Berroa» y «Entrar como Central» entran sin teclear; el formulario sigue valiendo', async ({ page }) => {
  await page.goto('/acceso');
  await abrirAccesosDemo(page);
  await page.getByRole('button', { name: /Entrar como Berroa/ }).click();
  await expect(page).toHaveURL(/\/socio$/);
  await page.goto('/acceso');
  await abrirAccesosDemo(page);
  await page.getByRole('button', { name: /Entrar como Central/ }).click();
  await expect(page).toHaveURL(/\/central$/);
  await entrarComo(page, 'cornella');
});
