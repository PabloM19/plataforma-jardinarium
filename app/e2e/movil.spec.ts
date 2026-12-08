import { resolve } from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { anadirAlPedido, articuloConDisponible, entrarComo } from './ayudas';

const ANCHO = 390;
const ALTO = 844;
const GUION = 'fansa-deroma';
const PLAZO = { timeout: 15_000 };

test.use({ viewport: { width: ANCHO, height: ALTO } });

/** Sin red hacia el portal: las fotos de origen no frenan el evento `load` ni hacen inestable el test. */
test.beforeEach(async ({ page }) => {
  await page.route(/centrojardineria\.eu/, (r) => r.abort());
});

async function sinScrollHorizontal(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(clientWidth).toBeLessThanOrEqual(ANCHO);
  expect(scrollWidth).toBeLessThanOrEqual(ANCHO);
}

/**
 * Tras hacer scroll hasta el CTA: queda dentro del viewport y nada (cabecera fija, barra inferior) lo tapa.
 * Se espera a que terminen las animaciones de entrada (`aparecer`) y se reintenta la medida hasta que se estabiliza:
 * medir a mitad de una animación daba falsos negativos bajo carga.
 */
async function ctaVisible(page: Page, cta: Locator) {
  await expect(cta).toBeVisible();
  await cta.scrollIntoViewIfNeeded();
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime as number))
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
  await expect
    .poll(
      () =>
        cta.evaluate(
          (el, [ancho, alto]) => {
            el.scrollIntoView({ block: 'center' });
            const r = el.getBoundingClientRect();
            const dentro = r.left >= 0 && r.right <= (ancho as number) && r.top >= 0 && r.bottom <= (alto as number);
            const tope = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return dentro && tope !== null && (el === tope || el.contains(tope));
          },
          [ANCHO, ALTO],
        ),
      { message: 'el CTA está dentro del viewport y no lo tapa nada', timeout: 10_000 },
    )
    .toBe(true);
}

for (const [ruta, nombreMenu] of [
  ['/socio', 'Menú del socio'],
  ['/central', 'Menú de Central'],
  ['/socio/inexistente', 'Menú del socio'],
] as const) {
  test(`${ruta} no tiene scroll horizontal a 390 px y el menú se abre con el botón`, async ({ page }) => {
    await entrarComo(page, ruta.startsWith('/central') ? 'central' : 'berroa');
    await page.goto(ruta);
    // Se espera a que el shell esté montado (la semilla llega en un chunk aparte) antes de medir.
    const abrir = page.getByRole('button', { name: 'Abrir menú' });
    await expect(abrir).toBeVisible(PLAZO);
    if (ruta === '/socio/inexistente') await expect(page.getByRole('heading', { name: /No encontrado/i })).toBeVisible(PLAZO);
    await sinScrollHorizontal(page);

    await expect(page.getByRole('navigation', { name: nombreMenu })).toBeHidden();
    await abrir.click();
    await expect(page.getByRole('navigation', { name: nombreMenu })).toBeVisible();
    await expect(page.getByAltText('Emblema de Jardinarium')).toBeVisible();

    await page.getByRole('button', { name: 'Cerrar menú' }).click();
    await expect(page.getByRole('navigation', { name: nombreMenu })).toBeHidden();
  });
}

test('la barra de demo cabe a 390 px: el origen de los datos se abre con su botón y «Reiniciar» lleva texto', async ({ page }) => {
  await entrarComo(page, 'berroa');
  const barra = page.getByTestId('barra-demo');
  await expect(barra).toBeVisible(PLAZO);
  await sinScrollHorizontal(page);
  await expect(barra.getByRole('button', { name: 'Reiniciar demo' })).toContainText('Reiniciar');
  await expect(page.getByTestId('origen-datos')).toBeHidden();
  await barra.getByRole('button', { name: 'Origen de los datos' }).click();
  const origen = page.getByTestId('origen-datos-detalle');
  await expect(origen).toContainText(/centrojardineria\.eu/);
  const caja = (await origen.boundingBox())!;
  expect(caja.x).toBeGreaterThanOrEqual(0);
  expect(caja.x + caja.width).toBeLessThanOrEqual(ANCHO);
  await sinScrollHorizontal(page);
  await page.keyboard.press('Escape');
  await expect(origen).toHaveCount(0);

  // Plegada, la barra sigue diciendo que es una demo y la preferencia sobrevive a recargar.
  await barra.getByRole('button', { name: 'Plegar la barra de demo' }).click();
  await expect(barra).toHaveAttribute('data-plegada', 'true');
  await page.reload();
  await expect(page.getByTestId('barra-demo')).toHaveAttribute('data-plegada', 'true');
  await expect(page.getByTestId('barra-demo')).toContainText('Demo');
  await sinScrollHorizontal(page);
});

for (const ancho of [375, 360]) {
  test(`la barra de demo cabe a ${ancho} px sin scroll horizontal y su último botón queda dentro`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: ALTO });
    await entrarComo(page, 'berroa');
    const barra = page.getByTestId('barra-demo');
    await expect(barra).toBeVisible(PLAZO);
    const { scrollWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth }));
    expect(scrollWidth).toBeLessThanOrEqual(ancho);
    const derecha = await barra.evaluate((el) => Math.max(...[...el.querySelectorAll('button, select')].map((b) => b.getBoundingClientRect().right)));
    expect(derecha).toBeLessThanOrEqual(ancho);
    const contenedor = await barra.evaluate((el) => (el.querySelector('.ml-auto') as HTMLElement).getBoundingClientRect().right);
    expect(contenedor).toBeLessThanOrEqual(ancho);
  });
}

