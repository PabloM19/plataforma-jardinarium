# Despliegue en Vercel

Guía para publicar el wireframe. **Ya hay previews protegidas** (`vercel deploy`), y existe un **despliegue de producción de la Fase 0, solo con el shell** (sin datos de la demo). Su protección con Vercel Authentication o su borrado está **pendiente de que decida el usuario**. El resto se hace cuando el usuario dé el visto bueno.

## Dudas y supuestos

- Plan de Vercel: **Hobby** (0 €), decidido el 04/12. Sus términos limitan el uso comercial; se asume para la demo.
- Los datos incluyen precios netos reales de proveedores, así que la URL **no puede ser pública** sin confirmación expresa del usuario.
- Vercel Authentication con alcance «All Deployments» debería estar disponible en Hobby; hay que comprobarlo en Settings antes de compartir nada. En Hobby solo admite 1 usuario externo, así que en la reunión la demo se enseña desde la cuenta del usuario.
- Password Protection no se usa (es de pago).

## Flujo de despliegue

Se despliega por **preview protegida** desde `app/`; la producción solo con confirmación expresa del usuario.

1. Herramientas: `gh` y `vercel` (`npx vercel` basta). Sesión con `vercel login`.
2. Una sola vez, vincular el proyecto desde `app/`: `npx vercel link` (proyecto en Vercel con Root Directory `app/`, Framework Preset Vite, Build Command `npm run build`, Output Directory `dist`, Node.js 22.x; react-router 8 pide Node ≥ 22.22 al instalar y el aviso de `engines` es inocuo en local).
3. **Antes de que exista ninguna URL accesible**: Settings → Deployment Protection → **Vercel Authentication** con **All Deployments**. Comprobar en una ventana de incógnito que pide inicio de sesión.
4. Verificar en local antes de subir, desde `app/`: `npm run lint && npm test && npm run typecheck && npm run build` y `npm run e2e`.
5. Publicar una **preview**: `npx vercel deploy` (sin `--prod`). Devuelve una URL de preview, protegida por la autenticación del paso 3.
6. **Nunca `npx vercel deploy --prod` (ni `vercel --prod`) sin confirmación del usuario.** Tampoco compartir una URL, aunque sea de preview, sin su visto bueno: contiene precios netos reales de proveedores.
7. Repositorio (opcional, para despliegue automático por rama): `gh repo create <nombre> --private --source . --push`, sin el PDF, el export de Stitch ni `datos/extraccion/` (ya ignorados).

## Git y despliegue automático

**No se conecta Git a Vercel** (ni se activa el despliegue automático de producción) hasta que el usuario lo confirme. Si algún día se conecta, se desactiva primero el autodeploy de la rama de producción y se deja solo el de previews protegidas.

## Cabeceras de seguridad y archivos excluidos

`app/vercel.json` añade una CSP estricta (`default-src 'self'`; imágenes solo de `self`, `https://centrojardineria.eu` y `data:`; sin scripts ni conexiones externas; `frame-ancestors 'none'`) y `Permissions-Policy: camera=(), microphone=(), geolocation=()`. `vite preview` aplica esas mismas cabeceras (`vite.config.ts`) y `e2e/csp.spec.ts` comprueba que el recorrido no provoca violaciones. `app/.vercelignore` deja fuera `test-results`, `playwright-report` y `e2e`.

## Antes de la reunión: fotos sin conexión

Las fotos que se ven en el recorrido están copiadas en `app/public/img/demo/` (más las de `img/productos/`), de modo que la demo no depende del wifi de la sala. Si cambia la semilla o el escenario: `npm run fotos` (usa la caché de `datos/extraccion/img-cache`, solo descarga lo que falte y solo de centrojardineria.eu por https). Las demás fotos del catálogo se cargan del portal y, sin red, muestran el estado neutro con el emblema.

## Configuración ya incluida (`app/vercel.json`)

- Reescritura SPA: `/(.*)` → `/index.html`.
- Cabeceras `X-Robots-Tag: noindex` y `X-Content-Type-Options: nosniff`.
- `<meta name="robots" content="noindex">` en `app/index.html`.

## Comprobación tras el primer despliegue

- `curl -sI <url>` en incógnito no devuelve la app sin autenticarse.
- Con sesión: una ruta profunda (`/socio/pedido`) recarga sin 404.
- La cabecera `x-robots-tag: noindex` está presente.

No se anota aquí ninguna URL: la compartirá el usuario cuando decida.
