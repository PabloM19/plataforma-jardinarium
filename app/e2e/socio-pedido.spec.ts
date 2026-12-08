import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { anadirAlPedido as anadir, entrarComo, escapar } from './ayudas';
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

test('pedido con un artículo Brico y uno de planta: 2 bloques y el mismo total en ambas vistas', async ({ page }) => {
  await anadir(page, brico.id, FORMATOS);
  await anadir(page, planta.id, FORMATOS);
  const esperado = totalEsperado([
    { id: brico.id, formatos: FORMATOS },
    { id: planta.id, formatos: FORMATOS },
  ]);

  await page.goto('/socio/pedido?vista=proveedor');
  await expect(page.getByTestId('bloque-proveedor')).toHaveCount(2);
  const subtotales = await page.getByTestId('subtotal-bloque').allTextContents();
  expect(subtotales).toEqual(esperado.bloques.map((b) => formatEuros(b.sub)));
  await expect(page.getByTestId('total-importes')).toHaveText(formatEuros(esperado.total));

  await page.getByRole('button', { name: 'Por producto' }).click();
  await expect(page).toHaveURL(/vista=producto/);
  await expect(page.getByTestId('bloque-proveedor')).toHaveCount(0);
  await expect(page.getByTestId('linea-pedido')).toHaveCount(2);
  await expect(page.getByTestId('total-importes')).toHaveText(formatEuros(esperado.total));
  // Las condiciones de demo van rotuladas (en la vista por producto están plegadas bajo «Condiciones por proveedor»).
  await page.getByText(/^Condiciones por proveedor/).click();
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

test('el indicador de la barra se rotula como mercancía y la cantidad 0 o un texto no válido avisan', async ({ page }) => {
  await anadir(page, brico.id, FORMATOS);
  await expect(page.getByRole('link', { name: /Pedido: 1 línea, mercancía sin portes/ })).toContainText('mercancía sin portes');
  await page.goto('/socio/pedido?vista=producto');
  const campo = page.getByRole('textbox', { name: new RegExp(`Cantidad de ${escapar(brico.nombre)}`) });
  await campo.fill('0');
  await expect(page.getByRole('status').filter({ hasText: 'mínima es 1' })).toBeVisible();
  await expect(campo).toHaveValue('1');
  await campo.fill('abc');
  await expect(page.getByRole('status').filter({ hasText: /número entero de/ })).toBeVisible();
  await expect(page.getByTestId('linea-pedido')).toHaveCount(1);
});

test('enviar la solicitud: acuse persistente, carrito vacío y estado «Recibida» en Abiertas', async ({ page }) => {
  await anadir(page, brico.id, FORMATOS);
  await anadir(page, planta.id, FORMATOS);
  const esperado = totalEsperado([
    { id: brico.id, formatos: FORMATOS },
    { id: planta.id, formatos: FORMATOS },
  ]);

  await page.goto('/socio/pedido');
  await page.getByRole('button', { name: /Revisar y enviar/ }).click();
  await expect(page).toHaveURL(/\/socio\/pedido\/revision/);
  await expect(page.getByText('Jardinarium · Central de compras')).toBeVisible();
  await expect(page.getByText(/Numeración única por solicitud · a validar el 10\/12/)).toBeVisible();
  await expect(page.getByTestId('total-importes')).toHaveText(formatEuros(esperado.total));
  await page.getByLabel(/Nota para Central/).fill('Entregar por la mañana');
  await page.getByRole('button', { name: 'Enviar solicitud a Jardinarium' }).click();

  await expect(page).toHaveURL(/\/socio\/solicitudes\/[^?]+\?acuse=1/);
  const numero = (await page.getByTestId('numero-solicitud').textContent())!;
  expect(numero).toMatch(/^SOL-2026-\d{4}$/);
  await expect(page.getByTestId('total-importes')).toHaveText(formatEuros(esperado.total));

  await page.reload();
  await expect(page).toHaveURL(/acuse=1/);
  await expect(page.getByTestId('numero-solicitud')).toHaveText(numero);
  await expect(page.getByText('Entregar por la mañana')).toBeVisible();

  await expect(page.getByRole('link', { name: 'Pedido vacío' })).toBeVisible();
  await page.goto('/socio/pedido');
  await expect(page.getByRole('heading', { name: 'Tu pedido está vacío' })).toBeVisible();

  await page.goto('/socio/solicitudes');
  const fila = page.getByTestId('solicitud').filter({ hasText: numero });
  await expect(fila).toBeVisible();
  await expect(fila.getByText('Recibida')).toBeVisible();
  await expect(fila.getByText(formatEuros(esperado.total))).toBeVisible();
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
