import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { aplicarCondicionesDemo, usuarios } from '../src/data/escenario-demo';
import { hidratarSemilla } from '../src/data/cargar-semilla';
import type { SemillaPortal, SemillaPortalCompacta } from '../src/data/esquema-semilla';
import { construirBaseDemo, estadoInicialDesdeBase } from '../src/domain/estado-inicial';
import { generarFilas } from '../src/domain/lote-simulado';
import { porteDeProveedor } from '../src/domain/carrito';
import { porteEfectivo, sumar, totalLinea } from '../src/domain/dinero';

const cruda = JSON.parse(readFileSync(resolve('src/data/semilla-portal.json'), 'utf8')) as SemillaPortalCompacta;
export const semilla = cruda as unknown as SemillaPortal;
export const proveedores = Object.fromEntries(aplicarCondicionesDemo(semilla.proveedores).map((p) => [p.id, p]));
export const publicados = semilla.articulos.filter((a) => !a.reservadoParaAlta);
export const porId = Object.fromEntries(semilla.articulos.map((a) => [a.id, a]));

export type Perfil = 'berroa' | 'cornella' | 'central';
const correoDe = (perfil: Perfil) => usuarios.find((u) => u.id === `usr-${perfil}`)!.email;

/** Rellena el formulario de acceso con el correo del perfil y pulsa «Entrar» (la página ya está en /acceso). */
export async function accederConCorreo(page: Page, perfil: Perfil) {
  await page.getByLabel('Correo electrónico').fill(correoDe(perfil));
  await page.getByLabel('Contraseña').fill('demo');
  await page.getByRole('form', { name: 'Acceso con correo' }).getByRole('button', { name: /^Entrar/ }).click();
}

/** Abre sesión desde la pantalla de acceso con el correo del usuario de la demo (cambia de perfil si ya había una). */
export async function entrarComo(page: Page, perfil: Perfil) {
  await page.goto('/acceso');
  await accederConCorreo(page, perfil);
  await expect(page).toHaveURL(perfil === 'central' ? /\/central$/ : /\/socio$/);
  // La transición de ruta puede dejar la pantalla de acceso un instante: se espera a que ya no esté.
  await expect(page.getByRole('heading', { name: 'Acceder al portal' })).toHaveCount(0);
}

/** Artículo de un proveedor en formato de varias unidades con disponible para al menos `formatos` formatos. */
export function articuloConDisponible(proveedorId: string, formatos: number) {
  return publicados.find(
    (a) =>
      a.proveedorId === proveedorId &&
      a.formato.unidades > 1 &&
      (!a.disponible || (a.disponible.unidad === 'cajas' ? a.disponible.cantidad >= formatos : a.disponible.cantidad >= formatos * a.formato.unidades)),
  )!;
}

/** Total esperado de un pedido, calculado desde la semilla: subtotales de bloque + portes conocidos (sin porte si el proveedor no tiene mercancía servida). */
export function totalEsperado(lineas: { id: string; formatos: number }[]) {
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

export const urlProducto = (id: string) => `/socio/producto/${encodeURIComponent(id)}`;

/** Añade un artículo al pedido del socio desde su ficha. */
export async function anadirAlPedido(page: Page, id: string, formatos: number) {
  await page.goto(urlProducto(id));
  await page.getByRole('textbox', { name: /Cantidad de/ }).fill(String(formatos));
  await page.getByRole('button', { name: /^Añadir [1-9]\d* .+ · / }).click();
  await expect(page.getByRole('button', { name: 'Añadido al pedido' })).toBeVisible();
}

/** Revisa y envía el pedido actual. Devuelve el número y el id de la solicitud creada. */
export async function enviarPedido(page: Page, nota?: string) {
  await page.goto('/socio/pedido/revision');
  if (nota) {
    await page.getByText('Añadir una nota para Central').click(); // la nota va plegada
    await page.getByLabel(/Nota para Central/).fill(nota);
  }
  await page.getByRole('button', { name: 'Enviar solicitud a Jardinarium' }).click();
  await expect(page).toHaveURL(/\/socio\/solicitudes\/[^?]+\?acuse=1/);
  const numero = (await page.getByTestId('numero-solicitud').textContent())!;
  const id = new URL(page.url()).pathname.split('/').pop()!;
  return { numero, id };
}

/** «Marcar como Tramitada» abre el resumen: aquí se confirma con «Tramitar solicitud». */
export async function tramitar(page: Page) {
  await page.getByRole('button', { name: 'Marcar como Tramitada' }).click();
  await page.getByRole('dialog', { name: 'Tramitar solicitud' }).getByRole('button', { name: 'Tramitar solicitud' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

export const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** El botón de un desplegable propio de la app, por su etiqueta (el nombre accesible empieza por ella). */
export function desplegable(page: Page, etiqueta: string | RegExp) {
  const nombre = typeof etiqueta === 'string' ? new RegExp(`^${escapar(etiqueta)}`) : etiqueta;
  return page.getByRole('button', { name: nombre }).and(page.locator('[aria-haspopup="listbox"]'));
}

/** Elige una opción de un desplegable propio de la app: lo abre, pulsa la opción y comprueba que la lista se cierra. */
export async function elegirOpcion(page: Page, etiqueta: string | RegExp, opcion: string | RegExp) {
  const boton = desplegable(page, etiqueta);
  await boton.click();
  await expect(boton).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('listbox').getByRole('option', typeof opcion === 'string' ? { name: opcion, exact: true } : { name: opcion }).click();
  await expect(page.getByRole('listbox')).toHaveCount(0);
}

/** Textos de las opciones de un desplegable propio de la app (lo abre y lo cierra). */
export async function textosDeOpciones(page: Page, etiqueta: string | RegExp) {
  const boton = desplegable(page, etiqueta);
  await boton.click();
  const textos = await page.getByRole('listbox').getByRole('option').allTextContents();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  return textos;
}

/** En /acceso, abre el desplegable «Entrar en la demo» (si está cerrado). */
export async function abrirAccesosDemo(page: Page) {
  const boton = page.getByRole('button', { name: 'Entrar en la demo' });
  if ((await boton.getAttribute('aria-expanded')) !== 'true') await boton.click();
  await expect(boton).toHaveAttribute('aria-expanded', 'true');
}

let baseCache: ReturnType<typeof construirBaseDemo> | null = null;
/** Filas que genera el dominio para un proveedor con el catálogo de partida (las mismas que verá Central). */
export function filasEsperadas(proveedorId: string) {
  baseCache ??= construirBaseDemo(hidratarSemilla(cruda));
  const p = baseCache.proveedores[proveedorId]!;
  return generarFilas(proveedorId, baseCache.productos, [], p.vertical);
}

/** Estado inicial de la demo (el que deja «Reiniciar demo»), calculado con el dominio y la semilla real. */
export function estadoDePartida() {
  baseCache ??= construirBaseDemo(hidratarSemilla(cruda));
  return { estado: estadoInicialDesdeBase(baseCache), proveedores: baseCache.proveedores };
}

/** A 390 × 844 la página no desborda en horizontal (las tablas anchas llevan su propio desplazamiento). */
export async function sinDesbordeA390(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth), { message: 'la página no desborda a 390 px' })
    .toBeLessThanOrEqual(390);
}
