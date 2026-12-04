import { expect, test } from '@playwright/test';
import { entrarComo } from './ayudas';

test.use({ viewport: { width: 390, height: 844 } });

for (const [ruta, nombreMenu] of [
  ['/socio', 'Menú del socio'],
  ['/central', 'Menú de Central'],
  ['/socio/inexistente', 'Menú del socio'],
] as const) {
  test(`${ruta} no tiene scroll horizontal a 390 px y el menú se abre con el botón`, async ({ page }) => {
    await entrarComo(page, ruta.startsWith('/central') ? 'central' : 'berroa');
    await page.goto(ruta);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);

    await expect(page.getByRole('navigation', { name: nombreMenu })).toBeHidden();
    await page.getByRole('button', { name: 'Abrir menú' }).click();
    await expect(page.getByRole('navigation', { name: nombreMenu })).toBeVisible();
    await expect(page.getByAltText('Emblema de Jardinarium')).toBeVisible();

    await page.getByRole('button', { name: 'Cerrar menú' }).click();
    await expect(page.getByRole('navigation', { name: nombreMenu })).toBeHidden();
  });
}
