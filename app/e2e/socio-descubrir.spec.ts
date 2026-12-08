import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { entrarComo, escapar } from './ayudas';
import { formatEuros, totalLinea } from '../src/domain/dinero';

interface Articulo {
  id: string;
  proveedorId: string;
  referencia: string;
  nombre: string;
  familia: string;
  precioNeto: number;
  formato: { unidades: number };
  disponible?: { cantidad: number; unidad: 'unidades' | 'cajas' };
  reservadoParaAlta?: boolean;
}
const semilla = JSON.parse(readFileSync(resolve('src/data/semilla-portal.json'), 'utf8')) as { articulos: Articulo[] };
const publicados = semilla.articulos.filter((a) => !a.reservadoParaAlta);
const referenciaUnica = (a: Articulo) => publicados.filter((x) => x.referencia.toLowerCase().includes(a.referencia.toLowerCase())).length === 1;

// Artículo en caja (≥ 2 ud) con al menos 2 cajas disponibles y referencia sin ambigüedad.
const conCaja = publicados.find(
  (a) => a.proveedorId === 'fansa-deroma' && a.formato.unidades > 1 && (a.disponible === undefined || a.disponible.cantidad >= 2 * a.formato.unidades) && referenciaUnica(a),
)!;
// Desviación: no hay «caja 24 con disponible de 72 ud»; se usa la misma estructura (caja N, tope de 3 cajas).
const tope3 = publicados.find(
  (a) => a.proveedorId === 'coplant' && a.formato.unidades > 1 && a.disponible?.unidad === 'unidades' && a.disponible.cantidad === 3 * a.formato.unidades && referenciaUnica(a),
)!;

test.beforeEach(async ({ page }) => {
  await entrarComo(page, 'berroa');
});

test('buscar una referencia real, abrir la ficha, fijar 2 cajas y añadir', async ({ page }) => {
  await page.goto('/socio');
  const buscador = page.getByRole('combobox', { name: /Buscar producto/ });
  await buscador.fill(conCaja.referencia);
  await buscador.press('Enter');
  await expect(page).toHaveURL(/\/socio\/buscar\?q=/);
  await page.getByRole('heading', { name: conCaja.nombre, exact: true }).getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1, name: conCaja.nombre })).toBeVisible();

  await page.getByRole('textbox', { name: /Cantidad de/ }).fill('2');
  const importe = formatEuros(totalLinea(conCaja.precioNeto, conCaja.formato.unidades, 2));
  await expect(page.getByTestId('subtotal')).toHaveText(importe);

  await expect(page.getByRole('button', { name: `Añadir 2 cajas · ${importe}` })).toBeVisible();
  await page.getByRole('button', { name: `Añadir 2 cajas · ${importe}` }).click();
  await expect(page.getByTestId('indicador-pedido')).toHaveText(`1 línea · ${importe}`);
  await expect(page.getByRole('link', { name: /Pedido: 1 línea/ })).toHaveAttribute('href', '/socio/pedido');
});

const bol = publicados.find((a) => a.proveedorId === 'fansa-deroma' && a.nombre === 'Bol Arrozal 32 cm.')!;
const acer = publicados.find((a) => a.proveedorId === 'coplant' && a.nombre === 'Acer campestre 10L 150/175')!;
const importeDe = (a: Articulo, formatos: number) => formatEuros(totalLinea(a.precioNeto, a.formato.unidades, formatos));
const idProducto = (a: Articulo) => `/socio/producto/${encodeURIComponent(a.id)}`;

