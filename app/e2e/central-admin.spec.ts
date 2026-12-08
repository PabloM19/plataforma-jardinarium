import { expect, test } from '@playwright/test';
import { entrarComo, sinDesbordeA390 } from './ayudas';

/** Sin red hacia el portal: las fotos de origen no frenan el evento `load`. */
test.beforeEach(async ({ page }) => {
  await page.route(/centrojardineria\.eu/, (r) => r.abort());
});

const RUTAS = [
  { ruta: '/central/fotografias', titulo: 'Fotografías' },
  { ruta: '/central/usuarios', titulo: 'Usuarios' },
  { ruta: '/central/configuracion', titulo: 'Configuración' },
  { ruta: '/central/rendimiento', titulo: 'Rendimiento' },
  { ruta: '/central/cuenta', titulo: 'Mi cuenta' },
];

test('las cinco pantallas de administración y fotografías cargan con su título', async ({ page }) => {
  await entrarComo(page, 'central');
  for (const { ruta, titulo } of RUTAS) {
    await page.goto(ruta);
    await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
  }
  // El menú lleva el grupo y las entradas.
  const menu = page.getByRole('navigation', { name: 'Menú de Central' });
  await expect(menu.getByRole('group', { name: 'Administración' })).toBeVisible();

  // Fotografías: el recuento sale del catálogo y el proveedor elegido cambia la rejilla.
  await page.goto('/central/fotografias');
  await expect(page.getByTestId('proveedor-fotos').first()).toBeVisible();
  await expect(page.getByTestId('vivero-fotos')).toHaveCount(6);
  const algunoSinFotos = page.getByTestId('proveedor-fotos').first();
  await expect(algunoSinFotos).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('articulo-sin-foto').first()).toBeVisible();

  // Configuración: el envío de prueba explica lo que haría y la tabla de envíos se ve.
  await page.goto('/central/configuracion');
  await expect(page.getByTestId('fila-envio').first()).toBeVisible();
  await page.getByRole('button', { name: /Enviar prueba a mi correo/ }).click();
  await expect(page.getByTestId('accion-demo-aviso').filter({ hasText: 'En la demo no se ejecuta' }).first()).toBeVisible();

  // Rendimiento: tres medidas, con cifra o con «Sin medición», nunca vacías.
  await page.goto('/central/rendimiento');
  for (const id of ['medida-primer-byte', 'medida-dom', 'medida-carga']) await expect(page.getByTestId(id)).toHaveText(/\d+ ms|Sin medición/);
});

test('las pestañas de Usuarios cambian y un perfil desconocido cae en Administradores', async ({ page }) => {
  await entrarComo(page, 'central');
  await page.goto('/central/usuarios?perfil=inventado');
  await expect(page.getByRole('tab', { name: /Administradores/ })).toHaveAttribute('aria-selected', 'true');
  const tarjetas = page.getByTestId('usuario-tarjeta');
  await expect(tarjetas.first()).toContainText('Laia Soler');
  for (const nombre of ['Proveedores', 'Socios', 'Administradores']) {
    await page.getByRole('tab', { name: new RegExp(nombre) }).click();
    await expect(page.getByRole('tab', { name: new RegExp(nombre) })).toHaveAttribute('aria-selected', 'true');
    await expect(tarjetas.first()).toBeVisible();
  }
  await page.getByRole('tab', { name: /Socios/ }).click();
  await expect(tarjetas.filter({ hasText: 'Berroa Garden' })).toHaveCount(1);
  await page.getByRole('searchbox', { name: 'Buscar por nombre' }).fill('cornell');
  await expect(tarjetas).toHaveCount(1);
  await expect(tarjetas.first()).toContainText('Cornellà');
});

test('ninguna de las cinco pantallas desborda a 390 px', async ({ page }) => {
  await entrarComo(page, 'central');
  for (const { ruta } of [...RUTAS, { ruta: '/central/usuarios?perfil=socios' }, { ruta: '/central/usuarios?perfil=proveedores' }]) {
    await page.goto(ruta);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await sinDesbordeA390(page);
  }
});
