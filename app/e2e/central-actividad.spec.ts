import { expect, test } from '@playwright/test';
import { DISPONIBLES_VIVERO } from '../src/data/disponibles-vivero';
import { formatEuros } from '../src/domain/dinero';
import { formatFecha } from '../src/domain/fechas';
import { indicadores } from '../src/domain/cuadro-mando';
import { pedidosAProveedor, resumenPedidos } from '../src/domain/pedidos-proveedor';
import { estadoVigencia } from '../src/domain/vigencia';
import { entrarComo, estadoDePartida, sinDesbordeA390 } from './ayudas';

/** Sin red hacia el portal: las fotos de origen no frenan el evento `load`. */
test.beforeEach(async ({ page }) => {
  await page.route(/centrojardineria\.eu/, (r) => r.abort());
});

const PESTANAS = ['Resumen', 'Socios', 'Proveedores', 'Campañas', 'Actividad'];

test('disponibles, vigencia y cuadro de mando cargan y están conectados', async ({ page }) => {
  const { estado, proveedores } = estadoDePartida();
  const resumen = resumenPedidos(pedidosAProveedor(estado, proveedores));
  await entrarComo(page, 'central');

  // Disponibles: seis tarjetas; actualizar una cambia su fecha y su estado en Vigencia.
  await page.getByRole('link', { name: 'Disponibles', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Disponibles de vivero' })).toBeVisible();
  await expect(page.getByTestId('tarjeta-disponible')).toHaveCount(DISPONIBLES_VIVERO.length);
  await expect(page.getByTestId('aviso-simulado')).toHaveCount(0);
  const coplant = page.locator('[data-origen="coplant"]');
  await expect(coplant.getByTestId('fecha-disponible')).toHaveText(formatFecha('2026-12-04T12:00:00.000Z'));
  await coplant.getByRole('button', { name: 'Actualizar disponible de COPLANT' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Actualizar disponible de COPLANT' });
  await expect(dialogo.getByTestId('aviso-simulado')).toBeVisible();
  await dialogo.locator('input[type="file"]').setInputFiles({ name: 'disponible-coplant.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('demo') });
  await dialogo.getByRole('button', { name: 'Procesar y actualizar' }).click();
  await expect(dialogo.getByTestId('disponible-actualizado')).toBeVisible({ timeout: 8000 });
  await dialogo.getByRole('button', { name: 'Cerrar', exact: true }).click();
  const hoy = formatFecha(new Date().toISOString());
  await expect(coplant.getByTestId('fecha-disponible')).toHaveText(hoy);
  await expect(coplant.getByTestId('estado-vigencia')).toHaveAttribute('data-estado', 'actualizado');

  await page.getByRole('link', { name: 'Control de vigencia', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Control de vigencia' })).toBeVisible();
  const fila = page.locator('[data-testid="fila-vigencia"][data-origen="coplant"]:visible');
  await expect(fila.getByTestId('fecha-vigencia')).toHaveText(hoy);
  await expect(fila.getByTestId('estado-vigencia')).toHaveAttribute('data-estado', 'actualizado');
  // Los demás conservan su fecha y el estado que el dominio deriva de ella y de hoy.
  const corma = DISPONIBLES_VIVERO.find((d) => d.id === 'corma')!;
  await expect(page.locator('[data-testid="fila-vigencia"][data-origen="corma"]:visible').getByTestId('estado-vigencia')).toHaveAttribute(
    'data-estado',
    estadoVigencia(corma.actualizadoEl, new Date().toISOString()),
  );

  // Cuadro de mando: el importe y los pedidos coinciden con «Pedidos a proveedores» y con el dominio.
  await page.goto('/central/cuadro-mando');
  const ind = indicadores(estado, proveedores);
  await expect(page.getByTestId('kpi-importe-proveedores')).toHaveText(formatEuros(resumen.importe));
  await expect(page.getByTestId('kpi-pedidos')).toHaveText(String(resumen.pedidos));
  await expect(page.getByTestId('kpi-importe-campanas')).toHaveText(formatEuros(ind.campanas.importe));
  await page.goto('/central/pedidos-proveedores');
  await expect(page.getByTestId('importe-resumen')).toHaveText(formatEuros(resumen.importe));
  await expect(page.getByTestId('total-pedidos')).toHaveText(String(resumen.pedidos));
  await page.goto('/central/pedidos-campana');
  await expect(page.getByTestId('importe-resumen-campana')).toHaveText(formatEuros(ind.campanas.importe));

  // Las cinco pestañas se abren; un valor desconocido cae en Resumen.
  await page.goto('/central/cuadro-mando?pestana=inventada');
  await expect(page.getByRole('tab', { name: 'Resumen' })).toHaveAttribute('aria-selected', 'true');
  for (const nombre of PESTANAS) {
    await page.getByRole('tab', { name: nombre }).click();
    await expect(page.getByRole('tab', { name: nombre })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toBeVisible();
  }
  await expect(page.getByTestId('evento-actividad').first()).toBeVisible();
});

test('las tres rutas nuevas y las pestañas no desbordan a 390 px', async ({ page }) => {
  await entrarComo(page, 'central');
  for (const ruta of ['/central/disponibles', '/central/vigencia', ...PESTANAS.map((p) => `/central/cuadro-mando?pestana=${p.toLowerCase().replace('ñ', 'n')}`)]) {
    await page.goto(ruta);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await sinDesbordeA390(page);
  }
});
