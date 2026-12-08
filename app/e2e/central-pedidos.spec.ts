import { expect, test, type Page } from '@playwright/test';
import { formatEuros } from '../src/domain/dinero';
import { pedidosAProveedor, resumenPedidos } from '../src/domain/pedidos-proveedor';
import { anadirAlPedido, articuloConDisponible, enviarPedido, entrarComo, estadoDePartida, sinDesbordeA390, tramitar } from './ayudas';

const articulo = articuloConDisponible('fansa-deroma', 1);
const otro = articuloConDisponible('fiskars-gerber', 1);

/** Sin red hacia el portal: las fotos caen en su estado neutro y el test no depende de internet. */
test.beforeEach(async ({ page }) => {
  await page.route(/centrojardineria\.eu/, (r) => r.abort());
});

const aCent = (texto: string) => Math.round(Number(texto.replace(/[^\d,]/g, '').replace(',', '.')) * 100);
const menu = (page: Page) => page.getByRole('navigation', { name: 'Menú de Central' });

test('el menú de Central tiene cinco entradas, un solo «Catálogos» y ningún enlace del menú ni de las pestañas lleva a «No encontrado»', async ({ page }) => {
  await entrarComo(page, 'central');
  await expect(menu(page).getByRole('group')).toHaveCount(0);
  await expect(menu(page)).not.toContainText('Pronto');
  await expect(menu(page).getByRole('link', { name: /Catálogos/ })).toHaveCount(1);
  const destinos = await menu(page).getByRole('link').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
  expect(destinos).toHaveLength(5);
  for (const href of destinos) {
    await page.goto(href);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('No encontrado')).toHaveCount(0);
    const pestanas = await page.getByRole('navigation', { name: /^Pestañas de/ }).getByRole('link').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    for (const pestana of pestanas) {
      await page.goto(pestana);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByText('No encontrado')).toHaveCount(0);
    }
  }
});

test('carritos guardados: vacíos al reiniciar; Berroa deja uno a medias, Central lo ve en Deco y sin importes; al enviar pasa a la bandeja', async ({ page }) => {
  await entrarComo(page, 'central');
  for (const area of ['brico', 'deco', 'planta']) {
    await page.goto(`/central/carritos?area=${area}`);
    await expect(page.getByRole('heading', { name: 'No hay pedidos abiertos registrados' })).toBeVisible();
    await expect(page.getByTestId('socios-abiertos')).toHaveText('0');
    await expect(page.getByTestId('pedidos-abiertos')).toHaveText('0');
  }

  await entrarComo(page, 'berroa');
  await anadirAlPedido(page, articulo.id, 1);

  await entrarComo(page, 'central');
  await page.goto('/central/carritos');
  await expect(page.getByTestId('socios-abiertos')).toHaveText('1');
  await expect(page.getByTestId('pedidos-abiertos')).toHaveText('1');
  await expect(page.getByTestId('carrito-garden')).toContainText('Berroa Garden');
  await expect(page.getByTestId('carrito-proveedor')).toContainText('FANSA - DEROMA');
  await expect(page.getByTestId('carrito-proveedor')).toContainText('1 línea');
  expect(await page.locator('main').textContent()).not.toContain('€');
  await page.getByRole('group', { name: 'Área' }).getByRole('button', { name: 'Deco' }).click();
  await expect(page).toHaveURL(/area=deco/);
  await expect(page.getByTestId('pedidos-abiertos')).toHaveText('1');
  await page.getByRole('group', { name: 'Área' }).getByRole('button', { name: 'Brico' }).click();
  await expect(page.getByTestId('pedidos-abiertos')).toHaveText('0');
  await expect(page.getByRole('heading', { name: 'No hay pedidos abiertos registrados' })).toBeVisible();

  // Berroa lo envía: desaparece de carritos y la solicitud está en la bandeja.
  await entrarComo(page, 'berroa');
  const { numero } = await enviarPedido(page);
  await entrarComo(page, 'central');
  await page.goto('/central/carritos');
  await expect(page.getByTestId('pedidos-abiertos')).toHaveText('0');
  await expect(page.getByTestId('carrito-proveedor')).toHaveCount(0);
  await page.goto('/central/solicitudes');
  await expect(page.getByTestId('solicitud-central').first()).toContainText(numero);
});

test('pedidos a proveedores: tantos como calcula el dominio, con el importe del resumen igual a la suma de las filas', async ({ page }) => {
  const { estado, proveedores } = estadoDePartida();
  const esperados = pedidosAProveedor(estado, proveedores);
  expect(esperados).toHaveLength(5);
  await entrarComo(page, 'central');
  await menu(page).getByRole('link', { name: 'Pedidos' }).click();
  await page.getByRole('navigation', { name: 'Pestañas de Pedidos' }).getByRole('link', { name: 'A proveedores' }).click();
  await expect(page).toHaveURL(/\/central\/pedidos-proveedores$/);
  await expect(page.getByTestId('fila-pedido-proveedor')).toHaveCount(esperados.length);
  await expect(page.getByTestId('total-pedidos')).toHaveText(String(esperados.length));
  await expect(page.getByTestId('importe-resumen')).toHaveText(formatEuros(resumenPedidos(esperados).importe));
  const filas = await page.getByTestId('importe-pedido').allTextContents();
  expect(filas.reduce((a, t) => a + aCent(t), 0)).toBe(aCent((await page.getByTestId('importe-resumen').textContent())!));
  // Los filtros viven en la URL y reducen lista y resumen.
  await page.getByLabel('Socio').selectOption({ label: 'Jardinarium Garden Cornellà' });
  await expect(page).toHaveURL(/garden=cornella/);
  const deCornella = pedidosAProveedor(estado, proveedores, { gardenId: 'cornella' });
  await expect(page.getByTestId('fila-pedido-proveedor')).toHaveCount(deCornella.length);
  await expect(page.getByTestId('importe-resumen')).toHaveText(formatEuros(resumenPedidos(deCornella).importe));
});