test.describe('cantidad: lo que se ve es lo que se añade', () => {
  test('la ficha arranca en 1 formato y el botón nombra lo mismo que el subtotal', async ({ page }) => {
    await page.goto(idProducto(bol));
    const campo = page.getByRole('textbox', { name: /Cantidad de/ });
    await expect(campo).toHaveValue('1');
    await expect(page.getByTestId('subtotal')).toHaveText(importeDe(bol, 1));
    const boton = page.getByRole('button', { name: `Añadir 1 caja · ${importeDe(bol, 1)}` });
    await expect(boton).toBeEnabled();
    await boton.click();
    await expect(page.getByTestId('indicador-pedido')).toHaveText(`1 línea · ${importeDe(bol, 1)}`);
  });

  test('con 0 el botón está deshabilitado y el pedido no cambia', async ({ page }) => {
    await page.goto(idProducto(bol));
    await page.getByRole('textbox', { name: /Cantidad de/ }).fill('0');
    const boton = page.getByRole('button', { name: 'Elige una cantidad' });
    await expect(boton).toBeDisabled();
    await expect(page.getByTestId('subtotal')).toHaveText(formatEuros(0));
    await expect(page.getByTestId('indicador-pedido')).toHaveCount(0);
  });

  test('con 2 cajas, campo, subtotal y botón muestran el mismo importe', async ({ page }) => {
    await page.goto(idProducto(bol));
    await page.getByRole('textbox', { name: /Cantidad de/ }).fill('2');
    await expect(page.getByTestId('subtotal')).toHaveText(importeDe(bol, 2));
    await page.getByRole('button', { name: `Añadir 2 cajas · ${importeDe(bol, 2)}` }).click();
    await expect(page.getByTestId('indicador-pedido')).toHaveText(`1 línea · ${importeDe(bol, 2)}`);
  });

  for (const ruta of ['/socio/proveedor/fansa-deroma?q=' + bol.referencia, '/socio/buscar?q=arrozal']) {
    test(`en la cuadrícula (${ruta}) «Añadir» sobre una tarjeta sin tocar suma exactamente 1 formato`, async ({ page }) => {
      await page.goto(ruta);
      const tarjeta = page.getByRole('article').filter({ hasText: `Ref. ${bol.referencia}` }).filter({ hasText: bol.nombre });
      await expect(tarjeta.getByRole('textbox', { name: /Cantidad de/ })).toHaveValue('1');
      await tarjeta.getByRole('button', { name: `Añadir 1 caja · ${importeDe(bol, 1)}` }).click();
      await expect(page.getByTestId('indicador-pedido')).toHaveText(`1 línea · ${importeDe(bol, 1)}`);
      await expect(tarjeta.getByText('En pedido: 1 caja')).toBeVisible();
    });
  }

  test('unidad con tope 2: «Añadir 1 unidad» y el «+» se desactiva en 2', async ({ page }) => {
    await page.goto(idProducto(acer));
    await expect(page.getByRole('button', { name: `Añadir 1 unidad · ${importeDe(acer, 1)}` })).toBeVisible();
    await page.getByRole('button', { name: /^Añadir una unidad$/ }).click();
    await expect(page.getByRole('textbox', { name: /Cantidad de/ })).toHaveValue('2');
    await expect(page.getByRole('button', { name: /^Añadir una unidad$/ })).toBeDisabled();
    await expect(page.getByRole('button', { name: `Añadir 2 unidades · ${importeDe(acer, 2)}` })).toBeVisible();
  });

  test('a 390 px la ficha no desborda y el botón queda dentro del viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(idProducto(bol));
    await page.waitForSelector('main');
    const boton = page.getByRole('button', { name: /^Añadir 1 caja · / });
    await page.waitForTimeout(500);
    const { sw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth }));
    expect(sw).toBeLessThanOrEqual(390);
    const caja = (await boton.boundingBox())!;
    expect(caja.x).toBeGreaterThanOrEqual(0);
    expect(caja.x + caja.width).toBeLessThanOrEqual(390);
    // Sin hacer scroll: el botón está en la primera pantalla.
    expect(caja.y + caja.height).toBeLessThanOrEqual(844);
  });

  test('con el tope ya cubierto por el pedido, ficha, cuadrícula y tabla lo dicen y no añaden nada', async ({ page }) => {
    const MAXIMO = 'Ya tienes el máximo en tu pedido';
    await page.goto(idProducto(acer));
    await page.getByRole('button', { name: /^Añadir una unidad$/ }).click();
    await page.getByRole('button', { name: `Añadir 2 unidades · ${importeDe(acer, 2)}` }).click();
    await expect(page.getByTestId('indicador-pedido')).toHaveText(`1 línea · ${importeDe(acer, 2)}`);

    // Ficha: al volver a abrirla, deshabilitada con el motivo.
    await page.goto(idProducto(acer));
    await expect(page.getByRole('button', { name: MAXIMO })).toBeDisabled();
    await expect(page.getByRole('textbox', { name: /Cantidad de/ })).toBeDisabled();

    // Cuadrícula y tabla: igual, y el pedido no cambia.
    await page.goto(`/socio/proveedor/coplant?q=${encodeURIComponent(acer.referencia)}`);
    const tarjeta = page.getByRole('article').filter({ hasText: `Ref. ${acer.referencia}` }).filter({ hasText: acer.nombre });
    await expect(tarjeta.getByRole('button', { name: MAXIMO })).toBeDisabled();
    await expect(tarjeta.getByRole('textbox', { name: /Cantidad de/ })).toBeDisabled();
    await page.goto(`/socio/proveedor/coplant?vista=tabla&q=${encodeURIComponent(acer.referencia)}`);
    const campo = page.getByRole('textbox', { name: new RegExp(`Cantidad de ${escapar(acer.nombre)}`) });
    await expect(campo).toBeDisabled();
    await expect(page.getByRole('checkbox', { name: `Seleccionar ${acer.nombre}` })).toBeDisabled();
    await expect(page.getByTestId('indicador-pedido')).toHaveText(`1 línea · ${importeDe(acer, 2)}`);
  });
});

