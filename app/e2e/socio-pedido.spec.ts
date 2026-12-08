import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { anadirAlPedido as anadir, entrarComo, escapar, filasEsperadas } from './ayudas';
import { aplicarCondicionesDemo } from '../src/data/escenario-demo';
import type { SemillaPortal } from '../src/data/esquema-semilla';
import { porteDeProveedor } from '../src/domain/carrito';
import { formatEuros, porteEfectivo, sumar, totalLinea } from '../src/domain/dinero';

const semilla = JSON.parse(readFileSync(resolve('src/data/semilla-portal.json'), 'utf8')) as SemillaPortal;
const proveedores = Object.fromEntries(aplicarCondicionesDemo(semilla.proveedores).map((p) => [p.id, p]));
const publicados = semilla.articulos.filter((a) => !a.reservadoParaAlta);
const porId = Object.fromEntries(semilla.articulos.map((a) => [a.id, a]));

const enCaja = (proveedorId: string) =>
  publicados.find(
    (a) => a.proveedorId === proveedorId && a.formato.unidades > 1 && (!a.disponible || a.disponible.cantidad >= 2 * a.formato.unidades),
  )!;
const brico = enCaja('fansa-deroma');
const planta = enCaja('coplant');
const FORMATOS = 2;

/** Total esperado de un pedido, calculado desde la semilla: subtotales de bloque + portes conocidos (sin porte si el proveedor no tiene mercancía servida). */
function totalEsperado(lineas: { id: string; formatos: number }[]) {
  const porProveedor = new Map<string, number[]>();
  for (const l of lineas) {
    const a = porId[l.id]!;
    porProveedor.set(a.proveedorId, [...(porProveedor.get(a.proveedorId) ?? []), totalLinea(a.precioNeto, a.formato.unidades, l.formatos)]);
  }
  let subtotales = 0;
  let portes = 0;
  for (const [pid, importes] of porProveedor) {
    const sub = sumar(importes);
    subtotales += sub;
    // Un proveedor con todas sus líneas a 0 no aporta porte.
    const servido = lineas.some((l) => porId[l.id]!.proveedorId === pid && l.formatos > 0);
    if (servido) portes += porteEfectivo(sub, porteDeProveedor(proveedores[pid]!)) ?? 0;
  }
  return { subtotales, total: subtotales + portes, bloques: [...porProveedor.entries()].map(([pid, i]) => ({ pid, sub: sumar(i) })) };
}

test.beforeEach(async ({ page }) => {
  await entrarComo(page, 'berroa');
});

