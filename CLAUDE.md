# Jardinarium · Wireframe navegable del portal B2B

Wireframe **sin backend** del portal de compras B2B de Jardinarium (central de compras de gardens).
Demuestra dos recorridos conectados: **Central** carga, revisa y publica tarifas y tramita
solicitudes; **Socio** (garden) busca, pide y sigue sus solicitudes. Entregable para la reunión
con Jardinarium del **10/12/2026, 14:00**. Lo hace Green Digital.

## Estructura
- `app/` — la aplicación: React + Vite + TypeScript + Tailwind. Estado en `localStorage`.
- `docs/diagnostico-inicial.md` — diagnóstico del material heredado.
- `docs/plan/` — planes por fases (fuente de verdad).
- `catalogo2b2-contexto.pdf` — propuesta GD-JAR-01 V1 (16 pp.). Solo lectura, fuera de git.
- `jardinarium_b2b_platform_redesign/` — export de Stitch (26 HTML + sistema de diseño). Referencia visual, fuera de git. **No copiar su código**: son unos 9 MB de Tailwind por CDN con base64.
- Material externo (solo lectura): dossier de Codex en `/Users/bleras/Documents/ChatGPT/jardinarium/dossier-portal/`
  y activos de marca en `/Users/bleras/Documents/ChatGPT/jardinarium/cornella/assets/` (emblema, iconos).

## Comandos (dentro de `app/`)
- `npm install` — dependencias (Node 22; react-router 8 avisa de `engines` ≥ 22.22 en Node 22.17, sin efecto en el navegador).
- `npm run dev` — servidor de desarrollo (Vite).
- `npm test` — Vitest (jsdom). `npm run test:watch` en modo vigilancia.
- `npm run lint` — ESLint. `npm run typecheck` — `tsc -b --noEmit`.
- `npm run build` — `tsc -b` + `vite build` (salida en `dist/`). `npm run preview` — sirve `dist/` en :4173.
- `npm run e2e` — Playwright (chromium); construye y levanta `preview` solo en :4180 (configurable con `E2E_PUERTO`). Un spec: `npm run e2e -- humo.spec.ts`.
- `npm run fotos` — copia en `public/img/demo/` las fotos remotas que la demo muestra (demo sin wifi) y actualiza `src/data/fotos-locales.json`; usa la caché de `datos/extraccion/`.
- Primera vez en una máquina: `npx playwright install chromium`.
- Puerta de cada fase: `npm run lint && npm test && npm run build`.

## Reglas del producto
- **Coherencia de datos por encima de todo.** Totales derivados de las líneas, cantidades en múltiplos
  del formato de compra, disponibilidad limitada o avisada, fechas y versiones consistentes. Nunca
  cifras escritas a mano que no cuadren.
- **Todo conectado.** Lo que publica Central es lo que ve el socio. Lo que envía el socio aparece en Central.
  Un cambio de estado se refleja en ambos lados. Una solicitud enviada conserva el precio que se vio.
- **Carga de tarifas simulada.** El cajetín acepta archivos y simula el procesamiento. Siempre se ve
  un aviso de que los datos son simulados y de que en la implantación real se procesarán los archivos.
- **Dos modos de demo**: guiado (guion de 4 pasos y selector de rol) y libre (como producto real).
  Botón «Reiniciar demo».
- **Datos reales** extraídos del portal centrojardineria.eu (proveedores, artículos, precios, fotos,
  múltiplos). Sin datos personales de contacto de terceros.
- Marca Jardinarium: verde `#006341`, oscuro `#073c2d`, lima `#c6d400`, emblema circular.
  Estructura de interfaz y tokens de trabajo de Stitch.
- Español de España, euros `1.240,50 €`, fechas `DD/MM/AAAA`, cifras tabulares.

## Avisos
- Nunca subir a git el PDF, el export de Stitch ni secretos.
- Despliegue en Vercel desde GitHub por fase: confirmar con el usuario antes de que la primera URL sea pública,
  porque contiene precios reales de proveedores.
