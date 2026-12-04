import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { formatPrecio } from '../src/domain/dinero';
import { anadirAlPedido, enviarPedido, entrarComo, filasEsperadas, porId, urlProducto, type Perfil } from './ayudas';

const FIXTURES = resolve('e2e/fixtures');
const ARCHIVOS = [`${FIXTURES}/tarifa-prueba.xlsx`, `${FIXTURES}/tarifa-prueba.pdf`];
const GUION = 'fansa-deroma';
const PLAZO = { timeout: 15_000 };
const PERFIL_SELECTOR = { berroa: 'Berroa Garden', cornella: 'Cornellà', central: 'Central' } as const;

/** Sin red hacia el portal: las fotos caen en su estado neutro y el test no depende de internet. */
test.beforeEach(async ({ page }) => {
  await page.route(/centrojardineria\.eu/, (r) => r.abort());
});

const estadosPasos = (page: Page) => page.getByTestId('paso-guion').evaluateAll((els) => els.map((e) => e.getAttribute('data-estado')));
/** El guion arranca compacto: se despliega (una vez) para leer el estado de cada paso. */
async function desplegarGuion(page: Page) {
  const desplegar = page.getByRole('button', { name: 'Desplegar el guion' });
  if (await desplegar.count()) await desplegar.click();
}
const esperarPasos = async (page: Page, esperado: string[]) => {
  await desplegarGuion(page);
  await expect.poll(() => estadosPasos(page), PLAZO).toEqual(esperado);
};

/** Cambia de perfil como lo haría una persona: selector de la barra (guiado) o salir y entrar por /acceso (libre). */
async function cambiarA(page: Page, perfil: Perfil, guiado: boolean) {
  if (guiado) {
    await page.getByRole('combobox', { name: 'Perfil de la demo' }).selectOption({ label: PERFIL_SELECTOR[perfil] });
    await expect(page).toHaveURL(perfil === 'central' ? /\/central$/ : /\/socio$/);
  } else {
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/\/acceso$/);
    await entrarComo(page, perfil);
  }
}

async function contadorCentral(page: Page) {
  await page.goto('/central');
  return Number(await page.getByTestId('contador-solicitudes').textContent());
}

/** Central sube la tarifa del guion, acepta lo limpio y publica la v2. */
async function centralCargaYPublica(page: Page, guiado: boolean) {
  if (guiado) {
    await page.getByRole('button', { name: /Ir al paso 1/ }).click();
    await expect(page).toHaveURL(new RegExp(`nueva-carga\\?proveedor=${GUION}`));
  } else {
    await page.goto(`/central/catalogos/nueva-carga?proveedor=${GUION}`);
  }
  await page.locator('input[type=file]').setInputFiles(ARCHIVOS);
  await page.getByRole('button', { name: /Procesar archivos/ }).click();
  await expect(page).toHaveURL(/\/central\/lotes\/lote-\d+$/);
  if (guiado) await esperarPasos(page, ['hecho', 'actual', 'pendiente', 'pendiente']);
  const revisar = page.getByRole('button', { name: 'Revisar', exact: true });
  await expect(revisar).toBeEnabled(PLAZO);
  await revisar.click();
  await page.getByRole('button', { name: /Aceptar todas las filas sin incidencia/ }).click();
  await page.getByRole('button', { name: 'Publicar', exact: true }).click();
  await page.getByRole('dialog', { name: /Publicar la versión v2/ }).getByRole('button', { name: 'Confirmar publicación' }).click();
  await expect(page.getByTestId('version-publicada')).toHaveText('Versión v2 publicada');
  if (guiado) await esperarPasos(page, ['hecho', 'hecho', 'actual', 'pendiente']);
}

