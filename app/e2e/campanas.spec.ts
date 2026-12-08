import { expect, test } from '@playwright/test';
import { CAMPANAS } from '../src/data/campanas';
import { formatEuros } from '../src/domain/dinero';
import { claveLineaCampana, importeLineas, lineasDeSeleccion } from '../src/domain/pedidos-campana';
import { entrarComo, estadoDePartida, sinDesbordeA390 } from './ayudas';

const CC = CAMPANAS.find((c) => c.id === 'cc-primavera-verano-2027')!;

/** Sin red hacia el portal: las fotos de origen no frenan el evento `load`. */
test.beforeEach(async ({ page }) => {
  await page.route(/centrojardineria\.eu/, (r) => r.abort());
});

test('Berroa pide en una campaña, ve su CAM-… y Central lo ve con el mismo importe', async ({ page }) => {
  const previos = estadoDePartida().estado.pedidosCampana.length;
  const numero = new RegExp(`^CAM-\\d{4}-${String(previos + 1).padStart(4, '0')}$`);
  await entrarComo(page, 'berroa');
  await page.goto('/socio/campanas');
  await expect(page.getByRole('heading', { name: 'Campañas de la Central' })).toBeVisible();
  await expect(page.getByTestId('tarjeta-campana')).toHaveCount(CAMPANAS.length);
  await expect(page.getByText('Aún no has enviado ningún pedido de campaña')).toBeVisible();

  await page.getByRole('link', { name: /CC Primavera Verano 2027/ }).click();
  await expect(page.getByText('Consulta la composición, elige el formato y prepara tu pedido para la Central.')).toBeVisible();
  await expect(page.getByTestId('recuento-propuestas')).toHaveText(`${CC.propuestas.length} de ${CC.propuestas.length} propuestas`);
  await expect(page.getByRole('button', { name: 'Enviar pedido a la Central' })).toBeDisabled();

  // La composición leída se abre; una propuesta sin composición cargada lo dice.
  await page.locator('[data-propuesta="FEB 01"]').getByRole('button', { name: 'Ver composición' }).click();
  await expect(page.getByRole('dialog').getByText('7 pisos · 336 plantas')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar', exact: true }).click();
  await expect(page.locator('[data-propuesta="FEB 02"]')).toContainText('Composición no cargada en la demo');

  // Una con precio y otra a confirmar.
  const conPrecio = page.locator('[data-propuesta="FEB 02"]');
  const aConfirmar = page.locator('[data-propuesta="FEB 04"]');
  await conPrecio.getByRole('button', { name: /^Añadir una unidad/ }).click();
  await conPrecio.getByRole('button', { name: /^Añadir una unidad/ }).click();
  await aConfirmar.getByRole('button', { name: /^Añadir una unidad/ }).click();
  const lineas = lineasDeSeleccion(CC, { [claveLineaCampana('FEB 02', '1 CC')]: 2, [claveLineaCampana('FEB 04', 'CC doble')]: 1 });
  const importe = formatEuros(importeLineas(lineas));
  await expect(page.getByTestId('total-seleccion')).toHaveText(importe);
  await expect(page.getByTestId('seleccion-a-confirmar')).toHaveText('+ 1 con importe a confirmar');

  await page.getByRole('button', { name: 'Enviar pedido a la Central' }).click();
  await expect(page).toHaveURL(/\/socio\/campanas\?enviado=CAM-/);
  const num = (await page.getByTestId('numero-pedido-campana').textContent())!;
  expect(num).toMatch(numero);
  const suyo = page.getByTestId('pedido-campana');
  await expect(suyo).toHaveCount(1);
  await expect(suyo).toContainText(num);
  await expect(suyo.getByTestId('importe-campana')).toHaveText(importe);
  await expect(suyo.getByTestId('a-confirmar-campana')).toContainText('1 a confirmar');

  await entrarComo(page, 'central');
  await page.getByRole('navigation', { name: 'Menú de Central' }).getByRole('link', { name: 'Pedidos' }).click();
  await page.getByRole('navigation', { name: 'Pestañas de Pedidos' }).getByRole('link', { name: 'De campaña' }).click();
  await expect(page.getByTestId('total-pedidos-campana')).toHaveText(String(previos + 1));
  const fila = page.locator(`[data-pedido="${num}"]`);
  await expect(fila).toContainText('Berroa Garden');
  await expect(fila.getByTestId('importe-campana')).toHaveText(importe);
  await expect(fila.getByTestId('a-confirmar-campana')).toContainText('1 a confirmar');
  await fila.getByRole('button', { name: /^Ver las líneas/ }).click();
  await expect(page.getByTestId('lineas-pedido-campana')).toContainText('Especial cactus Terra');
});

test('novedades carga con tarjetas y una campaña desconocida lo dice', async ({ page }) => {
  await entrarComo(page, 'berroa');
  await page.goto('/socio/novedades');
  await expect(page.getByRole('heading', { name: 'Novedades', level: 1 })).toBeVisible();
  const tarjetas = page.getByTestId('tarjeta-novedad');
  await expect(tarjetas.first()).toBeVisible();
  expect(await tarjetas.count()).toBeLessThanOrEqual(18);
  await page.goto('/socio');
  await expect(page.getByTestId('acceso-novedades')).toBeVisible();
  await expect(page.getByTestId('acceso-campanas')).toBeVisible();
  await page.goto('/socio/campanas/no-existe');
  await expect(page.getByRole('heading', { name: 'Campaña no encontrada' })).toBeVisible();
});

test('a 390 px las pantallas nuevas no desbordan', async ({ page }) => {
  await entrarComo(page, 'berroa');
  for (const ruta of ['/socio/campanas', `/socio/campanas/${CC.id}`, '/socio/campanas/mesas-tematicas-2027', '/socio/novedades']) {
    await page.goto(ruta);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await sinDesbordeA390(page);
  }
  await page.goto(`/socio/campanas/${CC.id}`);
  const enviar = page.getByRole('button', { name: 'Enviar pedido a la Central' });
  await enviar.scrollIntoViewIfNeeded();
  await expect(enviar).toBeInViewport();
  await entrarComo(page, 'central');
  await page.goto('/central/pedidos-campana');
  await expect(page.getByRole('heading', { level: 1, name: 'Pedidos de campaña' })).toBeVisible();
  await sinDesbordeA390(page);
});
