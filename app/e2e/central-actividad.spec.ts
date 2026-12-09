import { expect, test } from '@playwright/test';
import { DISPONIBLES_VIVERO } from '../src/data/disponibles-vivero';
import { formatEuros } from '../src/domain/dinero';
import { formatFecha } from '../src/domain/fechas';
import { indicadores } from '../src/domain/cuadro-mando';
import { pedidosAProveedor, resumenPedidos } from '../src/domain/pedidos-proveedor';
import { estadoVigencia, filasVigencia, resumenVigencia } from '../src/domain/vigencia';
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
  await page.getByRole('navigation', { name: 'Menú de Central' }).getByRole('link', { name: 'Catálogos' }).click();
  await page.getByRole('navigation', { name: 'Pestañas de Catálogos' }).getByRole('link', { name: 'Disponibles' }).click();
  await expect(page.getByRole('heading', { name: 'Disponibles de vivero' })).toBeVisible();
  await expect(page.getByTestId('tarjeta-disponible')).toHaveCount(DISPONIBLES_VIVERO.length);
  await expect(page.getByTestId('aviso-simulado')).toHaveCount(0);
  const coplant = page.locator('[data-origen="coplant"]');
  await expect(coplant.getByTestId('fecha-disponible')).toHaveText(formatFecha('2026-12-04T12:00:00.000Z'));
  await coplant.getByRole('button', { name: 'Actualizar disponible de COPLANT' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Actualizar disponible de COPLANT' });
  await expect(dialogo.getByTestId('aviso-simulado')).toBeVisible();
  await dialogo.getByRole('button', { name: 'Leer y actualizar' }).click();
  await expect(dialogo.getByTestId('disponible-actualizado')).toBeVisible({ timeout: 8000 });
  await dialogo.getByRole('button', { name: 'Cerrar', exact: true }).click();
  const hoy = formatFecha(new Date().toISOString());
  await expect(coplant.getByTestId('fecha-disponible')).toHaveText(hoy);
  await expect(coplant.getByTestId('estado-vigencia')).toHaveAttribute('data-estado', 'actualizado');

  // La vigencia vive en la misma pantalla: indicadores arriba y antigüedad en la tarjeta; la ruta antigua redirige.
  await expect(coplant.getByTestId('antiguedad-disponible')).toContainText('hoy · plazo 7');
  const corma = DISPONIBLES_VIVERO.find((d) => d.id === 'corma')!;
  await expect(page.locator('[data-origen="corma"]').getByTestId('estado-vigencia')).toHaveAttribute(
    'data-estado',
    estadoVigencia(corma.actualizadoEl, new Date().toISOString()),
  );
  const resumenVig = resumenVigencia(filasVigencia({ disponiblesActualizadosEl: { ...estado.disponiblesActualizadosEl, coplant: new Date().toISOString() } }, new Date().toISOString()));
  await expect(page.getByTestId('vigencia-al-dia')).toHaveText(String(resumenVig.alDia));
  await expect(page.getByTestId('vigencia-pronto')).toHaveText(String(resumenVig.vencenPronto));
  await expect(page.getByTestId('vigencia-fuera')).toHaveText(String(resumenVig.fueraDePlazo));
  await page.goto('/central/vigencia');
  await expect(page).toHaveURL(/\/central\/disponibles$/);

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

test('el menú de Central tiene cinco entradas, cabe sin desplazamiento y cada sección llega a todas sus pestañas', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await entrarComo(page, 'central');
  const menu = page.getByRole('navigation', { name: 'Menú de Central' });
  await expect(menu.getByRole('link')).toHaveCount(5);
  // El contenedor desplazable del menú no tiene scroll vertical.
  const sinScroll = await menu.evaluate((el) => {
    let nodo: HTMLElement | null = el.parentElement;
    while (nodo && getComputedStyle(nodo).overflowY !== 'auto') nodo = nodo.parentElement;
    return nodo ? nodo.scrollHeight <= nodo.clientHeight : true;
  });
  expect(sinScroll).toBe(true);

  const SECCIONES = [
    { entrada: 'Pedidos', pestanas: [['Solicitudes', /\/central\/solicitudes$/], ['Carritos guardados', /\/central\/carritos$/], ['A proveedores', /\/central\/pedidos-proveedores$/], ['De campaña', /\/central\/pedidos-campana$/]] },
    { entrada: 'Catálogos', pestanas: [['Tarifas', /\/central\/catalogos$/], ['Disponibles', /\/central\/disponibles$/], ['Fotografías', /\/central\/fotografias$/]] },
    { entrada: 'Administración', pestanas: [['Usuarios', /\/central\/usuarios$/], ['Correo', /\/central\/configuracion$/], ['Rendimiento', /\/central\/rendimiento$/]] },
  ] as const;
  for (const { entrada, pestanas } of SECCIONES) {
    await page.goto('/central');
    await menu.getByRole('link', { name: entrada }).click();
    const barra = page.getByRole('navigation', { name: `Pestañas de ${entrada}` });
    for (const [nombre, url] of pestanas) {
      await barra.getByRole('link', { name: nombre }).click();
      await expect(page).toHaveURL(url);
      await expect(barra.getByRole('link', { name: nombre })).toHaveAttribute('aria-current', 'page');
      await expect(menu.getByRole('link', { name: new RegExp(entrada) })).toHaveAttribute('aria-current', 'page');
    }
  }
  // Inicio y Cuadro de mando no llevan pestañas de sección; la revisión de una carga tampoco.
  await menu.getByRole('link', { name: 'Cuadro de mando' }).click();
  await expect(page.getByRole('navigation', { name: /^Pestañas de/ })).toHaveCount(0);
  await page.goto('/central/catalogos/nueva-carga');
  await expect(page.getByRole('navigation', { name: /^Pestañas de/ })).toHaveCount(0);
  await expect(menu.getByRole('link', { name: 'Catálogos' })).toHaveAttribute('aria-current', 'page');
});

test('las cuatro cifras del inicio de Central coinciden con el Resumen del cuadro de mando', async ({ page }) => {
  await entrarComo(page, 'central');
  const inicio = {
    importe: await page.getByTestId('inicio-kpi-importe').textContent(),
    pedidos: await page.getByTestId('inicio-kpi-pedidos').textContent(),
    socios: await page.getByTestId('inicio-kpi-socios').textContent(),
    campana: await page.getByTestId('inicio-kpi-pedidos-campana').textContent(),
  };
  await page.getByRole('link', { name: /Ver cuadro de mando/ }).click();
  await expect(page.getByTestId('kpi-importe-proveedores')).toHaveText(inicio.importe!);
  await expect(page.getByTestId('kpi-pedidos')).toHaveText(inicio.pedidos!);
  await expect(page.getByTestId('kpi-socios')).toHaveText(inicio.socios!);
  await expect(page.getByTestId('kpi-pedidos-campana')).toHaveText(inicio.campana!);
  // «Ver toda la actividad» abre la pestaña de actividad.
  await page.goto('/central');
  await page.getByRole('link', { name: 'Ver toda la actividad' }).click();
  await expect(page.getByRole('tab', { name: 'Actividad' })).toHaveAttribute('aria-selected', 'true');
});

test('el inicio de Central enlaza sus áreas con la gestión y a 390 px ni el inicio ni una pantalla con pestañas desbordan', async ({ page }) => {
  await entrarComo(page, 'central');
  await expect(page.getByTestId('area-brico')).toHaveAttribute('href', '/central/catalogos?area=brico');
  await expect(page.getByTestId('area-deco')).toHaveAttribute('href', '/central/catalogos?area=deco');
  await expect(page.getByTestId('area-planta')).toHaveAttribute('href', '/central/disponibles');
  await expect(page.getByTestId('area-campanas')).toHaveAttribute('href', '/central/pedidos-campana');
  await sinDesbordeA390(page);
  for (const ruta of ['/central/solicitudes', '/central/catalogos', '/central/usuarios', '/central/pedidos-proveedores']) {
    await page.goto(ruta);
    await expect(page.getByRole('navigation', { name: /^Pestañas de/ })).toBeVisible();
    await sinDesbordeA390(page);
  }
});
