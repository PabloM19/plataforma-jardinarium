# Despliegue en Vercel

Guía para publicar el wireframe. **No se ha ejecutado nada de esto**: son los pasos para cuando el usuario dé el visto bueno.

## Dudas y supuestos

- Plan de Vercel: **Hobby** (0 €), decidido el 04/12. Sus términos limitan el uso comercial; se asume para la demo.
- Los datos incluyen precios netos reales de proveedores, así que la URL **no puede ser pública** sin confirmación expresa del usuario.
- Vercel Authentication con alcance «All Deployments» debería estar disponible en Hobby; hay que comprobarlo en Settings antes de compartir nada. En Hobby solo admite 1 usuario externo, así que en la reunión la demo se enseña desde la cuenta del usuario.
- Password Protection no se usa (es de pago).

## Pasos

1. Instalar las herramientas: `brew install gh` y `npm i -g vercel` (o `npx vercel`).
2. Iniciar sesión: `gh auth login` y `vercel login`.
3. Crear el repositorio privado en GitHub y subir el código (sin el PDF, el export de Stitch ni `datos/extraccion/`, ya ignorados): `gh repo create <nombre> --private --source . --push`.
4. En Vercel, **Add New → Project** e importar el repositorio con:
   - Root Directory: `app/`
   - Framework Preset: Vite
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Node.js: 22.x (react-router 8 pide Node ≥ 22.22 al instalar; el aviso de `engines` es inocuo en local con versiones anteriores).
5. **Antes de que haya URL accesible**: Settings → Deployment Protection → activar **Vercel Authentication** con **All Deployments** (incluye producción). Comprobar que una ventana de incógnito pide inicio de sesión.
6. **Confirmar con el usuario antes de compartir la URL.** Regla del proyecto.

## Configuración ya incluida (`app/vercel.json`)

- Reescritura SPA: `/(.*)` → `/index.html`.
- Cabeceras `X-Robots-Tag: noindex` y `X-Content-Type-Options: nosniff`.
- `<meta name="robots" content="noindex">` en `app/index.html`.

## Comprobación tras el primer despliegue

- `curl -sI <url>` en incógnito no devuelve la app sin autenticarse.
- Con sesión: una ruta profunda (`/socio/pedido`) recarga sin 404.
- La cabecera `x-robots-tag: noindex` está presente.

URL de la demo: _pendiente (se anota en la Fase 7, una vez la confirme el usuario)._