test('el guion cabe a 390 px: plegado por defecto, se despliega con sus 4 pasos y no desborda', async ({ page }) => {
  await entrarComo(page, 'central');
  const panel = page.getByTestId('panel-guion');
  await expect(panel).toBeVisible(PLAZO);
  await expect(panel).toHaveAttribute('data-plegado', 'true');
  await sinScrollHorizontal(page);
  await panel.getByRole('button', { name: 'Desplegar el guion' }).click();
  await expect(page.getByTestId('paso-guion')).toHaveCount(4);
  await sinScrollHorizontal(page);
  await ctaVisible(page, page.getByRole('button', { name: /Ir al paso 4/ }));
});

test('pedido, revisión y acuse: sin scroll horizontal y su CTA queda dentro del viewport', async ({ page }) => {
  const articulo = articuloConDisponible(GUION, 3);
  await entrarComo(page, 'berroa');
  await anadirAlPedido(page, articulo.id, 2);
  await page.goto('/socio/pedido');
  await expect(page.getByTestId('linea-pedido')).toHaveCount(1, PLAZO);
  await sinScrollHorizontal(page);
  await ctaVisible(page, page.getByRole('button', { name: 'Revisar solicitud' }));
  await page.getByRole('button', { name: 'Revisar solicitud' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Revisar solicitud' })).toBeVisible();
  await sinScrollHorizontal(page);
  await ctaVisible(page, page.getByRole('button', { name: 'Enviar solicitud a Jardinarium' }));
  await page.getByRole('button', { name: 'Enviar solicitud a Jardinarium' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Solicitud recibida' })).toBeVisible();
  await sinScrollHorizontal(page);
  await ctaVisible(page, page.getByRole('link', { name: 'Ver seguimiento' }));
});

test('/socio/proveedor/:id?vista=tabla: sin scroll horizontal y «Añadir selección» queda dentro del viewport', async ({ page }) => {
  const articulo = articuloConDisponible(GUION, 3);
  await entrarComo(page, 'berroa');
  await page.goto(`/socio/proveedor/${GUION}?vista=tabla&q=${encodeURIComponent(articulo.referencia)}`);
  await sinScrollHorizontal(page);
  await page.getByRole('textbox', { name: /Cantidad de/ }).first().fill('1');
  const cta = page.getByRole('button', { name: /Añadir selección/ });
  await expect(cta).toBeVisible(PLAZO);
  await sinScrollHorizontal(page);
  await ctaVisible(page, cta);
});

test('/central/lotes/:id: sin scroll horizontal y el CTA («Revisar», «Publicar») queda dentro del viewport', async ({ page }) => {
  const fixtures = resolve('e2e/fixtures');
  await entrarComo(page, 'central');
  await page.goto(`/central/catalogos/nueva-carga?proveedor=${GUION}`);
  await sinScrollHorizontal(page);
  await page.locator('input[type=file]').setInputFiles([`${fixtures}/tarifa-prueba.xlsx`, `${fixtures}/tarifa-prueba.pdf`]);
  await page.getByRole('button', { name: /Procesar archivos/ }).click();
  await expect(page).toHaveURL(/\/central\/lotes\/lote-\d+$/);
  await sinScrollHorizontal(page);

  const revisar = page.getByRole('button', { name: 'Revisar', exact: true });
  await expect(revisar).toBeEnabled(PLAZO);
  await ctaVisible(page, revisar);
  await revisar.click();
  // Al pasar de procesamiento a revisión, la pantalla vuelve arriba y el título es visible.
  await expect(page.getByRole('tab', { name: /^Incidencias/ })).toBeVisible(PLAZO);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  await page.getByRole('button', { name: /^Aceptar \d+ filas sin incidencias$/ }).click();
  const publicar = page.getByRole('button', { name: 'Revisar publicación' });
  await expect(publicar).toBeVisible(PLAZO);
  await sinScrollHorizontal(page);
  await ctaVisible(page, publicar);
});

test('el cajón del menú lleva el foco dentro, deja el fondo inerte y devuelve el foco al cerrar', async ({ page }) => {
  await entrarComo(page, 'berroa');
  await page.goto('/socio');
  const abrir = page.getByRole('button', { name: 'Abrir menú' });
  await expect(abrir).toBeVisible(PLAZO);
  await abrir.click();
  const cajon = page.getByTestId('sidebar');
  await expect(cajon).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.activeElement?.closest('[data-testid=sidebar]') !== null)).toBe(true);
  await expect(page.locator('main')).toHaveJSProperty('inert', true).catch(async () => {
    expect(await page.evaluate(() => document.querySelector('main')!.closest('[inert]') !== null)).toBe(true);
  });
  await page.keyboard.press('Escape');
  await expect(cajon).toBeHidden();
  await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('aria-label'))).toBe('Abrir menú');
});
