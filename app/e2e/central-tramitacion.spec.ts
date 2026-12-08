import { expect, test, type Page } from '@playwright/test';
import { formatEuros } from '../src/domain/dinero';
import { accederConCorreo, anadirAlPedido, articuloConDisponible, enviarPedido, entrarComo, proveedores, publicados, totalEsperado } from './ayudas';

const articulo = articuloConDisponible('fansa-deroma', 3);

async function contador(page: Page, testid = 'contador-solicitudes') {
  await page.goto('/central');
  return Number(await page.getByTestId(testid).textContent());
}

/** Berroa pide 3 formatos del artículo y envía la solicitud. */
async function berroaEnvia(page: Page, nota?: string) {
  await entrarComo(page, 'berroa');
  await anadirAlPedido(page, articulo.id, 3);
  return enviarPedido(page, nota);
}

test('Berroa envía una solicitud: en Central el contador sube en 1 y la solicitud está arriba como «Recibida»', async ({ page }) => {
  await entrarComo(page, 'central');
  const inicial = await contador(page);
  expect(inicial).toBe(2); // 1 recibida (Cornellà) + 1 en revisión (Berroa) del escenario
  const recibidasAntes = await contador(page, 'contador-recibidas');

  const { numero } = await berroaEnvia(page, 'Entrega por la mañana');

  // Cambio de rol con el selector de la barra de demo (modo guiado).
  await page.getByRole('combobox', { name: 'Perfil de la demo' }).selectOption({ label: 'Central' });
  await expect(page).toHaveURL(/\/central$/);
  await expect(page.getByTestId('contador-solicitudes')).toHaveText(String(inicial + 1));
  await expect(page.getByTestId('contador-recibidas')).toHaveText(String(recibidasAntes + 1));
  await expect(page.getByTestId('menu-pendientes')).toHaveText(String(inicial + 1));

  await page.getByRole('link', { name: 'Abrir la bandeja' }).click();
  const primera = page.getByTestId('solicitud-central').first();
  await expect(primera).toContainText(numero);
  await expect(primera).toContainText('Berroa Garden');
  await expect(primera).toHaveAttribute('data-estado', 'recibida');
  await expect(primera.getByText('Recibida')).toBeVisible();
  await expect(primera).toContainText(formatEuros(totalEsperado([{ id: articulo.id, formatos: 3 }]).total));
});

test('la bandeja filtra por estado y garden', async ({ page }) => {
  await entrarComo(page, 'central');
  await page.goto('/central/solicitudes');
  await expect(page.getByTestId('solicitud-central')).toHaveCount(5);
  await page.getByRole('button', { name: /^Recibidas/ }).click();
  await expect(page).toHaveURL(/estado=recibida/);
  await expect(page.getByTestId('solicitud-central')).toHaveCount(1);
  await page.getByRole('button', { name: /^Todas/ }).click();
  await expect(page).not.toHaveURL(/estado=/);
  await page.getByLabel('Garden').selectOption({ label: 'Berroa Garden' });
  await expect(page.getByTestId('solicitud-central')).toHaveCount(3);
  await page.getByRole('button', { name: /^Tramitadas/ }).click();
  await expect(page.getByTestId('solicitud-central')).toHaveCount(2);
  await page.getByRole('button', { name: /^Recibidas/ }).click();
  await expect(page.getByRole('heading', { name: 'No hay solicitudes con estos filtros' })).toBeVisible();
  await page.getByRole('link', { name: 'Quitar filtros' }).click();
  await expect(page.getByTestId('solicitud-central')).toHaveCount(5);
});