test('el detalle de un pedido enseña su PED y la SOL de origen, y esta abre la solicitud', async ({ page }) => {
  const { estado, proveedores } = estadoDePartida();
  const pedido = pedidosAProveedor(estado, proveedores).find((p) => p.numero === 'PED-2026-0002-1')!;
  await entrarComo(page, 'central');
  await page.goto('/central/pedidos-proveedores');
  await page.getByRole('link', { name: pedido.numero }).click();
  await expect(page.getByTestId('numero-pedido')).toHaveText(pedido.numero);
  await expect(page.getByTestId('mercancia-pedido')).toHaveText(formatEuros(pedido.mercancia));
  await expect(page.getByTestId('linea-pedido-proveedor')).toHaveCount(pedido.lineas.length);
  await expect(page.getByTestId('direccion-envio')).toContainText('Dirección ficticia de demo');
  await page.getByRole('main').getByRole('link', { name: pedido.solicitudNumero }).click();
  await expect(page).toHaveURL(new RegExp(`/central/solicitudes/${pedido.solicitudId}$`));
  await expect(page.getByRole('heading', { level: 1, name: pedido.solicitudNumero })).toBeVisible();
  await expect(page.getByTestId('pedido-de-solicitud')).toHaveCount(2);
});

test('una solicitud en revisión no tiene pedidos; al tramitarla nace uno por proveedor con mercancía, «Enviado al proveedor»', async ({ page }) => {
  await entrarComo(page, 'berroa');
  await anadirAlPedido(page, articulo.id, 1);
  await anadirAlPedido(page, otro.id, 1);
  const { id } = await enviarPedido(page);
  await entrarComo(page, 'central');
  await page.goto(`/central/solicitudes/${id}`);
  await expect(page.getByTestId('pedidos-de-solicitud')).toHaveCount(0);
  await page.getByRole('button', { name: 'Pasar a En revisión' }).click();
  await expect(page.getByTestId('pedidos-de-solicitud')).toHaveCount(0);
  await tramitar(page);
  const lista = page.getByTestId('pedido-de-solicitud');
  await expect(lista).toHaveCount(2);
  for (const fila of await lista.all()) await expect(fila.getByTestId('estado-pedido')).toHaveText('Enviado al proveedor');
});

test('«Guardar estado» exige la casilla; marcada, el pedido pasa a «Confirmado» y Berroa lo lee igual en su solicitud', async ({ page }) => {
  await entrarComo(page, 'central');
  await page.goto('/central/pedidos-proveedores/PED-2026-0005-1');
  const estado = page.getByRole('main').getByTestId('estado-pedido').first();
  await expect(estado).toHaveText('Enviado al proveedor');
  await page.getByRole('combobox', { name: 'Estado del pedido' }).selectOption({ label: 'Confirmado por el proveedor' });
  await page.getByRole('button', { name: 'Guardar estado' }).click();
  await expect(page.getByRole('alert')).toContainText('Confirmo el cambio de estado');
  await expect(estado).toHaveText('Enviado al proveedor');
  await page.getByLabel('Confirmo el cambio de estado').check();
  await page.getByRole('button', { name: 'Guardar estado' }).click();
  await expect(estado).toHaveText('Confirmado por el proveedor');
  await expect(page.getByTestId('evento-pedido')).toHaveCount(2);

  // Reenviar pide confirmación y deja un evento, sin cambiar el estado.
  await page.getByRole('button', { name: 'Reenviar al proveedor' }).click();
  await page.getByRole('dialog', { name: 'Reenviar al proveedor' }).getByRole('button', { name: 'Reenviar' }).click();
  await expect(page.getByTestId('evento-pedido')).toHaveCount(3);
  await expect(estado).toHaveText('Confirmado por el proveedor');

  await page.getByRole('main').getByRole('link', { name: 'SOL-2026-0005' }).click();
  const idSolicitud = new URL(page.url()).pathname.split('/').pop()!;
  await entrarComo(page, 'berroa');
  await page.goto(`/socio/solicitudes/${idSolicitud}`);
  await expect(page.getByTestId('pedido-proveedor-bloque').first()).toContainText('PED-2026-0005-1 · Confirmado por el proveedor');
  // Los números de otro garden no existen para él.
  await page.goto('/socio/solicitudes/lo-que-no-existe');
  await expect(page.getByRole('heading', { name: 'Solicitud no encontrada' })).toBeVisible();
});

test.describe('a 390 px', () => {
  for (const ruta of ['/central/carritos', '/central/pedidos-proveedores', '/central/pedidos-proveedores/PED-2026-0005-1']) {
    test(`${ruta} no desborda y su acción principal está a la vista`, async ({ page }) => {
      await entrarComo(page, 'central');
      await page.goto(ruta);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await sinDesbordeA390(page);
      if (ruta.includes('PED-')) {
        const guardar = page.getByRole('button', { name: 'Guardar estado' });
        await guardar.scrollIntoViewIfNeeded();
        await expect(guardar).toBeInViewport();
      } else {
        await expect(page.getByRole('group', { name: 'Área' })).toBeInViewport();
      }
    });
  }
  test('el menú abierto deja ver «Catálogos»', async ({ page }) => {
    await entrarComo(page, 'central');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Abrir menú' }).click();
    await expect(menu(page).getByRole('link', { name: /Catálogos/ })).toBeInViewport();
  });
});
