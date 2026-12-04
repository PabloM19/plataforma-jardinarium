import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { claveFoto } from '../src/ui/clave-foto';
import { anadirAlPedido, entrarComo, publicados, urlProducto } from './ayudas';

/**
 * Reunión sin wifi: con centrojardineria.eu bloqueado, ninguna pantalla del recorrido enseña un hueco en blanco.
 * Cada foto es la copia local o el estado neutro con el emblema.
 */
test.beforeEach(async ({ page }) => {
  await page.route(/centrojardineria\.eu/, (r) => r.abort());
});

const locales = new Set(JSON.parse(readFileSync(resolve('src/data/fotos-locales.json'), 'utf8')) as string[]);
const sinCopia = publicados.find((a) => /^https:/.test(a.imagenes[0] ?? '') && !locales.has(claveFoto(a.imagenes[0]!)))!;
const GUION = 'fansa-deroma';
const FIX = resolve('e2e/fixtures');

/** Sin imágenes rotas (naturalWidth 0) ni cargando: o se ve la foto o el estado neutro. */
async function sinHuecos(page: Page, etiqueta: string) {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const imgs = [...document.querySelectorAll('main img, header img')] as HTMLImageElement[];
          return imgs.filter((i) => i.getAttribute('src') && !i.closest('[role=img]') && !(i.complete && i.naturalWidth > 0) && i.getClientRects().length > 0).length;
        }),
      { message: `huecos en ${etiqueta}`, timeout: 10_000 },
    )
    .toBe(0);
}

test('el recorrido del socio sin red: copias locales donde las hay y estado neutro en el resto', async ({ page }) => {
  expect(locales.size).toBeGreaterThan(300);
  await entrarComo(page, 'berroa');
  await page.goto('/socio');
  await expect(page.getByRole('heading', { name: 'Destacados de la tarifa' })).toBeVisible();
  await sinHuecos(page, '/socio');
  expect(await page.locator('main img[src^="/img/"]').count()).toBeGreaterThan(0);

  for (const ruta of [`/socio/proveedor/${GUION}`, `/socio/proveedor/hortalia?vista=tabla`, '/socio/proveedor/coplant']) {
    await page.goto(ruta);
    await expect(page.getByRole('main').getByText(/artículos/).first()).toBeVisible();
    await sinHuecos(page, ruta);
  }

  // Un artículo sin copia local: la ficha y el pedido muestran el estado neutro de la marca.
  await page.goto(urlProducto(sinCopia.id));
  await expect(page.getByRole('img', { name: /^Sin foto:/ }).first()).toBeVisible({ timeout: 10_000 });
  await sinHuecos(page, 'ficha');
  await anadirAlPedido(page, sinCopia.id, 1);
  await page.goto('/socio/pedido');
  await expect(page.getByTestId('linea-pedido')).toHaveCount(1);
  await sinHuecos(page, 'pedido');
  await page.goto('/socio/pedido/revision');
  await sinHuecos(page, 'revisión');

  // Solicitudes del escenario: sus líneas tienen copia local o estado neutro.
  await page.goto('/socio/solicitudes/sol-2');
  await expect(page.getByText('SOL-2026-0002').first()).toBeVisible();
  await sinHuecos(page, 'detalle de solicitud');
});

test('el recorrido de Central sin red: revisión y publicación sin huecos', async ({ page }) => {
  await entrarComo(page, 'central');
  await page.goto('/central/solicitudes/sol-2');
  await sinHuecos(page, 'solicitud de Central');
  await page.goto(`/central/catalogos/nueva-carga?proveedor=${GUION}`);
  await page.locator('input[type=file]').setInputFiles([`${FIX}/tarifa-prueba.xlsx`, `${FIX}/tarifa-prueba.pdf`]);
  await page.getByRole('button', { name: /Procesar archivos/ }).click();
  const revisar = page.getByRole('button', { name: 'Revisar', exact: true });
  await expect(revisar).toBeEnabled({ timeout: 15_000 });
  await revisar.click();
  await expect(page.getByTestId('recuento-altas')).toBeVisible();
  await sinHuecos(page, 'revisión del lote');
  // Las fotos de las filas que genera la carga simulada del guion están en local.
  expect(await page.locator('main img[src^="/img/demo/"], main img[src^="/img/productos/"]').count()).toBeGreaterThan(0);
  await page.getByRole('button', { name: /Aceptar todas las filas sin incidencia/ }).click();
  await page.getByRole('button', { name: 'Publicar', exact: true }).click();
  await page.getByRole('dialog', { name: /Publicar la versión v2/ }).getByRole('button', { name: 'Confirmar publicación' }).click();
  await expect(page.getByTestId('version-publicada')).toBeVisible();
  await sinHuecos(page, 'publicación');
  await page.goto(`/central/catalogos/${GUION}`);
  await sinHuecos(page, 'catálogo de Central');
});