test('Central tramita: en revisión, ajusta 3 → 2 con motivo, nota y tramitada; Berroa lo ve todo', async ({ page }) => {
  const { numero, id } = await berroaEnvia(page);
  await entrarComo(page, 'central');
  await page.goto('/central/solicitudes');
  await page.getByTestId('solicitud-central').filter({ hasText: numero }).getByRole('link').click();
  await expect(page).toHaveURL(new RegExp(`/central/solicitudes/${id}$`));

  // Recibida: no se puede tramitar ni ajustar.
  await expect(page.getByRole('button', { name: 'Marcar como Tramitada' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Ajustar/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Pasar a En revisión' }).click();
  await expect(page.getByRole('button', { name: 'Pasar a En revisión' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Marcar como Tramitada' })).toBeVisible();

  // Ajuste: el motivo es obligatorio y la cantidad se limita al disponible.
  await page.getByRole('button', { name: `Ajustar ${articulo.nombre}` }).click();
  const dialogo = page.getByRole('dialog', { name: 'Ajustar línea' });
  await dialogo.getByRole('textbox', { name: /Cantidad de/ }).fill('2');
  await dialogo.getByRole('button', { name: 'Guardar ajuste' }).click();
  await expect(dialogo.getByRole('alert')).toContainText('motivo');
  await dialogo.getByLabel(/Motivo del ajuste/).fill('El proveedor solo sirve 2 cajas esta semana');
  await dialogo.getByRole('button', { name: 'Guardar ajuste' }).click();
  await expect(dialogo).toHaveCount(0);
  const linea = page.getByTestId('linea-solicitud');
  await expect(linea.getByTestId('cantidad-linea')).toContainText('3');
  await expect(linea.getByTestId('cantidad-linea').locator('s')).toHaveText('3');
  await expect(linea).toContainText('El proveedor solo sirve 2 cajas esta semana');
  const esperado = totalEsperado([{ id: articulo.id, formatos: 2 }]).total;
  await expect(page.getByTestId('total-importes')).toHaveText(formatEuros(esperado));

  // Nota para el socio.
  await page.getByRole('textbox', { name: 'Nota para el socio' }).fill('Sale el lunes por la mañana');
  await page.getByRole('button', { name: 'Enviar nota' }).click();
  await expect(page.getByTestId('evento')).toHaveCount(4); // creada, en revisión, ajuste, nota

  await page.getByRole('button', { name: 'Marcar como Tramitada' }).click();
  await expect(page.getByTestId('evento')).toHaveCount(5);
  await expect(page.getByRole('button', { name: 'Marcar como Tramitada' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Ajustar/ })).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Nota para el socio' })).toHaveCount(0);
  await expect(page.getByText('Solicitud cerrada')).toBeVisible();

  // Lo ve el socio.
  await entrarComo(page, 'berroa');
  await page.goto(`/socio/solicitudes/${id}`);
  await expect(page.getByText('Tramitada').first()).toBeVisible();
  const cantidad = page.getByTestId('linea-solicitud').getByTestId('cantidad-linea');
  await expect(cantidad.locator('s')).toHaveText('3');
  await expect(cantidad.locator('strong')).toHaveText('2');
  await expect(page.getByTestId('linea-solicitud')).toContainText('El proveedor solo sirve 2 cajas esta semana');
  await expect(page.getByTestId('total-importes')).toHaveText(formatEuros(esperado));
  await expect(page.getByTestId('nota-central')).toContainText('Sale el lunes por la mañana');
  await expect(page.getByTestId('evento')).toHaveCount(5); // creada, en revisión, ajuste, nota, tramitada
  const textos = await page.getByTestId('evento').allTextContents();
  expect(textos[0]).toContain('Solicitud enviada a Jardinarium');
  expect(textos[1]).toContain('Central la está revisando');
  expect(textos[2]).toContain('Ajuste de una línea');
  expect(textos[3]).toContain('Nota');
  expect(textos[4]).toContain('Solicitud tramitada');
  // En «Mis solicitudes» ya figura como tramitada y con el mismo total.
  await page.goto('/socio/solicitudes?pestana=historico');
  const fila = page.getByTestId('solicitud').filter({ hasText: numero });
  await expect(fila).toContainText('Tramitada');
  await expect(fila).toContainText('1 línea ajustada');
  await expect(fila).toContainText(formatEuros(esperado));
});

test('el escenario trae una histórica tramitada con ajuste y nota de Central visibles para Berroa', async ({ page }) => {
  await entrarComo(page, 'berroa');
  await page.goto('/socio/solicitudes?pestana=historico');
  await expect(page.getByTestId('solicitud')).toHaveCount(2);
  await page.getByTestId('solicitud').filter({ hasText: 'SOL-2026-0002' }).getByRole('link').first().click();
  await expect(page.getByTestId('nota-central')).toBeVisible();
  await expect(page.getByTestId('linea-solicitud').getByTestId('cantidad-linea').locator('s')).toHaveCount(1);
  await expect(page.getByText('Ajustado por Central:')).toBeVisible();
  await expect(page.getByTestId('evento')).toHaveCount(5);
});

test('Central solo ve las transiciones válidas según el estado', async ({ page }) => {
  await entrarComo(page, 'central');
  const botones = (nombre: string) => page.getByRole('button', { name: nombre });
  // SOL-2026-0004: recibida (Cornellà)
  await page.goto('/central/solicitudes/sol-4');
  await expect(botones('Pasar a En revisión')).toBeVisible();
  await expect(botones('Marcar como Tramitada')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Ajustar/ })).toHaveCount(0);
  // SOL-2026-0003: en revisión
  await page.goto('/central/solicitudes/sol-3');
  await expect(botones('Pasar a En revisión')).toHaveCount(0);
  await expect(botones('Marcar como Tramitada')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Ajustar/ }).first()).toBeVisible();
  // SOL-2026-0002: tramitada
  await page.goto('/central/solicitudes/sol-2');
  await expect(botones('Pasar a En revisión')).toHaveCount(0);
  await expect(botones('Marcar como Tramitada')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Ajustar/ })).toHaveCount(0);
  // Inexistente
  await page.goto('/central/solicitudes/sol-99');
  await expect(page.getByRole('heading', { name: 'Solicitud no encontrada' })).toBeVisible();
});

