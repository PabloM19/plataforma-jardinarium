import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { formatFecha } from '../src/domain/fechas';
import { formatEuros, formatPrecio } from '../src/domain/dinero';
import { desplegable, elegirOpcion, anadirAlPedido, enviarPedido, entrarComo, filasEsperadas, porId, totalEsperado, urlProducto } from './ayudas';

const FIXTURES = resolve('e2e/fixtures');
const XLSX = `${FIXTURES}/tarifa-prueba.xlsx`;
const PDF = `${FIXTURES}/tarifa-prueba.pdf`;
const EXE = `${FIXTURES}/instalador-prueba.exe`;
const GUION = 'fansa-deroma';
const PLAZO = { timeout: 15_000 };

/** Fotos del portal sin red: los tests no dependen de centrojardineria.eu. */
test.beforeEach(async ({ page }) => {
  await page.route(/centrojardineria\.eu/, (r) => r.abort());
});

async function contadorCatalogos(page: Page) {
  await page.goto('/central');
  return Number(await page.getByTestId('contador-catalogos').textContent());
}

/** Abre la carga de un proveedor y sube los archivos indicados; termina en la página del lote. */
async function subir(page: Page, proveedor: string, archivos: string[]) {
  await page.goto(`/central/catalogos/nueva-carga?proveedor=${proveedor}`);
  await page.locator('input[type=file]').setInputFiles(archivos);
  await expect(page.getByTestId('archivo-pendiente')).toHaveCount(archivos.length);
  await page.getByRole('button', { name: /Procesar archivos/ }).click();
  await expect(page).toHaveURL(/\/central\/lotes\/lote-\d+$/);
}

async function llegarARevision(page: Page, proveedor: string, archivos = [XLSX, PDF]) {
  await subir(page, proveedor, archivos);
  const revisar = page.getByRole('button', { name: 'Revisar', exact: true });
  await expect(revisar).toBeEnabled(PLAZO);
  await revisar.click();
  await expect(page.getByTestId('recuento-altas')).toBeVisible();
}

test('el cajetín acepta 3 archivos: 2 se procesan, el .exe da error; al retirarlo «Revisar» se activa y recargar conserva el lote', async ({ page }) => {
  const externas: string[] = [];
  const origen = new URL(process.env.E2E_PUERTO ? `http://localhost:${process.env.E2E_PUERTO}` : 'http://localhost:4180').origin;
  page.on('request', (r) => {
    if (!r.url().startsWith('data:') && !r.url().startsWith('blob:') && new URL(r.url()).origin !== origen) externas.push(r.url());
  });
  await entrarComo(page, 'central');
  await page.goto('/central/catalogos/nueva-carga');
  await expect(page.getByTestId('aviso-simulado')).toContainText(/implantación real se procesarán tus archivos/i);
  await expect(page.getByTestId('cajetin')).toBeVisible();
  await expect(page.getByRole('button', { name: /Procesar archivos/ })).toBeDisabled();

  await page.locator('input[type=file]').setInputFiles([XLSX, PDF, EXE]);
  await expect(page.getByTestId('archivo-pendiente')).toHaveCount(3);
  await expect(page.getByTestId('archivo-pendiente').filter({ hasText: 'instalador-prueba.exe' })).toContainText('No admitido');
  await page.getByRole('button', { name: /Procesar archivos/ }).click();
  await expect(page).toHaveURL(/\/central\/lotes\/lote-1$/);
  await expect(page.getByTestId('aviso-simulado')).toBeVisible();

  const revisar = page.getByRole('button', { name: 'Revisar', exact: true });
  await expect(revisar).toBeDisabled();
  await expect(page.getByTestId('archivo-lote')).toHaveCount(3);
  await expect(page.getByTestId('archivo-lote').filter({ hasText: 'tarifa-prueba.xlsx' })).toHaveAttribute('data-estado', /analizando|en_cola|procesado/);

  // Recargar a mitad del procesamiento conserva el lote y el progreso (se deriva del tiempo).
  await page.reload();
  await expect(page.getByTestId('archivo-lote')).toHaveCount(3);
  await expect(page.getByTestId('aviso-simulado')).toBeVisible();

  const xlsx = page.getByTestId('archivo-lote').filter({ hasText: 'tarifa-prueba.xlsx' });
  const pdf = page.getByTestId('archivo-lote').filter({ hasText: 'tarifa-prueba.pdf' });
  const exe = page.getByTestId('archivo-lote').filter({ hasText: 'instalador-prueba.exe' });
  await expect(xlsx).toHaveAttribute('data-estado', 'procesado', PLAZO);
  await expect(pdf).toHaveAttribute('data-estado', 'procesado', PLAZO);
  await expect(exe).toHaveAttribute('data-estado', 'error');
  await expect(exe).toContainText('Formato no admitido');
  await expect(revisar).toBeDisabled();
  expect(externas).toEqual([]); // ninguna petición fuera del origen durante la carga

  await exe.getByRole('button', { name: 'Retirar instalador-prueba.exe' }).click();
  await expect(page.getByTestId('archivo-lote')).toHaveCount(2);
  await expect(revisar).toBeEnabled();
});