async function hiloCompleto(page: Page, guiado: boolean) {
  // Artículo con cambio de precio limpio en la tarifa del guion (el mismo que publicará la carga simulada).
  const cambio = filasEsperadas(GUION).find((f) => {
    const a = porId[f.productoId]!;
    return f.tipo === 'cambio' && !f.incidencia && (!a.disponible || (a.disponible.unidad === 'cajas' ? a.disponible.cantidad >= 1 : a.disponible.cantidad >= a.formato.unidades));
  })!;
  const articulo = porId[cambio.productoId]!;
  const nuevo = cambio.propuesto.precioNeto!;
  expect(nuevo).not.toBe(articulo.precioNeto);

  // Partida: «Reiniciar demo» desde la propia barra, con el modo elegido.
  await page.goto('/acceso');
  if (!guiado) await page.getByRole('button', { name: 'Libre' }).click();
  await page.getByRole('button', { name: 'Reiniciar demo' }).click();
  await page.getByRole('dialog', { name: '¿Reiniciar la demo?' }).getByRole('button', { name: 'Sí, reiniciar' }).click();
  await expect(page).toHaveURL(/\/acceso$/);
  await expect(page.getByTestId('barra-demo')).toHaveAttribute('data-modo', guiado ? 'guiado' : 'libre');

  // Central entra: en guiado ve el guion con los 4 pasos pendientes; en libre, ni guion ni selector de perfil.
  if (guiado) {
    await page.getByRole('combobox', { name: 'Perfil de la demo' }).selectOption({ label: 'Central' });
    await expect(page).toHaveURL(/\/central$/);
    await expect(page.getByTestId('panel-guion')).toHaveAttribute('data-plegado', 'true'); // compacto por defecto
    await expect(page.getByTestId('paso-guion')).toHaveCount(0);
    await desplegarGuion(page);
    await expect(page.getByTestId('paso-guion')).toHaveCount(4);
    await esperarPasos(page, ['actual', 'pendiente', 'pendiente', 'pendiente']);
  } else {
    await entrarComo(page, 'central');
    await expect(page.getByTestId('panel-guion')).toHaveCount(0);
    await expect(page.getByRole('combobox', { name: 'Perfil de la demo' })).toHaveCount(0);
  }
  const inicial = await contadorCentral(page);
  expect(inicial).toBe(2); // 1 recibida (Cornellà) + 1 en revisión (Berroa) del escenario

  // Pasos 1 y 2: Central carga la tarifa y publica la v2.
  await centralCargaYPublica(page, guiado);

  // Paso 3: el socio ve el precio nuevo con «Nuevo precio» y la pide.
  await cambiarA(page, 'berroa', guiado);
  if (guiado) {
    await page.getByRole('button', { name: /Ir al paso 3/ }).click();
    await expect(page).toHaveURL(new RegExp(`/socio/proveedor/${GUION}\\?novedades=1`));
    // Llega filtrado a lo que ha cambiado: solo artículos con «Nuevo precio» o «Novedad».
    await expect(page.getByTestId('filtro-novedades')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Nuevo precio').first()).toBeVisible();
  }
  await page.goto(urlProducto(articulo.id));
  await expect(page.locator('main')).toContainText(formatPrecio(nuevo));
  await expect(page.locator('main').getByText('Nuevo precio')).toBeVisible();
  await expect(page.locator('main')).toContainText(/Tarifa v2 · vigente desde/);
  await anadirAlPedido(page, articulo.id, 1);
  const { numero, id } = await enviarPedido(page, 'Pedido del ensayo');
  if (guiado) await esperarPasos(page, ['hecho', 'hecho', 'hecho', 'actual']);

  // Paso 4: Central ve +1 en la bandeja, la tramita, y el socio ve «Tramitada».
  await cambiarA(page, 'central', guiado);
  expect(await contadorCentral(page)).toBe(inicial + 1);
  await page.getByRole('link', { name: 'Abrir la bandeja' }).click();
  await page.getByTestId('solicitud-central').filter({ hasText: numero }).getByRole('link').click();
  await page.getByRole('button', { name: 'Pasar a En revisión' }).click();
  if (guiado) await esperarPasos(page, ['hecho', 'hecho', 'hecho', 'actual']);
  await page.getByRole('button', { name: 'Marcar como Tramitada' }).click();
  await expect(page.getByRole('button', { name: 'Marcar como Tramitada' })).toHaveCount(0);
  if (guiado) {
    await esperarPasos(page, ['hecho', 'hecho', 'hecho', 'hecho']);
    await expect(page.getByTestId('progreso-guion')).toHaveText('4 de 4');
  }

  // Comprobaciones de la métrica: Berroa la ve «Tramitada» y Cornellà no la ve.
  await cambiarA(page, 'berroa', guiado);
  await page.goto('/socio/solicitudes?pestana=historico');
  const fila = page.getByTestId('solicitud').filter({ hasText: numero });
  await expect(fila).toHaveCount(1);
  await expect(fila.getByText('Tramitada')).toBeVisible();
  await page.goto(`/socio/solicitudes/${id}`);
  await expect(page.getByText('Tramitada').first()).toBeVisible();

  await cambiarA(page, 'cornella', guiado);
  await page.goto('/socio/solicitudes');
  await expect(page.getByRole('heading', { name: /Mis solicitudes/ })).toBeVisible();
  await expect(page.getByText(numero)).toHaveCount(0);
  await page.goto('/socio/solicitudes?pestana=historico');
  await expect(page.getByText(numero)).toHaveCount(0);
  await page.goto(`/socio/solicitudes/${id}`);
  await expect(page.getByText('Solicitud no encontrada').first()).toBeVisible();
}

test('hilo completo en modo guiado: los 4 pasos pasan de pendiente a hecho, en orden, solo por las acciones', async ({ page }) => {
  await hiloCompleto(page, true);
});

test('el mismo hilo en modo libre, entrando y saliendo por /acceso, sin guion ni selector de perfil', async ({ page }) => {
  await hiloCompleto(page, false);
});

test('el guion es una sugerencia: en guiado se puede pasar a libre y seguir con otro proveedor', async ({ page }) => {
  await entrarComo(page, 'central');
  await desplegarGuion(page);
  await page.getByRole('button', { name: 'Explorar sin guion' }).click();
  await expect(page.getByTestId('panel-guion')).toHaveCount(0);
  await expect(page.getByTestId('barra-demo')).toHaveAttribute('data-modo', 'libre');
  await page.goto('/central/catalogos/nueva-carga?proveedor=coplant');
  await expect(page.getByTestId('cajetin')).toBeVisible();
});