test('modo libre: sin selector de rol; entrar como Central lleva a /central y /socio avisa de otro perfil', async ({ page }) => {
  await page.goto('/acceso');
  await expect(page.getByRole('combobox', { name: 'Perfil de la demo' })).toBeVisible(); // guiado por defecto
  await page.getByRole('button', { name: 'Libre' }).click();
  await expect(page.getByRole('combobox', { name: 'Perfil de la demo' })).toHaveCount(0);
  await accederConCorreo(page, 'central');
  await expect(page).toHaveURL(/\/central$/);
  await expect(page.getByRole('combobox', { name: 'Perfil de la demo' })).toHaveCount(0);
  await page.goto('/socio');
  await expect(page.getByText('Esta sección es de otro perfil')).toBeVisible();
  await page.getByRole('link', { name: 'Ir a mi inicio' }).click();
  await expect(page).toHaveURL(/\/central$/);
  // Para cambiar de perfil en libre hay que salir y volver a entrar.
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/acceso$/);
  await page.goto('/central');
  await expect(page).toHaveURL(/\/acceso$/);
  await accederConCorreo(page, 'berroa');
  await expect(page).toHaveURL(/\/socio$/);
  await page.goto('/central/solicitudes');
  await expect(page.getByText('Esta sección es de otro perfil')).toBeVisible();
});

test('«Reiniciar demo» devuelve los contadores al estado inicial, vacía los carritos y conserva el modo', async ({ page }) => {
  await entrarComo(page, 'central');
  const inicial = await contador(page);
  await berroaEnvia(page);
  await anadirAlPedido(page, articulo.id, 1);
  await expect(page.getByTestId('indicador-pedido')).toBeVisible();
  await page.getByRole('button', { name: 'Libre' }).click();

  await page.getByRole('button', { name: 'Reiniciar demo' }).click();
  await page.getByRole('dialog', { name: '¿Reiniciar la demo?' }).getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Reiniciar demo' }).click();
  await page.getByRole('button', { name: 'Sí, reiniciar' }).click();
  await expect(page).toHaveURL(/\/acceso$/);
  await expect(page.getByRole('combobox', { name: 'Perfil de la demo' })).toHaveCount(0); // modo libre conservado

  await accederConCorreo(page, 'central');
  await expect(page.getByTestId('contador-solicitudes')).toHaveText(String(inicial));
  await page.goto('/central/solicitudes');
  await expect(page.getByTestId('solicitud-central')).toHaveCount(5);

  await entrarComo(page, 'berroa');
  await expect(page.getByRole('link', { name: 'Pedido vacío' })).toBeVisible();
  await page.goto('/socio/solicitudes');
  await expect(page.getByTestId('solicitud')).toHaveCount(1); // solo la SOL-2026-0003 abierta
});