test('«Sustituir y reintentar» cambia el archivo erróneo por uno válido', async ({ page }) => {
  await entrarComo(page, 'central');
  await subir(page, GUION, [EXE]);
  const exe = page.getByTestId('archivo-lote');
  await expect(exe).toHaveAttribute('data-estado', 'error');
  await exe.locator('input[type=file]').setInputFiles(XLSX);
  await expect(page.getByTestId('archivo-lote')).toContainText('tarifa-prueba.xlsx');
  await expect(page.getByTestId('archivo-lote')).toHaveAttribute('data-estado', 'procesado', PLAZO);
  await expect(page.getByRole('button', { name: 'Revisar', exact: true })).toBeEnabled();
});

test('el contador «Tarifas por revisar» cuenta los lotes en procesamiento o revisión', async ({ page }) => {
  await entrarComo(page, 'central');
  expect(await contadorCatalogos(page)).toBe(0);
  await subir(page, GUION, [XLSX]);
  expect(await contadorCatalogos(page)).toBe(1);
  await expect(page.getByTestId('menu-catalogos')).toHaveText('1');
  await page.goto('/central');
  await expect(page.getByRole('list', { name: 'Tarifas por revisar' }).getByRole('link')).toHaveCount(1);
  await page.goto('/central/catalogos');
  await page.getByRole('link', { name: /Abrir la carga en curso de/ }).click();
  await expect(page.getByRole('button', { name: 'Revisar', exact: true })).toBeEnabled(PLAZO);
  await page.getByRole('button', { name: 'Revisar', exact: true }).click();
  expect(await contadorCatalogos(page)).toBe(1); // en revisión sigue contando
  await page.getByRole('link', { name: /Nueva carga/ }).first().click();
  await expect(page).toHaveURL(/nueva-carga/);
  // El proveedor con carga en curso no admite otra.
  await desplegable(page, 'Proveedor').click();
  await expect(page.getByRole('option', { name: /Fansa|FANSA/ })).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Escape');
});

