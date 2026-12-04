import { expect, test } from '@playwright/test';

test('/socio renderiza el shell con emblema y menú del socio', async ({ page }) => {
  await page.goto('/socio');
  await expect(page.getByAltText('Emblema de Jardinarium')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Menú del socio' })).toBeVisible();
  await expect(page.getByText('Área de Socios')).toBeVisible();
});

test('/central renderiza el shell con emblema y menú de Central', async ({ page }) => {
  await page.goto('/central');
  await expect(page.getByAltText('Emblema de Jardinarium')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Menú de Central' })).toBeVisible();
  await expect(page.getByText('Central de Compras')).toBeVisible();
});

test('/socio/inexistente muestra «No encontrado»', async ({ page }) => {
  await page.goto('/socio/inexistente');
  await expect(page.getByRole('heading', { name: 'No encontrado' })).toBeVisible();
});

test('la app no hace peticiones a otros orígenes', async ({ page, baseURL }) => {
  const externas: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith(baseURL!) && !r.url().startsWith('data:')) externas.push(r.url());
  });
  await page.goto('/socio');
  await page.waitForLoadState('networkidle');
  expect(externas).toEqual([]);
});
