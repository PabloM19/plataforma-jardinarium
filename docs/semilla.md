# Semilla del portal (Fase 1)

`npm run semilla` (en `app/`) lee `datos/extraccion/` (fuera de git) y escribe `app/src/data/semilla-portal.json`, las fotos
de los 150 destacados (`app/public/img/productos/`) y los logos (`app/public/img/proveedores/`).

- Reglas de normalización: `app/scripts/normalizar.ts` (módulo puro, con tests). Orquestación y descargas: `app/scripts/construir-semilla.ts`.
- El JSON solo se escribe si `validarSemilla()` no da errores (escritura atómica). Los recuentos se validan contra `totalArticulosOrigen` de `proveedores.json`.
- Descargas: solo `https://centrojardineria.eu`, sin redirecciones, 15 s de límite, máx. 10 MB, `content-type` de imagen; concurrencia 4 y caché en `datos/extraccion/img-cache/`.
- **Logo de Deroma (.bmp):** sharp no lo lee; el script usa `sips`, que **solo existe en macOS**. En otra plataforma el script falla porque exige los 7 logos. Solución alternativa: convertir el .bmp a PNG a mano y dejarlo en la caché.
- Sin fecha de actualización del proveedor, la fecha del disponible simulado es `extraidoEl` (invariante del validador).

## Fotos de la demo sin conexión

`npm run fotos` (en `app/`) copia a `app/public/img/demo/<clave>.webp` (240 px, calidad 70) las fotos remotas que la demo muestra: líneas de las solicitudes del escenario, destacados del inicio, primera página de cada catálogo y filas que genera la carga simulada del proveedor del guion. Es una regla genérica (sin listas de ids) y escribe el manifiesto `app/src/data/fotos-locales.json`; `ui/imagen.ts` prefiere la copia local. Reutiliza `scripts/descarga.ts` (solo https a centrojardineria.eu, sin redirecciones, tiempo y tamaño máximos, tipo `image/*`) y la caché `datos/extraccion/img-cache`.