test('pedido con un artículo Brico y uno de planta: una sola vista por proveedor, con subtotales y total desde el dominio', async ({ page }) => {
  await anadir(page, brico.id, FORMATOS);
  await anadir(page, planta.id, FORMATOS);
  const esperado = totalEsperado([
    { id: brico.id, formatos: FORMATOS },
    { id: planta.id, formatos: FORMATOS },
  ]);

  // No hay selector de vista y `?vista=` se ignora: siempre por proveedor.
  for (const ruta of ['/socio/pedido', '/socio/pedido?vista=producto', '/socio/pedido?vista=proveedor']) {
    await page.goto(ruta);
    await expect(page.getByRole('button', { name: 'Por producto' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Agrupar por proveedor' })).toHaveCount(0);
    await expect(page.getByTestId('bloque-proveedor')).toHaveCount(2);
  }
  const subtotales = await page.getByTestId('subtotal-bloque').allTextContents();
  expect(subtotales).toEqual(esperado.bloques.map((b) => formatEuros(b.sub)));
  await expect(page.getByTestId('total-importes')).toHaveText(formatEuros(esperado.total));
  await expect(page.getByTestId('linea-pedido')).toHaveCount(2);
  // Las condiciones de demo van rotuladas dentro de cada bloque.
  await expect(page.getByText(/condición de demo/).first()).toBeVisible();
  await expect(page.getByText('sin IVA').first()).toBeVisible();

  // Editar la cantidad recalcula el total desde el dominio.
  const nuevo = totalEsperado([
    { id: brico.id, formatos: 1 },
    { id: planta.id, formatos: FORMATOS },
  ]);
  await page.getByRole('textbox', { name: new RegExp(`Cantidad de ${escapar(brico.nombre)}`) }).fill('1');
  await expect(page.getByTestId('total-importes')).toHaveText(formatEuros(nuevo.total));
  await page.getByRole('button', { name: `Quitar ${brico.nombre} del pedido` }).click();
  await expect(page.getByTestId('linea-pedido')).toHaveCount(1);
});

test('con la tarifa v2 publicada, pedido y revisión muestran la misma mercancía, porte y total que el dominio', async ({ page }) => {
  // Artículo en caja con un cambio limpio de precio en la v2 del guion y disponible para 2 cajas.
  const cambio = filasEsperadas('fansa-deroma').find((f) => {
    const a = porId[f.productoId]!;
    return (
      f.tipo === 'cambio' && !f.incidencia && a.formato.unidades > 1 &&
      (!a.disponible || (a.disponible.unidad === 'cajas' ? a.disponible.cantidad >= FORMATOS : a.disponible.cantidad >= FORMATOS * a.formato.unidades))
    );
  })!;
  const a = porId[cambio.productoId]!;
  const mercancia = totalLinea(cambio.propuesto.precioNeto!, a.formato.unidades, FORMATOS);
  const porte = porteEfectivo(mercancia, porteDeProveedor(proveedores[a.proveedorId]!)) ?? 0;

  await entrarComo(page, 'central');
  await page.goto(`/central/catalogos/nueva-carga?proveedor=${a.proveedorId}`);
  await page.locator('input[type=file]').setInputFiles([resolve('e2e/fixtures/tarifa-prueba.xlsx'), resolve('e2e/fixtures/tarifa-prueba.pdf')]);
  await page.getByRole('button', { name: /Procesar archivos/ }).click();
  const revisar = page.getByRole('button', { name: 'Revisar', exact: true });
  await expect(revisar).toBeEnabled({ timeout: 15_000 });
  await revisar.click();
  await page.getByRole('button', { name: /^Aceptar \d+ filas? sin incidencias?$/ }).click();
  await page.getByRole('button', { name: 'Revisar publicación' }).click();
  await page.getByRole('dialog', { name: 'Publicar tarifa v2' }).getByRole('button', { name: 'Publicar v2' }).click();
  await expect(page.getByTestId('version-publicada')).toHaveText('Tarifa v2 publicada');

  await entrarComo(page, 'berroa');
  await anadir(page, a.id, FORMATOS);
  const desglose = async () => {
    await expect(page.getByText('Mercancía', { exact: true }).locator('xpath=following-sibling::dd')).toHaveText(formatEuros(mercancia));
    await expect(page.getByText('Portes conocidos', { exact: true }).locator('xpath=following-sibling::dd')).toHaveText(formatEuros(porte));
    await expect(page.getByTestId('total-importes')).toHaveText(formatEuros(mercancia + porte));
  };
  await page.goto('/socio/pedido');
  await desglose();
  await page.getByRole('button', { name: 'Revisar solicitud' }).click();
  await expect(page).toHaveURL(/\/socio\/pedido\/revision/);
  await desglose();
});

test('el indicador de la barra es «Mi pedido» y la cantidad 0 o un texto no válido avisan', async ({ page }) => {
  await anadir(page, brico.id, FORMATOS);
  await expect(page.getByRole('link', { name: 'Mi pedido, 1 línea' })).toContainText('Mi pedido');
  await page.goto('/socio/pedido');
  const campo = page.getByRole('textbox', { name: new RegExp(`Cantidad de ${escapar(brico.nombre)}`) });
  await campo.fill('0');
  await expect(page.getByRole('status').filter({ hasText: 'mínima es 1' })).toBeVisible();
  await expect(campo).toHaveValue('1');
  await campo.fill('abc');
  await expect(page.getByRole('status').filter({ hasText: /número entero de/ })).toBeVisible();
  await expect(page.getByTestId('linea-pedido')).toHaveCount(1);
});

test('enviar la solicitud: revisión, nota plegada, acuse con el número una vez, recarga y seguimiento', async ({ page }) => {
  await anadir(page, brico.id, FORMATOS);
  await anadir(page, planta.id, FORMATOS);
  const esperado = totalEsperado([
    { id: brico.id, formatos: FORMATOS },
    { id: planta.id, formatos: FORMATOS },
  ]);

  await page.goto('/socio/pedido');
  await page.getByRole('button', { name: 'Revisar solicitud' }).click();
  await expect(page).toHaveURL(/\/socio\/pedido\/revision/);
  await expect(page.getByRole('heading', { level: 1, name: 'Revisar solicitud' })).toBeVisible();
  const datos = page.getByRole('region', { name: 'Datos de la solicitud' });
  await expect(datos).toContainText('Berroa Garden');
  await expect(datos).toContainText('Central de compras de Jardinarium');
  await expect(page.getByText(/Numeración única/)).toHaveCount(0);
  await expect(page.getByText(/Al enviar, guardaremos los precios que ves en esta revisión/)).toBeVisible();
  await expect(page.getByTestId('total-importes')).toHaveText(formatEuros(esperado.total));
  // La nota va plegada y conserva su texto al plegarla y volver a abrirla.
  const nota = page.getByLabel(/Nota para Central/);
  await expect(nota).toBeHidden();
  await page.getByText('Añadir una nota para Central').click();
  await nota.fill('Entregar por la mañana');
  await page.getByText('Añadir una nota para Central').click();
  await expect(nota).toBeHidden();
  await page.getByText('Añadir una nota para Central').click();
  await expect(nota).toHaveValue('Entregar por la mañana');
  await page.getByRole('button', { name: 'Enviar solicitud a Jardinarium' }).click();

  await expect(page).toHaveURL(/\/socio\/solicitudes\/[^?]+\?acuse=1/);
  await expect(page.getByRole('heading', { level: 1, name: 'Solicitud recibida' })).toBeFocused();
  await expect(page.getByText('Central de compras ha recibido tu solicitud.')).toBeVisible();
  const numero = (await page.getByTestId('numero-solicitud').textContent())!;
  expect(numero).toMatch(/^SOL-2026-\d{4}$/);
  await expect(page.getByText(numero)).toHaveCount(1);
  await expect(page.getByTestId('total-importes')).toHaveText(formatEuros(esperado.total));

  await page.reload();
  await expect(page).toHaveURL(/acuse=1/);
  await expect(page.getByRole('heading', { level: 1, name: 'Solicitud recibida' })).toBeVisible();
  await expect(page.getByText(numero)).toHaveCount(1);
  await page.getByText('Detalle de la solicitud').click();
  await expect(page.getByText('Entregar por la mañana')).toBeVisible();

  await expect(page.getByRole('link', { name: 'Mi pedido, vacío' })).toBeVisible();
  await page.goto('/socio/pedido');
  await expect(page.getByRole('heading', { name: 'Tu pedido está vacío' })).toBeVisible();

  // «Ver seguimiento» abre el detalle de la misma solicitud, ya sin acuse.
  await page.goBack();
  await page.getByRole('link', { name: 'Ver seguimiento' }).click();
  await expect(page).not.toHaveURL(/acuse/);
  await expect(page.getByRole('heading', { level: 1, name: numero })).toBeVisible();

  await page.goto('/socio/solicitudes');
  const fila = page.getByTestId('solicitud').filter({ hasText: numero });
  await expect(fila).toBeVisible();
  await expect(fila.getByText('Recibida')).toBeVisible();
  await expect(fila.getByText(formatEuros(esperado.total))).toBeVisible();

  // La nota llega a Central.
  await entrarComo(page, 'central');
  await page.goto('/central/solicitudes');
  await page.getByTestId('solicitud-central').filter({ hasText: numero }).getByRole('link').click();
  await expect(page.getByText('Entregar por la mañana')).toBeVisible();
});

test('aislamiento: Cornellà no ve ni abre la solicitud de Berroa', async ({ page }) => {
  await entrarComo(page, 'cornella');
  await page.goto('/socio/solicitudes/sol-2'); // SOL-2026-0002, de Berroa
  await expect(page.getByRole('heading', { name: 'Solicitud no encontrada' })).toBeVisible();
  await expect(page.getByText('Solicitud no encontrada', { exact: true })).toHaveCount(1);
  await expect(page.getByText('SOL-2026-0002')).toHaveCount(0);

  for (const pestana of ['abiertas', 'historico']) {
    await page.goto(`/socio/solicitudes?pestana=${pestana}`);
    await expect(page.getByTestId('solicitud').first()).toBeVisible();
    const numeros = await page.getByTestId('solicitud').allTextContents();
    expect(numeros.join(' ')).not.toMatch(/SOL-2026-000[235]/);
  }
  // Las de Cornellà sí: 0001 tramitada, 0004 recibida.
  await page.goto('/socio/solicitudes?pestana=historico');
  await expect(page.getByTestId('solicitud').filter({ hasText: 'SOL-2026-0001' })).toBeVisible();
  await page.goto('/socio/solicitudes');
  await expect(page.getByTestId('solicitud').filter({ hasText: 'SOL-2026-0004' })).toBeVisible();
});

test('«Repetir pedido» sobre la histórica tramitada carga sus líneas con el precio vigente', async ({ page }) => {
  await page.goto('/socio/solicitudes?pestana=historico');
  const fila = page.getByTestId('solicitud').filter({ hasText: 'SOL-2026-0002' });
  await expect(fila.getByText('Tramitada')).toBeVisible();
  await fila.getByRole('button', { name: /Repetir pedido/ }).click();
  await expect(page).toHaveURL(/\/socio\/pedido/);
  await expect(page.getByText('Pedido repetido desde SOL-2026-0002')).toBeVisible();
  await expect(page.getByText('Se han añadido las cantidades tramitadas con el precio vigente.')).toBeVisible();

  const estado = await page.evaluate(() => JSON.parse(localStorage.getItem('jardinarium-demo')!).state.estado);
  const original = estado.solicitudes.find((s: { id: string }) => s.id === 'sol-2');
  const lineasOriginal = original.bloques.flatMap((b: { lineas: { productoId: string; formatosActuales: number }[] }) => b.lineas);
  const carrito = estado.carritos.berroa as { productoId: string; formatos: number; precioAlAnadir: number }[];
  expect(carrito.length).toBe(lineasOriginal.length);
  for (const l of carrito) {
    expect(l.precioAlAnadir).toBe(porId[l.productoId]!.precioNeto); // precio vigente (semilla v1)
    expect(l.formatos).toBeLessThanOrEqual(lineasOriginal.find((o: { productoId: string }) => o.productoId === l.productoId).formatosActuales);
  }
  await expect(page.getByTestId('linea-pedido')).toHaveCount(carrito.length);
  // Cada línea ajustada por Central avisa de que se añade la cantidad tramitada y no la solicitada.
  const ajustadas = (original.bloques as { lineas: { nombre: string; formatosActuales: number; formatosSolicitados: number }[] }[])
    .flatMap((b) => b.lineas)
    .filter((l) => l.formatosActuales !== l.formatosSolicitados && l.formatosActuales > 0);
  expect(ajustadas.length).toBeGreaterThan(0);
  for (const l of ajustadas) {
    await expect(page.getByText(`${l.nombre}: se añade la cantidad tramitada (${l.formatosActuales}), no la solicitada (${l.formatosSolicitados}).`)).toBeVisible();
  }
  const esperado = totalEsperado(carrito.map((l) => ({ id: l.productoId, formatos: l.formatos })));
  await expect(page.getByTestId('total-importes')).toHaveText(formatEuros(esperado.total));
});

test('detalle: el seguimiento muestra los eventos y el total coincide con el de la lista', async ({ page }) => {
  await page.goto('/socio/solicitudes');
  const fila = page.getByTestId('solicitud').filter({ hasText: 'SOL-2026-0003' });
  await expect(fila.getByText('En revisión')).toBeVisible();
  const importe = (await fila.locator('.cifras.text-lg').textContent())!;
  await fila.getByRole('link').first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'SOL-2026-0003' })).toBeVisible();
  await expect(page.getByTestId('total-importes')).toHaveText(importe);
  await expect(page.getByTestId('evento')).toHaveCount(2); // creada + en revisión
  await expect(page.getByText(/tarifa v1/).first()).toBeVisible();
});

test.describe('a 390 px', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const ruta of ['/socio/solicitudes', '/socio/solicitudes?pestana=historico', '/socio/solicitudes/sol-3', '/socio/pedido', '/socio/pedido/revision']) {
    test(`${ruta} no desborda en horizontal`, async ({ page }) => {
      await anadir(page, brico.id, FORMATOS);
      await anadir(page, planta.id, FORMATOS);
      await page.goto(ruta);
      await page.waitForSelector('main h1');
      await page.waitForTimeout(400);
      const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      expect(sw).toBeLessThanOrEqual(cw);
    });
  }
});