test('tabla de pedido rápido: el tope baja la cantidad con aviso y los filtros sobreviven al cambio de vista', async ({ page }) => {
  await page.goto('/socio/proveedor/coplant?vista=tabla');
  await page.getByLabel('Familia').selectOption(tope3.familia);
  await page.getByRole('searchbox', { name: /Filtrar el catálogo/ }).fill(tope3.referencia);
  await expect(page).toHaveURL(/familia=/);

  const campo = page.getByRole('textbox', { name: new RegExp(`Cantidad de ${tope3.nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) });
  await campo.fill('5');
  await expect(campo).toHaveValue('3');
  await expect(page.getByRole('status').filter({ hasText: /Solo caben 3/ })).toBeVisible();

  await page.getByRole('button', { name: 'Cuadrícula' }).click();
  await expect(page).toHaveURL(/familia=/);
  await expect(page.getByLabel('Familia')).toHaveValue(tope3.familia);
  await page.getByRole('button', { name: 'Tabla' }).click();
  await expect(page).toHaveURL(/familia=/);
  await expect(page).toHaveURL(/vista=tabla/);
  await expect(campo).toHaveValue('3');

  const importe = formatEuros(totalLinea(tope3.precioNeto, tope3.formato.unidades, 3));
  await page.getByRole('button', { name: `Añadir selección (${importe})` }).click();
  await expect(page.getByTestId('indicador-pedido')).toHaveText(`1 línea · ${importe}`);
});

test('búsqueda sin resultados: estado vacío con el término y «Quitar filtros»', async ({ page }) => {
  await page.goto('/socio/buscar?q=zzzz-sin-resultados&ambito=planta');
  await expect(page.getByRole('heading', { name: /Sin resultados para «zzzz-sin-resultados»/ })).toBeVisible();
  await expect(page.getByRole('combobox', { name: /Buscar producto/ })).toHaveValue('zzzz-sin-resultados');
  await page.getByRole('button', { name: 'Quitar filtros' }).first().click();
  await expect(page).not.toHaveURL(/ambito=/);
  await expect(page).toHaveURL(/q=zzzz-sin-resultados/);
});

test('la cifra de artículos del inicio coincide con la búsqueda sin término y con los accesos', async ({ page }) => {
  await page.goto('/socio');
  const texto = (await page.getByText(/Busca entre/).textContent()) ?? '';
  const total = /Busca entre ([\d.]+) artículos/.exec(texto)![1]!;
  expect(total).toBe(new Intl.NumberFormat('es-ES', { useGrouping: 'always' }).format(publicados.length));
  const accesos = (await page.getByText(/proveedores · [\d.]+ artículos/).allTextContents()).map((t) => Number(/· ([\d.]+) artículos/.exec(t)![1]!.replace('.', '')));
  expect(accesos.reduce((a, b) => a + b, 0)).toBe(publicados.length);
  await page.goto('/socio/buscar');
  await expect(page.getByText(`${total} resultados`)).toBeVisible();
});

test('directorio con fecha de actualización o «no registrada» y condiciones rotuladas', async ({ page }) => {
  await page.goto('/socio/brico');
  await expect(page.getByText('Fecha de actualización no registrada').first()).toBeVisible();
  await expect(page.getByText('Condiciones de demo').first()).toBeVisible();
});

test.describe('a 390 px', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const ruta of ['/socio', '/socio/planta', '/socio/proveedor/coplant', '/socio/proveedor/coplant?vista=tabla', '/socio/buscar?q=maceta']) {
    test(`${ruta} no desborda en horizontal`, async ({ page }) => {
      await page.goto(ruta);
      await page.waitForSelector('main');
      await page.waitForTimeout(500);
      const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      expect(sw).toBeLessThanOrEqual(cw);
    });
  }
});