test('un lote vacío se descarta y libera al proveedor', async ({ page }) => {
  await entrarComo(page, 'central');
  await subir(page, GUION, [XLSX]);
  await page.getByRole('button', { name: 'Retirar tarifa-prueba.xlsx' }).click();
  await expect(page.getByText('Esta carga se ha quedado sin archivos')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Revisar', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Descartar carga' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Descartar carga' }).click();
  await expect(page).toHaveURL(/\/central\/catalogos$/);
  expect(await contadorCatalogos(page)).toBe(0);
  await page.goto(`/central/catalogos/nueva-carga?proveedor=${GUION}`);
  await expect(page.getByText('ya tiene una carga en curso')).toHaveCount(0);
  await page.locator('input[type=file]').setInputFiles(XLSX);
  await expect(page.getByRole('button', { name: /Procesar archivos/ })).toBeEnabled();
});

test('revisión: recuentos = generarFilas, «aceptar sin incidencia» respeta las 3 incidencias y «Validar precio» es la única vía de la variación', async ({ page }) => {
  await entrarComo(page, 'central');
  await llegarARevision(page, GUION);
  const esperadas = filasEsperadas(GUION);
  const altas = esperadas.filter((f) => f.tipo === 'alta').length;
  const cambios = esperadas.filter((f) => f.tipo === 'cambio').length;
  expect(esperadas.filter((f) => f.incidencia).length).toBe(3);

  // Abre en «Incidencias» con la frase única de los recuentos y el aviso de datos de ejemplo.
  await expect(page.getByRole('tab', { name: /^Incidencias/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('fila-lote')).toHaveCount(3);
  await expect(page.getByTestId('frase-lote')).toHaveText(`${esperadas.length} filas · ${altas} altas y ${cambios} cambios de precio`);
  await expect(page.getByRole('main')).toContainText('Datos de ejemplo · Lectura de archivos simulada');
  await expect(page.getByRole('main')).not.toContainText(/Valor leído|lee los documentos/);
  await expect(page.getByTestId('recuento-altas')).toHaveText(String(altas));
  await expect(page.getByTestId('recuento-cambios')).toHaveText(String(cambios));
  await expect(page.getByTestId('recuento-incidencias')).toHaveText('3');
  expect(await page.getByRole('tab').evaluateAll((els) => els.map((e) => e.firstChild?.textContent?.trim()))).toEqual(['Incidencias', 'Todas', 'Altas', 'Cambios']);
  await expect(page.getByRole('tab', { name: /^Todas/ })).toContainText(String(esperadas.length));
  await expect(page.getByRole('tab', { name: /^Altas/ })).toContainText(String(altas));
  await expect(page.getByRole('tab', { name: /^Cambios/ })).toContainText(String(cambios));
  await expect(page.getByRole('tab', { name: /^Incidencias/ })).toContainText('3');
  await expect(page.getByTestId('panel-original')).toBeVisible();

  // Sin nada aceptado, publicar está desactivado.
  await expect(page.getByRole('button', { name: 'Revisar publicación' })).toBeDisabled();
  const limpias = esperadas.filter((f) => !f.incidencia).length;
  await page.getByRole('button', { name: `Aceptar ${limpias} filas sin incidencias` }).click();
  await expect(page.getByRole('button', { name: `${limpias} filas aceptadas` })).toBeDisabled();
  await expect(page.getByTestId('barra-decision')).toHaveText(`${limpias} listas para publicar · 3 pendientes`);
  await expect(page.getByRole('button', { name: 'Revisar publicación' })).toBeEnabled();

  await page.getByRole('tab', { name: /^Incidencias/ }).click();
  const filas = page.getByTestId('fila-lote');
  await expect(filas).toHaveCount(3);
  for (const f of await filas.all()) await expect(f).toHaveAttribute('data-decision', 'pendiente');
  // Las incidencias de datos no se aceptan: solo Corregir o Excluir.
  for (const inc of ['identificador_duplicado', 'formato_incompleto']) {
    const f = page.locator(`[data-testid=fila-lote][data-incidencia=${inc}]`);
    await expect(f.getByRole('button', { name: /^Aceptar/ })).toHaveCount(0);
    await expect(f.getByRole('button', { name: /^Corregir/ })).toBeVisible();
  }
  const salto = page.locator('[data-testid=fila-lote][data-incidencia=variacion_precio]');
  await expect(salto.getByRole('button', { name: /^Aceptar/ })).toHaveCount(0);
  await salto.getByRole('button', { name: /^Validar precio/ }).click();
  await expect(salto).toHaveAttribute('data-decision', 'aceptada');
  await expect(page.locator('[data-testid=fila-lote][data-decision=pendiente]')).toHaveCount(2);
});

test('publicar: el resumen muestra N pendientes, v2 con la fecha de hoy, el socio ve el nuevo precio y su solicitud anterior conserva el total', async ({ page }) => {
  const esperadas = filasEsperadas(GUION);
  const cambio = esperadas.find((f) => f.tipo === 'cambio' && !f.incidencia && puedePedir(f.productoId, 2))!;
  const articulo = porId[cambio.productoId]!;
  const nuevo = cambio.propuesto.precioNeto!;
  expect(nuevo).not.toBe(articulo.precioNeto);

  // 1. Berroa envía una solicitud con el precio de la v1.
  await entrarComo(page, 'berroa');
  await anadirAlPedido(page, articulo.id, 2);
  const { id } = await enviarPedido(page);
  const totalAntes = formatEuros(totalEsperado([{ id: articulo.id, formatos: 2 }]).total); // con el precio de la v1 y el porte de demo
  await expect(page.getByTestId('total-importes')).toHaveText(totalAntes);

  // 2. Central carga, acepta lo limpio y publica con 3 pendientes.
  await entrarComo(page, 'central');
  await llegarARevision(page, GUION);
  await page.getByRole('button', { name: /^Aceptar \d+ filas sin incidencias$/ }).click();
  await page.getByRole('button', { name: 'Revisar publicación' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Publicar tarifa v2' });
  await expect(dialogo.getByTestId('resumen-pendientes')).toHaveText('3');
  // El desglose sale de las filas: las altas y cambios aplicados, y lo que queda fuera.
  const aplicadas = esperadas.filter((f) => !f.incidencia);
  const nAltas = aplicadas.filter((f) => f.tipo === 'alta').length;
  const nCambios = aplicadas.filter((f) => f.tipo === 'cambio').length;
  const sinAplicar = esperadas.filter((f) => f.incidencia);
  const mantienen = sinAplicar.filter((f) => f.tipo === 'cambio').length;
  const sinPublicar = sinAplicar.filter((f) => f.tipo === 'alta').length;
  await expect(dialogo).toContainText(`La tarifa v2 incluye ${nAltas} ${nAltas === 1 ? 'alta' : 'altas'} y ${nCambios} cambios de precio.`);
  await expect(dialogo).toContainText('Quedan 3 filas pendientes.');
  await expect(dialogo).toContainText(mantienen === 1 ? '1 referencia mantiene su precio' : `${mantienen} referencias mantienen su precio`);
  await expect(dialogo).toContainText(sinPublicar === 1 ? '1 alta queda sin publicar' : `${sinPublicar} altas quedan sin publicar`);
  await expect(dialogo).not.toContainText('conservan su versión anterior');
  await expect(dialogo.getByTestId('aviso-simulado')).toBeVisible();
  await expect(dialogo.getByTestId('resumen-cambios')).toHaveText(String(esperadas.filter((f) => f.tipo === 'cambio' && !f.incidencia).length));
  await dialogo.getByRole('button', { name: 'Publicar v2' }).click();
  await expect(page.getByTestId('version-publicada')).toHaveText('Tarifa v2 publicada');
  await expect(page.getByRole('button', { name: 'Ver como socio (Berroa Garden)', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Lo que ven los socios' })).toBeVisible();

  // 3. Historial y catálogo vigente de Central.
  await page.goto(`/central/catalogos/${GUION}?pestana=historial`);
  await expect(page.getByTestId('version')).toHaveCount(2);
  await expect(page.getByTestId('version').first()).toContainText('v2');
  await expect(page.getByTestId('version').first()).toContainText('3 pendientes');
  await expect(page.getByTestId('contador-catalogos')).toHaveCount(0);
  expect(await contadorCatalogos(page)).toBe(0);

  // 4. Berroa ve el precio nuevo, «Nuevo precio» y «Tarifa v2 · vigente desde hoy».
  await entrarComo(page, 'berroa');
  await page.goto(urlProducto(articulo.id));
  const hoy = formatFecha(new Date().toISOString());
  await expect(page.locator('main')).toContainText(formatPrecio(nuevo));
  await expect(page.locator('main').getByText('Nuevo precio')).toBeVisible();
  await expect(page.locator('main')).toContainText(`Tarifa v2 · vigente desde ${hoy}`);

  // La fecha que ve el socio en el directorio y en la cabecera del catálogo es la de la versión, no la de la semilla.
  await page.goto('/socio/deco');
  const tarjeta = page.getByRole('link', { name: /FANSA - DEROMA/ });
  await expect(tarjeta).toContainText('Tarifa v2');
  await expect(tarjeta).toContainText(`Actualizado el ${hoy}`);
  await expect(tarjeta).not.toContainText('Actualizado el 02/12/2026');
  await page.goto(`/socio/proveedor/${GUION}`);
  await expect(page.locator('main')).toContainText(`Tarifa v2 · vigente desde ${hoy}`);
  await expect(page.locator('main')).not.toContainText('Actualizado el 02/12/2026');
  await page.goto(urlProducto(articulo.id));
  // Antes y ahora, en la misma base que el precio principal (por formato).
  await expect(page.locator('main')).toContainText(/antes [\d.,]+ € por/);
  await expect(page.locator('main')).not.toContainText(/\d,\d{3,} €/);

  // 5. La solicitud ya enviada conserva su total y su versión de tarifa.
  await page.goto(`/socio/solicitudes/${id}`);
  await expect(page.getByTestId('total-importes')).toHaveText(totalAntes);
  await expect(page.getByText(/tarifa v1/).first()).toBeVisible();
});

test('«Ver como socio» abre la ficha como Berroa y «Volver a la publicación» vuelve al lote como Central, también tras recargar', async ({ page }) => {
  await entrarComo(page, 'central');
  await llegarARevision(page, GUION);
  await page.getByRole('button', { name: /^Aceptar \d+ filas sin incidencias$/ }).click();
  await page.getByRole('button', { name: 'Revisar publicación' }).click();
  await page.getByRole('button', { name: 'Publicar v2' }).click();
  const lote = new URL(page.url()).pathname;
  await page.getByRole('button', { name: 'Ver como socio (Berroa Garden)', exact: true }).click();
  await expect(page).toHaveURL(/\/socio\/producto\//);
  await expect(page.getByTestId('usuario-sesion')).toContainText('Berroa Garden');
  await expect(page.locator('main')).toContainText('Tarifa v2');
  await expect(page.getByTestId('vista-previa')).toContainText('Vista del socio · Berroa Garden');

  // Recargar la ficha conserva la vista previa.
  await page.reload();
  await expect(page.getByTestId('vista-previa')).toContainText('Vista del socio');
  await page.getByRole('button', { name: 'Volver a la publicación' }).click();
  await expect(page).toHaveURL(new RegExp(`${lote}$`));
  await expect(page.getByText('Esta sección es de otro perfil')).toHaveCount(0);
  await expect(page.getByTestId('version-publicada')).toHaveText('Tarifa v2 publicada');
  await expect(page.getByTestId('usuario-sesion')).toContainText('Jardinarium · Central de compras');

  // Cambiar de perfil con el selector de la barra desde la ficha en vista previa también devuelve a la publicación.
  await page.getByRole('button', { name: 'Ver como socio (Berroa Garden)', exact: true }).click();
  await expect(page.getByTestId('vista-previa')).toBeVisible();
  await elegirOpcion(page, 'Perfil de la demo', 'Central');
  await expect(page).toHaveURL(new RegExp(`${lote}$`));
  await expect(page.getByTestId('version-publicada')).toBeVisible();
});

test('en modo guiado, abrir una sección de otro perfil ofrece «Cambiar a Central» sin perder la página', async ({ page }) => {
  await entrarComo(page, 'berroa');
  await page.goto('/central/solicitudes');
  await expect(page.getByText('Esta sección es de otro perfil')).toBeVisible();
  await page.getByRole('button', { name: 'Cambiar a Central' }).click();
  await expect(page).toHaveURL(/\/central\/solicitudes$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Solicitudes de compra' })).toBeVisible();
});

// Misma secuencia con otro vertical (planta, sin EAN): sin parches por proveedor.
for (const proveedor of ['coplant', 'catral-nortene']) {
  test(`la misma secuencia con otro proveedor (${proveedor}): corregir las 3 incidencias y publicar sin errores`, async ({ page }) => {
    const esperadas = filasEsperadas(proveedor);
    expect(esperadas.filter((f) => f.tipo === 'alta').length).toBeGreaterThanOrEqual(1);
    expect(esperadas.filter((f) => f.tipo === 'cambio').length).toBeGreaterThanOrEqual(1);
    await entrarComo(page, 'central');
    await llegarARevision(page, proveedor);
    await page.getByRole('button', { name: /^Aceptar \d+ filas sin incidencias$/ }).click();

    // Formato incompleto: completa lo que falta según el vertical.
    const incompleto = page.locator('[data-testid=fila-lote][data-incidencia=formato_incompleto]');
    await incompleto.getByRole('button', { name: /^Corregir/ }).click();
    const corr = page.getByRole('dialog', { name: /Corregir/ });
    if (await corr.getByLabel('Pisos por carry').count()) {
      await corr.getByLabel('Cajas por piso').fill('4');
      await corr.getByLabel('Pisos por carry').fill('7');
    } else {
      await corr.getByLabel('Unidades por formato').fill('6');
    }
    await corr.getByRole('button', { name: 'Guardar corrección' }).click();
    await expect(incompleto).toHaveAttribute('data-decision', 'corregida');

    // Identificador duplicado: un valor nuevo; uno repetido se rechaza con un mensaje.
    const dup = page.locator('[data-testid=fila-lote][data-incidencia=identificador_duplicado]');
    await dup.getByRole('button', { name: /^Corregir/ }).click();
    const c2 = page.getByRole('dialog', { name: /Corregir/ });
    const esEan = (await c2.getByLabel('Nuevo EAN').count()) > 0;
    await c2.getByLabel(esEan ? 'Nuevo EAN' : 'Nueva referencia').fill(esEan ? '8410000012345' : 'NUEVA-REF-1');
    await c2.getByRole('button', { name: 'Guardar corrección' }).click();
    await expect(dup).toHaveAttribute('data-decision', 'corregida');

    await page.locator('[data-testid=fila-lote][data-incidencia=variacion_precio]').getByRole('button', { name: /^Validar precio/ }).click();
    await expect(page.locator('[data-testid=fila-lote][data-decision=pendiente]')).toHaveCount(0);

    // Sin incidencias por decidir, la revisión vuelve a abrir en «Todas».
    await page.reload();
    await expect(page.getByRole('tab', { name: /^Todas/ })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: 'Revisar publicación' }).click();
    const dialogo = page.getByRole('dialog', { name: 'Publicar tarifa v2' });
    await expect(dialogo.getByTestId('resumen-altas')).toHaveText(String(esperadas.filter((f) => f.tipo === 'alta').length));
    await expect(dialogo.getByTestId('resumen-cambios')).toHaveText(String(esperadas.filter((f) => f.tipo === 'cambio').length));
    await expect(dialogo).not.toContainText('Quedan');
    await expect(dialogo.getByTestId('resumen-desglose')).toHaveCount(0);
    await dialogo.getByRole('button', { name: 'Publicar v2' }).click();
    await expect(page.getByTestId('version-publicada')).toHaveText('Tarifa v2 publicada');
    await expect(page.getByTestId('fila-publicada').first()).toBeVisible();

    // La alta corregida es una novedad en el catálogo del socio.
    const alta = esperadas.find((f) => f.tipo === 'alta' && !f.incidencia)!;
    await entrarComo(page, 'berroa');
    await page.goto(urlProducto(alta.productoId));
    await expect(page.locator('main').getByText('Novedad')).toBeVisible();
  });
}

test('el menú de Central ya no dice «Pronto» y «Nueva carga» del inicio abre el cajetín', async ({ page }) => {
  await entrarComo(page, 'central');
  await expect(page.getByRole('navigation', { name: 'Menú de Central' })).not.toContainText('Pronto');
  await page.getByRole('navigation', { name: 'Menú de Central' }).getByRole('link', { name: /Catálogos/ }).click();
  await expect(page).toHaveURL(/\/central\/catalogos$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Catálogos' })).toBeVisible();
  await expect(page.getByTestId('fila-proveedor')).toHaveCount(7);
  await page.goto('/central');
  await page.getByRole('link', { name: 'Nueva carga' }).click();
  await expect(page).toHaveURL(/nueva-carga/);
  await expect(page.getByTestId('cajetin')).toBeVisible();
});

function puedePedir(id: string, formatos: number) {
  const a = porId[id]!;
  if (a.formato.unidades < 1) return false;
  return !a.disponible || (a.disponible.unidad === 'cajas' ? a.disponible.cantidad >= formatos : a.disponible.cantidad >= formatos * a.formato.unidades);
}