test('Catálogos y «Nueva carga» ya están activos (Fase 6)', async ({ page }) => {
  await entrarComo(page, 'central');
  await expect(page.getByRole('link', { name: 'Nueva carga' })).toBeVisible();
  await page.getByRole('link', { name: /Catálogos/ }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Catálogos' })).toBeVisible();
  await expect(page.getByText('Próximamente')).toHaveCount(0);
});

test.describe('a 390 px', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const [ruta, perfil] of [
    ['/acceso', null],
    ['/central', 'central'],
    ['/central/solicitudes', 'central'],
    ['/central/solicitudes/sol-3', 'central'],
    ['/socio/solicitudes/sol-2', 'berroa'],
  ] as const) {
    test(`${ruta} no desborda en horizontal y la barra de demo cabe`, async ({ page }) => {
      if (perfil) await entrarComo(page, perfil);
      await page.goto(ruta);
      await page.waitForSelector('main h1, h2');
      await page.waitForTimeout(400);
      const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      expect(sw).toBeLessThanOrEqual(cw);
      const barra = await page.getByTestId('barra-demo').boundingBox();
      expect(barra!.width).toBeLessThanOrEqual(390);
      await expect(page.getByRole('button', { name: 'Reiniciar demo' })).toBeVisible();
    });
  }
});

test('Central deja un proveedor a 0: no suma porte, el total cuadra en ambos lados y el motivo queda en la línea de tiempo', async ({ page }) => {
  const bol = publicados.find((a) => a.id === 'fansa-deroma:013870')!;
  const acer = publicados.find((a) => a.proveedorId === 'coplant' && a.nombre === 'Acer campestre 10L 150/175')!;
  await entrarComo(page, 'berroa');
  await anadirAlPedido(page, bol.id, 1);
  await anadirAlPedido(page, acer.id, 2);
  const { numero, id } = await enviarPedido(page);

  await entrarComo(page, 'central');
  await page.goto('/central/solicitudes');
  await page.getByTestId('solicitud-central').filter({ hasText: numero }).getByRole('link').click();
  await page.getByRole('button', { name: 'Pasar a En revisión' }).click();
  await page.getByRole('button', { name: `Ajustar ${bol.nombre}` }).click();
  const dialogo = page.getByRole('dialog', { name: 'Ajustar línea' });
  await dialogo.getByRole('textbox', { name: /Cantidad de/ }).fill('0');
  await dialogo.getByLabel(/Motivo del ajuste/).fill('Sin existencias en el almacén');
  await dialogo.getByRole('button', { name: 'Guardar ajuste' }).click();
  await expect(dialogo.getByTestId('confirmar-sin-mercancia')).toContainText(`${proveedores[bol.proveedorId]!.nombre} se queda sin mercancía servida`);
  await dialogo.getByRole('button', { name: 'Sí, dejar en 0' }).click();
  await expect(dialogo).toHaveCount(0);

  const esperado = totalEsperado([{ id: bol.id, formatos: 0 }, { id: acer.id, formatos: 2 }]).total;
  await expect(page.getByTestId('total-importes')).toHaveText(formatEuros(esperado));
  const bloqueFansa = page.getByTestId('bloque-proveedor').filter({ hasText: bol.nombre });
  await expect(bloqueFansa).toContainText('Sin mercancía servida');
  await expect(bloqueFansa).toContainText('Línea no servida · 1 → 0 cajas');
  await expect(bloqueFansa).toContainText('Sin existencias en el almacén');
  await expect(bloqueFansa).toContainText('No servida');
  await expect(page.getByTestId('evento').filter({ hasText: 'Sin existencias en el almacén' })).toHaveCount(1);

  await entrarComo(page, 'berroa');
  await page.goto(`/socio/solicitudes/${id}`);
  await expect(page.getByTestId('total-importes')).toHaveText(formatEuros(esperado));
  const bloqueSocio = page.getByTestId('bloque-proveedor').filter({ hasText: bol.nombre });
  await expect(bloqueSocio).toContainText('Línea no servida · 1 → 0 cajas');
  await expect(bloqueSocio).toContainText('Sin existencias en el almacén');
  await expect(page.getByTestId('evento').filter({ hasText: 'Sin existencias en el almacén' })).toHaveCount(1);

  // A 390 px el detalle del socio y el de Central no desbordan con la línea no servida.
  await page.setViewportSize({ width: 390, height: 844 });
  for (const ruta of [`/socio/solicitudes/${id}`]) {
    await page.goto(ruta);
    await expect(page.getByTestId('bloque-proveedor').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  }
  await entrarComo(page, 'central');
  await page.goto(`/central/solicitudes/${id}`);
  await expect(page.getByTestId('bloque-proveedor').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
