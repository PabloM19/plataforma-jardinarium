import { expect, test, type Page } from '@playwright/test';
import { anadirAlPedido, articuloConDisponible, entrarComo } from './ayudas';

/**
 * `vite preview` aplica las cabeceras de `vercel.json`. Se recorre la app con la CSP puesta y se comprueba que
 * no hay ninguna violación (ni en consola ni por el evento `securitypolicyviolation`).
 */
test.beforeEach(async ({ page }) => {
  await page.route(/centrojardineria\.eu/, (r) => r.abort());
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
});

const violaciones = (page: Page) => page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);

test('las cabeceras de seguridad llegan y el recorrido no provoca violaciones de CSP', async ({ page }) => {
  const consola: string[] = [];
  page.on('console', (m) => m.type() === 'error' && consola.push(m.text()));
  const respuesta = await page.goto('/acceso');
  const cab = respuesta!.headers();
  expect(cab['content-security-policy']).toContain("default-src 'self'");
  expect(cab['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(cab['permissions-policy']).toBe('camera=(), microphone=(), geolocation=()');
  expect(cab['x-robots-tag']).toBe('noindex');

  const articulo = articuloConDisponible('fansa-deroma', 3);
  await entrarComo(page, 'berroa');
  await page.goto('/socio');
  await expect(page.getByRole('heading', { name: 'Destacados de la tarifa' })).toBeVisible({ timeout: 15_000 });
  await page.goto('/socio/proveedor/fansa-deroma?vista=tabla');
  await expect(page.getByRole('main').getByText(/artículos/).first()).toBeVisible();
  await anadirAlPedido(page, articulo.id, 1);
  await page.goto('/socio/pedido/revision');
  await expect(page.getByRole('button', { name: 'Enviar solicitud a Jardinarium' })).toBeVisible();
  await entrarComo(page, 'central');
  await page.goto('/central/catalogos');
  await expect(page.getByRole('heading', { name: /Catálogos/ }).first()).toBeVisible();
  expect(await violaciones(page)).toEqual([]);
  expect(consola.filter((c) => /Content Security Policy|CSP/i.test(c))).toEqual([]);
});
