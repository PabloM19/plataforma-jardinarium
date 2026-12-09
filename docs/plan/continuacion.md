# Continuación: flujos más simples para la primera visita

Plan por fases · 08/12/2026 · Reunión de contraste: 10/12/2026, 14:00.
Continúa `docs/plan/wireframe-portal-b2b.md` (fases 0–7 cerradas) y aplica la auditoría de `docs/auditoria-ux-2026-12-08/`.
Fuente de verdad de esta iteración. Marca cada fase `[x]` al cerrarla y anota aquí las desviaciones.

## Dudas y supuestos

Punto de partida comprobado hoy (revisión `2564b5f`): typecheck y lint limpios, 283 tests unitarios en 26 archivos, build correcto, 10 specs e2e sin ejecutar hoy.

### Comprobado en el código
- ✓ **Añadir con 0 es una coerción de la interfaz, no un fallo del dominio.** `Ficha.tsx:64` y `TarjetaProducto.tsx:35` hacen `formatos > 0 ? formatos : 1`. `anadirAlCarrito` (`carrito.ts:12`) con 0 no añade nada. La tabla no está afectada (solo suma filas con cantidad > 0), pero la página de búsqueda sí, porque usa `TarjetaProducto` (`Busqueda.tsx:125`).
- ✓ **El porte no mira si queda mercancía.** `porteBloque` (`solicitudes.ts:23`) aplica `porteEfectivo(subtotal, porte)`, que con subtotal 0 devuelve el importe fijo.
- ✓ **No existe acción para confirmar un porte** y `cambiarEstado` (`solicitudes.ts:191`) tramita sin mirar importes.
- ✓ **Cifras del escenario**, recalculadas desde `semilla-portal.json` y `escenario-demo.ts`:
  - «Bol Arrozal 32 cm.» (`fansa-deroma:013870`): 17,58 €/ud, «Caja 10 ud» → **175,80 €** por caja en v1. Con el +3 % del lote (`lote-simulado.ts:77`) pasa a 18,11 €/ud → **181,10 €**. Dos cajas **362,20 €**; con el porte de demo de 45 € (gratis desde 600 €), **407,20 €**.
  - «Acer campestre 10L 150/175» (COPLANT): 24,00 €/ud, formato unidad, disponible 2 → 2 unidades **48,00 €**. COPLANT tiene porte pendiente.
  - Cesta mixta con FANSA a 0: hoy **93,00 €** (48,00 + 45,00); con la regla nueva, **48,00 €**.
  - FANSA: 987 publicados + 3 reservados → **250 filas = 3 altas + 247 cambios**. Tras aceptar las filas sin incidencia: 1 alta + 246 cambios aplicados; 3 pendientes = 1 cambio + 2 altas.
- ✓ **La semilla solo distingue `vertical: 'brico' | 'planta'`.** FANSA - DEROMA es `brico`. Los otros cuatro `brico` son FISKARS - GERBER, HORTALIA, CATRAL NORTENE y SIDIPAL; `planta` son COPLANT y POLEPLANTS.
- ✓ **La semilla real no trae EAN** (la referencia es el `sku`) y `vercel.json` fija `Permissions-Policy: camera=()`.
- ✓ **Un `localStorage` antiguo no rompe la demo:** `migrate` devuelve `estadoVacio` (`store/demo.ts:322`) e `iniciar` reconstruye si `esquemaVersion` o `semillaHash` no coinciden (`store/demo.ts:149-158`). Basta subir `ESQUEMA_ESTADO` (`estado-inicial.ts:17`) o `VERSION_ESCENARIO` (`escenario-demo.ts:9`).
- ✓ **No hacen falta dependencias nuevas** ni consultas externas: todo se resuelve con lo instalado.

### Hallazgo que la auditoría no recoge
- ⚠️ **Las tres históricas tramitadas ya tienen un porte pendiente.** SOL-2026-0001 (FISKARS - GERBER), 0002 y 0005 (COPLANT) están en «Tramitada» y su proveedor tiene porte `pendiente` en `condicionesDemo`. Con la regla nueva saldrían las tres como «Tramitada · porte de … pendiente». Supuesto aplicado en la Fase 3: el escenario confirma el porte de 0001 y 0002 con la misma función de dominio y deja 0005 pendiente como ejemplo vivo. Ver la pregunta abierta 2.

### Decisiones del orquestador (supuestos a validar con Jardinarium el 10/12)
- ⚠️ **Cantidad.** Ficha y cuadrícula empiezan en 1 formato. Control, subtotal y botón muestran la misma cantidad y formato («Añadir 1 caja · 181,10 €»). Con 0 no se añade. Regla única para ficha, cuadrícula y tabla.
- ⚠️ **Porte con bloque a cero.** Un proveedor sin mercancía servida no aporta porte ni condiciones activas. La línea anulada y su motivo siguen visibles («Línea no servida · 1 → 0 cajas»). La regla vive en el dominio y vale igual en Central y en el socio.
- ⚠️ **Porte pendiente.** Central puede confirmar el importe del porte de un proveedor. Si tramita sin confirmarlo, estado e importe son independientes: «Tramitada · porte de {proveedor} pendiente» e «Importe parcial sin IVA» en ambos lados. Al tramitar se pide confirmación con un resumen.
- ⚠️ **Áreas.** Tres accesos: Brico, Deco y Planta Viva. Deco contiene FANSA - DEROMA; Brico, el resto de proveedores que no son viveros.
- ⚠️ **Escáner.** «Pedido por escáner» por código o referencia, sin cámara. Solo Brico y Deco.
- ⚠️ **Cesta.** Una sola vista, por proveedor. «Revisar solicitud» → «Enviar solicitud a Jardinarium». Acuse «Solicitud recibida» con el número una vez y «Ver seguimiento».
- ⚠️ **Central.** Inicio con dos listas de trabajo. Sin buscador inactivo en la cabecera. La bandeja gana un filtro que encuentra `SOL-2026-0006`.
- ⚠️ **Revisión de tarifas.** Abre en «Incidencias» si las hay y en «Todas» si el lote viene limpio. La publicación separa «referencias que mantienen su precio» de «altas que quedan sin publicar».
- ⚠️ **Acceso.** Tres accesos directos («Entrar como Central / Berroa / Cornellà») con el login visible.
- ✓ Siguen vigentes las reglas del producto de `CLAUDE.md`. Un dato suelto que baile no bloquea una fase; sí bloquea lo que rompa totales, múltiplos, disponible frente a cesta, Central ↔ socio o precios conservados.

### Supuestos propios del plan (el orquestador puede cambiarlos)
- ⚠️ El porte se puede confirmar en «En revisión» y también después de «Tramitada», porque estado e importe son independientes. Una vez confirmado no se edita.
- ⚠️ El rótulo de porte pendiente acompaña al estado en **cualquier** estado («En revisión · porte de COPLANT pendiente»), no solo en «Tramitada»: es la misma regla sin excepción por estado.
- ⚠️ Una solicitud con todas las líneas a 0 se puede tramitar; el resumen de confirmación lo dice («Ninguna línea servida»).
- ⚠️ «Ver como socio» sigue cambiando de perfil en modo guiado, pero avisa de qué perfil abre y ofrece «Volver a la publicación», que restaura Central. No se construye una vista de solo lectura dentro de Central.
- ⚠️ La lista «Usuarios de la demo» con «Rellenar» se sustituye por los tres accesos directos, con el correo de cada uno a la vista. El formulario se queda.
- ⚠️ En el escáner cada lectura suma 1 formato. Si un código casa con artículos de dos proveedores, se pide elegir.
- ⚠️ Importes de demo para los portes confirmados del histórico: FISKARS - GERBER 25,00 € y COPLANT 35,00 €. Se rotulan como condiciones de demo.

## Objetivo

Que una persona que entra por primera vez, sin saber nada del portal, pueda pedir y tramitar sin dudar: que lo que ve antes de confirmar sea lo que ocurre, que cada pantalla tenga una acción principal y que la demo cuente lo que aporta sobre lo que Jardinarium ya tiene (reunir varios originales, revisar excepciones, publicar una versión y seguir la solicitud).

## Métrica de éxito

1. `npm test -- auditoria-cifras` pasa con la semilla real y fija las cifras de la auditoría: 175,80 € → 181,10 €, 362,20 €, 407,20 €, 93,00 € → 48,00 €, 250 = 3 + 247, y 1 + 246 aplicadas con 1 cambio y 2 altas sin aplicar.
2. En `/socio` hay un solo buscador (`getByRole('search')` devuelve 1) y en `/central` ningún campo deshabilitado.
3. Los e2e nuevos pasan: añadir sin tocar la cantidad suma exactamente 1 formato; un bloque a 0 no suma porte en ninguno de los dos lados; `SOL-2026-0006` se encuentra en la bandeja; `FANSA` lleva al catálogo en un clic; «Volver a la publicación» devuelve al lote como Central.
4. `npm run lint && npm test && npm run build && npm run e2e` en verde al cerrar la Fase 12, con ≥ 283 tests unitarios.
5. `grep -rEn "[0-9]+,[0-9]{2} ?€" app/src/pages app/src/ui` sigue sin devolver nada.

## Fuera de alcance

- La sección P2 de la auditoría: estética, jerarquía visual, movimiento y zonas de toque. Solo entra lo imprescindible para que los flujos nuevos no se rompan a 390 px ni en escritorio.
- Cámara real en el escáner, lectura de EAN y cualquier cambio en `vercel.json`.
- Regenerar la semilla o tocar `scripts/`.
- Vista de solo lectura del socio dentro de Central, edición de un porte ya confirmado, cargos excepcionales de porte, reversión de versiones y carga de «Disponible».
- Activar el guion desde «Ayuda de la demo» y ocultar la barra de demo en modo libre.
- Despliegue en Vercel, `git push` y cualquier URL pública: no forman parte de estas fases.
- Prueba con usuarios reales (punto 3 del orden de la auditoría).

## Decisiones (y por qué)

| Decisión | Por qué |
|---|---|
| La cantidad inicial, la condición de añadir y el texto del botón salen de `domain/cantidades.ts` | Una sola regla para ficha, cuadrícula, búsqueda y tabla. El fallo nació de repetir la misma coerción en dos componentes |
| El porte se decide con una única función, `estadoPorte(bloque)` | Central, socio, resumen, listas y modal de tramitación leen el mismo resultado. `porteBloque` y los totales derivan de ella |
| La confirmación de porte se guarda aparte (`porteConfirmado`) y no sobrescribe la condición congelada | Se conserva qué condición vio el socio y quién confirmó qué y cuándo |
| El desglose de la publicación se deriva de `lote.filas`, no de `VersionCatalogo.resumen` | El lote conserva sus filas tras publicar; así no cambia la forma de lo persistido |
| El área (Brico, Deco, Planta Viva) se deriva en `domain/areas.ts` a partir de `vertical` y de una lista `proveedoresDeco` en `escenario-demo.ts` | No se reescribe la semilla ni cambia su hash. `vertical` sigue sirviendo al generador de lotes |
| El inicio del socio se construye en la Fase 5 sobre una tabla `AREAS` con las dos áreas actuales; la Fase 9 la amplía a tres | Respeta el orden 1 → 2 → 3 sin rehacer la pantalla |
| El borrador del escáner vive en `EstadoDemo`, por garden | Aislamiento entre gardens y «Reiniciar demo» gratis; reutiliza `anadirAlCarrito` |
| Cada cambio de forma del estado sube `ESQUEMA_ESTADO` | El reinicio automático ya existe y está testeado (`demo.test.ts:35`) |
| La guía se reescribe al final, pero cada fase apunta sus cambios | Si se corta el tiempo, la demo funciona y la lista de diferencias con la guía está escrita |

### Cambios de modelo previstos

| Fase | Cambio | Versión |
|---|---|---|
| 2 | `LineaSolicitud.formatoTipo` | `ESQUEMA_ESTADO` 1 → 2 |
| 3 | `BloqueSolicitud.porteConfirmado`, `EventoSolicitud.tipo: 'porte'`, portes confirmados en el histórico | `ESQUEMA_ESTADO` 2 → 3, `VERSION_ESCENARIO` 2 → 3 |
| 8 | Se retira `EstadoDemo.vistaCarrito` | `ESQUEMA_ESTADO` 3 → 4 |
| 11 | `EstadoDemo.borradoresEscaner` | `ESQUEMA_ESTADO` 4 → 5 |

## Riesgos

| Riesgo | Mitigación |
|---|---|
| **Plazo:** 12 fases en día y medio | Orden por valor. Cada fase deja la demo enseñable. Línea de corte: la Fase 12 empieza como tarde el 10/12 a las 08:00; lo que no esté empezado de las Fases 10 y 11 se salta y se anota. La Fase 11 (escáner) es la primera candidata a caer |
| **Muchos e2e cambian de texto** y encarecen cada vuelta | Cada fase lista los specs y las líneas afectadas. Se conservan los `data-testid` existentes. En la puerta solo se ejecutan los specs afectados; el pase completo va en la Fase 12 |
| **Cuatro reinicios de estado** borran lo que haya en el navegador de la presentación | «Reiniciar demo» antes del ensayo final. Se anota en la guía |
| **El histórico cambia de importes** al confirmar portes en el escenario | Los tests derivan los totales del dominio. El hash del escenario fuerza el reinicio |
| **El buscador se vuelve lento** al incluir el nombre del proveedor en 4.738 artículos | Se mantiene la caché por artículo; el nombre del proveedor se normaliza una vez por búsqueda |
| **La vista previa pierde el origen al recargar** | El origen viaja en `location.state`, que el navegador conserva al recargar; lo cubre un e2e |
| **Móvil:** las pantallas nuevas desbordan a 390 px | Criterio `scrollWidth ≤ 390` y CTA dentro del viewport en cada fase de interfaz, con el patrón de `movil.spec.ts` |
| **Regla de negocio sin validar** (portes, cierre a cero, áreas) | Todo queda rotulado como condición de demo y listado en «Dudas y supuestos» para la reunión |

## Costes

**Ninguno.** Todo es local: sin APIs de pago, sin IA en bucle y sin dependencias nuevas. El despliegue en Vercel no forma parte de estas fases.

## Reglas comunes de ejecución

Quien ejecute una fase lee su fase y esta sección.

- **Puerta de cada fase:** dentro de `app/`, `npm run lint && npm test && npm run build`, más los e2e que la fase lista (`npm run e2e -- <archivo>.spec.ts`). Un commit `feat(<ámbito>): ...` en español. Sin `git push`.
- **Orden dentro de la fase:** dominio y sus tests → store → interfaz → e2e.
- **Capas:** `pages`/`ui` → `store` → `domain`. Ningún componente calcula totales, portes ni decide si se puede añadir: lo pide a `domain/`.
- **Sin excepciones:** nada de `if` por proveedor, artículo, garden o solicitud concreta. Cada fase dice con qué tres casos distintos se comprueba su regla.
- **Sin cifras escritas a mano:** los e2e calculan los importes desde la semilla con `e2e/ayudas.ts`. Las cifras literales de la auditoría solo viven en `auditoria-cifras.test.ts`.
- **`data-testid` que se conservan:** `subtotal`, `indicador-pedido`, `total-importes`, `numero-solicitud`, `cantidad-linea`, `linea-solicitud`, `bloque-proveedor`, `contador-solicitudes`, `contador-catalogos`, `recuento-altas`, `recuento-cambios`, `recuento-incidencias`, `barra-decision`, `resumen-publicacion`, `version-publicada`, `fila-publicada`, `panel-original`, `filtro-novedades`.
- **Estado persistido:** si cambia la forma de `EstadoDemo`, sube `ESQUEMA_ESTADO` y comprueba que `demo.test.ts` («persistir, cambiar ESQUEMA_ESTADO y rehidratar…») sigue pasando.
- **Guion vivo:** toda fase que toque una pantalla del recorrido ejecuta también `hilo-completo.spec.ts`.
- **Móvil:** toda fase de interfaz comprueba a 390 × 844 que `document.documentElement.scrollWidth <= 390` y que el CTA principal queda dentro del viewport.
- **Textos:** español de España, *sentence case*, importes con `formatEuros`, fechas con `formatFecha`.
- **Apuntes para la guía:** si la fase cambia un rótulo, una ruta o una cifra que cita `docs/guia-recorrido.md`, añade una línea en «Cambios pendientes para la guía», al final de este plan. La Fase 12 la consume.

## Fases

Calendario orientativo:
- **08/12 (tarde y noche):** Fases 1–3 → **el pedido cuadra**;
- **09/12 (mañana):** Fases 4–6;
- **09/12 (tarde):** Fases 7–9;
- **09/12 (noche) y 10/12 (primera hora):** Fases 10–11;
- **10/12, 08:00–11:00:** Fase 12 y margen.

### Fase 1 — Cantidad: lo que se ve es lo que se añade  [x]
- Objetivo: que ficha, cuadrícula, búsqueda y tabla compartan una sola regla de cantidad y nunca añadan algo distinto de lo que muestran.
- Tareas de dominio:
  - `domain/cantidades.ts`: añadir `cantidadInicial(p)` (1 si `maxFormatos(p) >= 1`, 0 si no), `puedeAnadir(formatos, p)` (entero entre 1 y `maxFormatos(p)`) y `textoAnadir(formatos, p)` → «Añadir 1 caja · 181,10 €»; con 0, «Elige una cantidad»; sin disponible, «Sin disponible».
  - `domain/carrito.ts:12` `anadirAlCarrito`: con menos de 1 formato devuelve el carrito intacto y el aviso «Elige una cantidad».
- Tareas de interfaz:
  - `pages/socio/Ficha.tsx:42` estado inicial `cantidadInicial(p)`; `:63-70` quitar `formatos > 0 ? formatos : 1` y volver a `cantidadInicial(p)` tras añadir; `:163-173` botón con `disabled={!puedeAnadir(...)}` y `textoAnadir`.
  - `ui/TarjetaProducto.tsx:34-41` y `:76-87`: igual que la ficha.
  - Nuevo `ui/useCantidades.ts` que sustituye al `fijar` duplicado de `pages/socio/CatalogoProveedor.tsx:57,78-83` y `pages/socio/Busqueda.tsx:34,56-61`. Guarda el 0 explícito. La tarjeta lee `cantidades[id] ?? cantidadInicial(p)` (`CatalogoProveedor.tsx:241`, `Busqueda.tsx:129`); la tabla sigue leyendo `?? 0` (fila sin tocar = sin seleccionar).
  - `ui/TablaPedidoRapido.tsx:122-125`: la columna de precio usa `<Precio producto={p} compacto />` (precio por formato y, debajo, por unidad), como la tarjeta.
  - `ui/FilaLinea.tsx:66`: «/ formato» pasa a `textoPrecioFormato`.
- Sin excepciones: se comprueba con caja de 10 («Bol Arrozal 32 cm.»), unidad con tope 2 («Acer campestre 10L 150/175») y un artículo sin disponible (fixture con `maxFormatos` 0).
- Tests unitarios: `domain/cantidades.test.ts`, `domain/carrito.test.ts` (0 no añade) y nuevo `ui/anadir.test.tsx` (ficha y tarjeta). Nuevo `domain/auditoria-cifras.test.ts` con la semilla real: precios de «Bol Arrozal» en v1 y tras publicar el lote aceptado, y totales de 2 cajas.
- e2e que cambian: `e2e/ayudas.ts:70-71` (nombre del botón), `socio-descubrir.spec.ts:35-50`, `sin-red.spec.ts`, `csp.spec.ts` y `hilo-completo.spec.ts` si pulsan «Añadir al pedido».
- Archivos previstos: `app/src/domain/{cantidades,carrito,auditoria-cifras.test}.ts`, `app/src/ui/{TarjetaProducto,TablaPedidoRapido,FilaLinea,useCantidades}.ts(x)`, `app/src/ui/anadir.test.tsx`, `app/src/pages/socio/{Ficha,CatalogoProveedor,Busqueda}.tsx`, `app/e2e/{ayudas.ts,socio-descubrir.spec.ts}`.
- Criterios de aceptación:
  - e2e: al abrir la ficha de «Bol Arrozal 32 cm.» sin tocar nada, el campo marca 1, `subtotal` muestra el precio de 1 caja y el botón dice «Añadir 1 caja · <mismo importe>». Al pulsarlo, `indicador-pedido` es «1 línea · <mismo importe>».
  - e2e: con el campo a 0, el botón está deshabilitado, dice «Elige una cantidad» y el indicador no cambia.
  - e2e: con 2 cajas, campo, subtotal y botón muestran el mismo importe, igual a `formatEuros(totalLinea(...))` calculado en el test.
  - e2e: en la cuadrícula de `/socio/proveedor/fansa-deroma`, «Añadir» sobre una tarjeta sin tocar suma exactamente 1 formato. Lo mismo en `/socio/buscar?q=arrozal`.
  - e2e: en «Acer campestre 10L 150/175» el botón dice «Añadir 1 unidad · …» y el «+» se desactiva en 2.
  - Test: un artículo sin disponible deja el botón deshabilitado con «Sin disponible».
  - `npm test -- auditoria-cifras`: 17580 céntimos por caja en v1, 18110 tras publicar, 36220 por 2 cajas y 40720 con porte.
  - A 390 px, `/socio/producto/:id` no desborda y el botón queda dentro del viewport.
- Interfaz: sí. Entradas externas: no.
- Revisiones: revisor + qa-visual.
- Desviaciones (implementación): `useCantidades` expone también `olvidar`; en cuadrícula y búsqueda la tarjeta no guarda su cantidad inicial (si vuelve a 1 se borra la entrada), para que solo cuente como «seleccionada» en la tabla la que se ha tocado. Tras añadir, la tarjeta y la ficha vuelven a `cantidadInicial(p)` (1), no a 0. Las cifras de `auditoria-cifras.test.ts` de esta fase son las de la Fase 1 y el artículo agotado; las de las Fases 2 y 7 se añaden en su fase. «Añadir al pedido» sigue como rótulo solo cuando `hecho` es «Añadido al pedido».
- Desviaciones (segunda vuelta, hallazgos de revisión): (1) el tope descuenta lo que ya hay en el pedido: `restoAnadible(p, enPedido)` y `motivoSinCantidad` en `domain/cantidades.ts`; `cantidadInicial`, `puedeAnadir` y `textoAnadir` reciben `enPedido`. Con el resto a 0 el botón dice «Ya tienes el máximo en tu pedido» (y «Sin disponible» si el artículo no tiene disponible). (2) `anadirAlCarrito` devuelve `anadidos` (lo que entró de verdad), el store también; «Añadido al pedido» solo sale si `anadidos > 0` y, si entró menos de lo pedido, el aviso lo dice (`avisoRecorte`). (3) `CampoCantidad` recibe `enPedido`: su tope es el resto y, con resto 0, el campo y los botones quedan deshabilitados con el motivo a la vista; vale igual en ficha, cuadrícula, búsqueda y tabla (la casilla de la fila también). (4) Ficha por debajo de 1.024 px: la columna de compra va antes que la foto (`max-lg:order-first`) y el bloque formato/disponible pasa a dos columnas, así el botón queda en la primera pantalla a 390 px (antes, bajo el pliegue); decisión de diseño revertible con quitar esa clase. (5) Tests de ficha en `ui/anadir.test.tsx`.

### Fase 2 — Un proveedor sin mercancía servida no aporta porte  [x]
- Objetivo: que un bloque con todas sus líneas a 0 deje de sumar porte y condiciones, sin perder la línea anulada ni su motivo.
- Tareas de dominio:
  - `domain/tipos.ts:55-69`: añadir `LineaSolicitud.formatoTipo`. `domain/solicitudes.ts:83-101` lo congela al crear. `domain/cantidades.ts:80`: `nombreFormato` delega en un `nombreFormatoTipo(tipo, n)` reutilizable. `ESQUEMA_ESTADO` 1 → 2.
  - `domain/solicitudes.ts`: nuevo `bloqueSinMercancia(b)` (todas las líneas con `formatosActuales === 0`) y `estadoPorte(b)` → `no_aplica` | `pendiente` | `gratis` | `importe`. `porteBloque` (`:23`) deriva de `estadoPorte` (`no_aplica` → 0). `pedidoMinimoAplicable` (`:42`) devuelve `null` también sin mercancía. `portesPendientesSolicitud` (`:30`) no cuenta ese bloque.
  - Nuevo `dejariaBloqueSinMercancia(s, productoId)` para avisar antes de guardar el ajuste.
- Tareas de interfaz:
  - `ui/BloqueProveedor.tsx:74-109` `CondicionesBloque`: recibe el `estadoPorte` y, sin mercancía, muestra «Sin mercancía servida: este proveedor no suma porte ni pedido mínimo a la solicitud.»
  - `ui/FilaLinea.tsx:49,69-87`: con 0 formatos tras un ajuste, «Línea no servida · 1 → 0 cajas» y el motivo.
  - `pages/central/DetalleSolicitudCentral.tsx:155-171,193` y `pages/socio/DetalleSolicitud.tsx:148-164,180`: pasan el estado de porte y cambian la insignia «Ajustada» por «No servida» cuando la línea queda a 0.
  - `ui/AjusteLineaModal.tsx:107-110`: si el ajuste deja al proveedor sin mercancía, la confirmación añade «{proveedor} se queda sin mercancía servida: su porte y su pedido mínimo dejan de contar.»
- Sin excepciones: se comprueba con (1) proveedor de porte conocido a 0 (FANSA), (2) proveedor de porte pendiente a 0 (deja de contar como pendiente) y (3) bloque de dos líneas con una a 0 (el porte se mantiene). Se fija además el caso existente de `gratisDesde`: al bajar del umbral el porte reaparece.
- Tests unitarios: `domain/solicitudes.test.ts` (los cuatro casos), `domain/auditoria-cifras.test.ts` (cesta mixta: con FANSA a 0 el total es 4800), `ui/solicitud.test.tsx:21-44`, `ui/ui.test.tsx:72-73`, `domain/estado-inicial.test.ts`.
- e2e que cambian: `e2e/ayudas.ts:48-62` y su duplicado `socio-pedido.spec.ts:23-38` (`totalEsperado` no suma porte de un proveedor con todas las líneas a 0); nuevo caso en `central-tramitacion.spec.ts`; revisar `coherencia.spec.ts:10-37`.
- Archivos previstos: `app/src/domain/{tipos,cantidades,solicitudes,estado-inicial}.ts`, `app/src/ui/{BloqueProveedor,FilaLinea,AjusteLineaModal}.tsx`, `app/src/pages/central/DetalleSolicitudCentral.tsx`, `app/src/pages/socio/DetalleSolicitud.tsx`, tests y e2e citados.
- Criterios de aceptación:
  - e2e: Berroa envía 1 caja de «Bol Arrozal» y 2 «Acer campestre». Central pasa a revisión y deja FANSA a 0 con motivo. `total-importes` en Central muestra **48,00 €** (calculado en el test) y el bloque FANSA dice «Sin mercancía servida».
  - e2e: Berroa abre esa solicitud y ve el mismo total, «Línea no servida · 1 → 0 cajas» y el motivo.
  - e2e: la línea de tiempo conserva el evento de ajuste con el motivo.
  - Test: con FANSA a 0 y COPLANT servido, `resumenSolicitud` da `portes: 0` y `portesPendientes: 1`.
  - Test: un bloque de dos líneas con una a 0 conserva su porte.
  - `npm test -- demo` pasa (reinicio por cambio de esquema).
  - A 390 px, `/central/solicitudes/:id` y `/socio/solicitudes/:id` no desbordan.
- Interfaz: sí. Entradas externas: no.
- Revisiones: revisor + qa-visual.
- Desviaciones (implementación): (1) arrastres de la Fase 1 cerrados antes de empezar: `ajustarCantidadCampo` y `campoBloqueado` en `domain/cantidades.ts` (el recorte con `enPedido` y su texto salen del componente); `CampoCantidad` ya no bloquea nunca la reducción de una cantidad existente (el «–» solo se desactiva en el mínimo, el «+» en el tope, y el campo solo si no hay nada que reducir ni que añadir); `anadidos` con `Math.max(0, …)`; «N líneas añadidas» de `CatalogoProveedor` cuenta solo las líneas en las que entró algo. (2) `AjusteLineaModal` recibe `solicitud` (para `dejariaBloqueSinMercancia` y el nombre del proveedor). (3) `BloqueProveedor`/`CondicionesBloque` reciben `estadoPorte` opcional (las pantallas del carrito no lo pasan: no tienen bloques sin mercancía). (4) `FilaLinea` recibe `formatoTipo`; `textoLineaNoServida` y `nombreFormatoTipo` viven en `cantidades.ts`; `lineaNoServida(l)` en `solicitudes.ts`. (5) `faltaParaMinimoBloque` también da 0 sin mercancía. (6) `ESQUEMA_ESTADO` 1 → 2. (7) El «93,00 € → 48,00 €» de la auditoría no se puede reproducir en un test (el 93 era el resultado de la regla antigua): `auditoria-cifras.test.ts` fija solo el 48,00 € nuevo. (8) `totalEsperado` (`e2e/ayudas.ts` y su duplicado en `socio-pedido.spec.ts`) no suma porte si el proveedor no tiene ninguna línea con formatos > 0.

### Fase 3 — Porte pendiente: confirmar, tramitar con resumen e importe parcial  [x]
- Objetivo: que Central pueda confirmar un porte y que, si tramita sin hacerlo, ambos lados lean «Tramitada · porte de {proveedor} pendiente» e «Importe parcial sin IVA».
- Tareas de dominio:
  - `domain/tipos.ts:73-86`: `BloqueSolicitud.porteConfirmado: { importe: Cent; por: string; el: string } | null` y `EventoSolicitud.tipo` con `'porte'`. `ESQUEMA_ESTADO` 2 → 3.
  - `domain/solicitudes.ts`: `confirmarPorte(s, { proveedorId, importe, el, por })`. Solo en `en_revision` o `tramitada`, sobre un bloque con `estadoPorte` `pendiente`, con importe entero ≥ 0 en céntimos. Añade el evento «Porte de {proveedor} confirmado: {importe}». `estadoPorte` gana el origen `confirmado`.
  - `domain/solicitudes.ts`: `proveedoresConPortePendiente(s)`, `textoEstadoSolicitud(s)` («Tramitada · porte de COPLANT pendiente»; con dos o más, «· 2 portes pendientes») y `resumenTramitacion(s)` (líneas, ajustadas, no servidas, portes pendientes e importes).
  - `domain/carrito.ts:143-155`: `ResumenImportes` gana `proveedoresPortePendiente: string[]`; lo rellenan `resumenCarrito` y `resumenSolicitud` (`solicitudes.ts:46`).
  - `data/escenario-demo.ts`: `PlantillaSolicitud.portesConfirmados` y una tabla `porteConfirmadoDemo` (FISKARS - GERBER 25, COPLANT 35). SOL-2026-0001 y 0002 lo confirman; 0005 queda pendiente. `VERSION_ESCENARIO` 2 → 3. `domain/estado-inicial.ts:88-95` aplica `confirmarPorte`.
  - `store/demo.ts`: acción `confirmarPorteSolicitud(id, proveedorId, importe)`, solo Central.
- Tareas de interfaz:
  - Nuevo `ui/ConfirmarPorteModal.tsx`: campo de importe en euros con validación estricta (`^\d+(,\d{1,2})?$`), conversión a céntimos con un `importeDesdeTexto` nuevo en `domain/dinero.ts` y confirmación. Se abre desde «Confirmar porte» en el pie del bloque (`pages/central/DetalleSolicitudCentral.tsx:155-171`).
  - Nuevo `ui/ConfirmarTramitacionModal.tsx`: «Marcar como Tramitada» (`DetalleSolicitudCentral.tsx:78-86,105-109`) abre el resumen de `resumenTramitacion` con «Seguir revisando» y «Tramitar solicitud». «Pasar a En revisión» no pide confirmación.
  - `ui/ResumenImportes.tsx:27-37`: nombra al proveedor de cada porte pendiente y rotula `Total sin IVA` o `Importe parcial sin IVA`.
  - Nuevo `ui/EstadoSolicitud.tsx` (insignia + texto de `textoEstadoSolicitud`) en `DetalleSolicitudCentral.tsx:95`, `DetalleSolicitud.tsx:108`, `pages/central/Solicitudes.tsx:122-129`, `pages/socio/Solicitudes.tsx:97,107`, `pages/socio/Inicio.tsx:155-156` y `pages/central/Inicio.tsx:120-121`. Sustituye a «portes por confirmar».
  - `ui/LineaTiempo.tsx:11-22`: evento `porte` («Porte confirmado»). `ui/BloqueProveedor.tsx`: «Porte confirmado por Central: {importe}».
- Sin excepciones: se comprueba con (1) confirmar en revisión, (2) tramitar con el porte pendiente y confirmarlo después, y (3) solicitud con dos portes pendientes y uno confirmado (sigue parcial, con 1).
- Tests unitarios: `domain/solicitudes.test.ts`, `domain/carrito.test.ts:89-90`, `ui/solicitud.test.tsx:12-20,45`, `store/demo.test.ts`, `domain/estado-inicial.test.ts`, `data/escenario-real.test.ts`, `domain/selectores.test.ts`.
- e2e que cambian: `central-tramitacion.spec.ts:62-127,140-161` y `hilo-completo.spec.ts:129-130` (confirmar el modal); `socio-pedido.spec.ts:44-77,172-181`; `coherencia.spec.ts`; nuevo caso de porte pendiente en `central-tramitacion.spec.ts`.
- Archivos previstos: `app/src/domain/{tipos,solicitudes,carrito,estado-inicial}.ts`, `app/src/data/escenario-demo.ts`, `app/src/store/demo.ts`, `app/src/ui/{ConfirmarPorteModal,ConfirmarTramitacionModal,EstadoSolicitud,ResumenImportes,LineaTiempo,BloqueProveedor}.tsx`, las seis páginas citadas, tests y e2e.
- Criterios de aceptación:
  - e2e: con la cesta mixta de la Fase 2 y FANSA a 0, «Marcar como Tramitada» abre un resumen que lista 1 línea no servida, «Porte de COPLANT pendiente» e «Importe parcial sin IVA» de 48,00 €. No tramita hasta pulsar «Tramitar solicitud».
  - e2e: tras tramitar, Central y Berroa leen «Tramitada · porte de COPLANT pendiente» en la lista y en el detalle, y el importe va rotulado «Importe parcial sin IVA».
  - e2e: Central confirma 35,00 € de porte. En ambos lados desaparece el rótulo de pendiente, el importe pasa a «Total sin IVA» y vale mercancía + 35,00 €. La línea de tiempo añade «Porte confirmado».
  - e2e: una solicitud «Recibida» no ofrece «Confirmar porte».
  - e2e: tras «Reiniciar demo», SOL-2026-0001 y 0002 salen como «Tramitada» sin rótulo y 0005 como «Tramitada · porte de COPLANT pendiente».
  - Test: `confirmarPorte` lanza error con importe negativo, con decimales de céntimo, sobre un bloque sin mercancía y sobre un porte ya confirmado.
  - Test: una sesión de socio no puede ejecutar `confirmarPorteSolicitud`.
  - A 390 px, los dos modales no desbordan y su botón principal queda visible.
- Interfaz: sí. Entradas externas: sí (importe tecleado).
- Revisiones: revisor + seguridad (entrada de importe y permiso por rol) + qa-visual.
- Desviaciones (implementación): (1) arrastres de la Fase 2 cerrados antes de empezar: `FilaLinea` ya no recalcula «no servida», recibe `noServida` (de `lineaNoServida`, única definición, que ahora acepta `Pick<LineaSolicitud, 'formatosActuales' | 'ajuste'>`); `CatalogoProveedor` pinta con tono `aviso` y sin check el «No se ha añadido ninguna línea» (test nuevo `pages/socio/CatalogoProveedor.test.tsx`); el modal de ajuste usa `nombreFormatoTipo(linea.formatoTipo, n)` para «1 caja / 2 cajas» (también en «actual»). (2) `importeDesdeTexto` y `IMPORTE_MAXIMO_CENT` (10.000,00 €) viven en `domain/dinero.ts`; la regex es literal (nunca se construye con la entrada) y la conversión es entera. `confirmarPorte` valida de nuevo (entero seguro, ≥ 0, ≤ máximo). (3) `puedeConfirmarPorte(s, proveedorId)` es la regla única (no recibida y `estadoPorte` `pendiente`); la usan `confirmarPorte` y el botón. (4) `ResumenImportes` (dominio) gana `proveedoresPortePendiente`; `etiquetaTotal` y `textoPortesPendientes` viven en `domain/carrito.ts`; `etiquetaEstado`, `textoPortePendiente`, `textoEstadoSolicitud` y `resumenTramitacion` en `domain/solicitudes.ts`. (5) El rótulo «Total» pasa a `Total sin IVA` / `Importe parcial sin IVA` (ya no hay «sin IVA» aparte); en las listas, «importe parcial» (Central) e «importe parcial sin IVA» (socio) sustituyen a «portes por confirmar». (6) `ui/EstadoSolicitud.tsx` pinta la insignia de siempre y, al lado, «· porte de X pendiente» (`data-testid="estado-solicitud"`); en Central y socio, lista, detalle e inicio. (7) `BloqueProveedor` recibe `porteConfirmado` y `accionPorte`. (8) Escenario: `porteConfirmadoDemo` (FISKARS - GERBER 25, COPLANT 35) y `portesConfirmados` en 0001 y 0002; `ESQUEMA_ESTADO` 2 → 3 y `VERSION_ESCENARIO` 2 → 3. SOL-2026-0002 pasa a tener 6 eventos (el porte confirmado antes de tramitar). (9) Los e2e tramitan con el helper `tramitar` (`e2e/ayudas.ts`), que confirma el resumen. (10) El resumen de tramitación pone el foco en «Seguir revisando» (no en la acción destructiva).
- Desviaciones (vuelta de correcciones): (B1) la chapa de la cabecera de Central sale de `chapaCierreSolicitud` (dominio): «Solicitud cerrada» solo tramitada y sin portes pendientes; con pendientes, «Tramitada · falta confirmar el porte» (o «faltan por confirmar los portes») en tono aviso. No hay otro texto de «cerrada» en `src`. (M1, anterior a la fase) el ajuste de Central pasa a regla de dominio: `cantidadAjusteDesdeTexto` (solo dígitos, 0 ≤ n ≤ lo solicitado, el vacío no es 0) y `ajustarLinea` lanza «No puede superar lo solicitado por el socio: N formato»; `AjusteLineaModal` sustituye `CampoCantidad` por un campo propio con el error junto al campo (sin botones +/−; Central ajusta a la baja) y el foco inicial en él. (1) El acuse del socio usa `etiquetaTotal` y `textoPortesPendientes`. (2) Nuevo `ui/ImporteSolicitud.tsx` en las listas e inicios de Central y socio. (3) `partesEstadoSolicitud` es la única fuente; `textoEstadoSolicitud` la compone. (4) El componente se renombra `EstadoYPorte` (sin alias). (5) `descripcionPortesPendientes` (minúscula) y `textoPortesPendientes` la capitaliza. (6) `mostrarAvisoDisponible`: el aviso de vivero solo sin tramitar y con la línea servida. (7) «1 de 1 línea servida». (8) `Modal` devuelve el foco al `h1` de la página si el botón de origen ya no existe (los `h1` de `Cabecera` llevan `tabIndex=-1`). (9) El texto de ayuda y el error de importe dicen «sin puntos de miles». Cambios de rótulo para la guía: el campo de cantidad del ajuste ya no tiene botones +/−.

### Fase 4 — El buscador del socio encuentra proveedores  [x]
- Objetivo: que escribir un proveedor lleve a su catálogo en un paso y que el campo prometa solo lo que busca.
- Tareas de dominio (`domain/busqueda.ts`):
  - Términos = secuencias alfanuméricas tras `normalizarTexto` («FANSA - DEROMA» → `fansa`, `deroma`).
  - Nuevo `buscarProveedores(consulta, proveedores, filtros)`: proveedores con catálogo cuyo nombre contiene todos los términos; con menos de 2 caracteres, ninguno.
  - `buscar` (`:36-66`): el texto buscable de un artículo incluye el nombre de su proveedor («coplant acer»). La coincidencia exacta de referencia sigue usando la consulta completa.
- Tareas de interfaz:
  - `layout/BuscadorGlobal.tsx:34-182`: extraer `BuscadorCatalogo` (prop `variante: 'cabecera' | 'pagina'`). Sugerencias en dos grupos, «Proveedores» (enlace a `/socio/proveedor/:id`) y «Artículos», navegables con teclado en ese orden. Etiqueta y `placeholder` coinciden: «Producto, referencia, EAN o proveedor» (`:117-118`).
  - `pages/socio/Busqueda.tsx:63-120`: sección «Proveedores» sobre los artículos; descripción (`:68`) con proveedor; vacío «No hay resultados para “{consulta}” en {ámbito}.» con «Buscar en todo el catálogo» si hay ámbito.
- Sin excepciones: se comprueba con «FANSA - DEROMA», «fiskars» y «coplant acer». Se fija que una referencia con guiones (`COPLANT-INT-04A038FC19313506`) y una numérica (`013870`) siguen saliendo primero como coincidencia exacta.
- Tests unitarios: `domain/busqueda.test.ts`, `layout/layout.test.tsx` (buscador).
- e2e que cambian: `socio-descubrir.spec.ts:35-50,77-84` y `coherencia.spec.ts:39` (el número de opciones cambia cuando la consulta casa con un proveedor); nuevo caso de proveedor.
- Archivos previstos: `app/src/domain/busqueda.ts`, `app/src/layout/{BuscadorGlobal,BuscadorCatalogo}.tsx`, `app/src/pages/socio/Busqueda.tsx`, tests y e2e.
- Criterios de aceptación:
  - e2e: escribir `FANSA` en el buscador muestra la opción de proveedor «FANSA - DEROMA»; un clic lleva a `/socio/proveedor/fansa-deroma`.
  - e2e: `/socio/buscar?q=FANSA - DEROMA` muestra el proveedor y más de 0 resultados.
  - e2e: `zzzz-sin-resultados` muestra el vacío con el término.
  - Test: `buscar('coplant acer')` solo devuelve artículos de COPLANT con «acer».
  - Test: `buscar('013870')` devuelve «Bol Arrozal 32 cm.» en primer lugar.
  - El desplegable de sugerencias no desborda a 390 px.
- Interfaz: sí. Entradas externas: no (texto de búsqueda contra datos locales, sin expresiones regulares construidas con la entrada).
- Revisiones: revisor + qa-visual.
- Desviaciones (implementación): (1) Arrastres de la Fase 3 cerrados antes: `lineaAjustada` (dominio, cantidad actual ≠ solicitada) es la única regla y la usan `lineasAjustadas`, el resumen y las insignias de Central y socio; el diálogo «Ajustar línea» recupera «−»/«+» (desactivados en 0 y en lo solicitado; con entrada no válida parten de la cantidad actual), Intro guarda (formulario, mismas validaciones y segunda confirmación del 0), campo, botones, pie y X del modal a 44 px, `data-autofoco` solo con el campo habilitado (y `Modal` ignora los deshabilitados), sin mensaje duplicado de cantidad no válida y «Reiniciar demo» abre con el foco en «Cancelar». (2) `buscar` y `buscarProveedores` usan `terminosBusqueda` (alfanuméricos, sin expresiones construidas con la entrada) y la consulta se acota a `MAX_CONSULTA` (80); una consulta sin letras ni cifras no devuelve nada. (3) `BuscadorCatalogo` vive en `layout/BuscadorCatalogo.tsx`; `BuscadorGlobal` solo elige entre el de Central (deshabilitado) y el del socio. Grupos «Proveedores» (máx. 3) y «Artículos» (máx. 6) como `role="group"` dentro del `listbox`; Esc cierra sin borrar el texto y ↓ lo reabre. (4) Etiqueta y marcador de la cabecera: «Producto, referencia, EAN o proveedor» también en móvil. (5) El vacío de `Busqueda` titula «No hay resultados para “q” en {ámbito}.» y, con filtros, ofrece «Buscar en todo el catálogo» (sustituye al «Quitar filtros» de ese bloque; el de la barra se mantiene). El de «Sin resultados» se sustituyó también en el e2e.

### Fase 5 — Acceso directo e inicio del socio con un solo buscador  [x]
- Objetivo: que desde la primera pantalla un socio empiece a buscar o elija área sin leer nada más.
- Tareas de dominio:
  - Nuevo `domain/areas.ts`: tabla `AREAS` (id, nombre, ruta, verbo) y `areaDeProveedor(p)`. En esta fase tiene las dos áreas actuales («Brico/Deco · Ver catálogos», «Planta Viva · Ver disponibles»).
  - `data/escenario-demo.ts:31-35`: cada usuario lleva su `etiqueta` corta («Central», «Berroa», «Cornellà»), que hoy está en `layout/BarraDemo.tsx:13-24`.
- Tareas de interfaz:
  - `pages/acceso/Acceso.tsx:173-199`: la lista con «Rellenar» pasa a tres botones «Entrar como Central / Berroa / Cornellà» que llaman a `acceder(u)`, con el correo de cada uno visible. El formulario (`:114-151`) se queda.
  - `pages/socio/Inicio.tsx` según el boceto de `04-propuestas-de-pantalla.md`: título «Catálogo de compras», etiqueta persistente, `<BuscadorCatalogo variante="pagina" />` con selector «Todo el catálogo», filas de acceso desde `AREAS`, «Pedido en curso · Retomar pedido» solo con líneas, «Mis solicitudes» como lista breve (número y estado) con «Ver todas», y «Destacados de la tarifa» al final. Se retiran el bloque verde (`:59-103`), el saludo, los recuentos por área y la tarjeta de pedido vacío (`:165-187`). Vacío de solicitudes: «Tus solicitudes aparecerán aquí al enviarlas.»
  - `layout/Shell.tsx:103-105`: en `/socio` no se pinta el buscador de cabecera; en el resto de rutas, sí.
- Tests unitarios: `layout/layout.test.tsx:31-39,106-148` (acceso e inicio), nuevo `domain/areas.test.ts`.
- e2e que cambian: `humo.spec.ts:4-13`, `socio-descubrir.spec.ts:86-95` (los recuentos ya no están en el inicio: se comparan directorio y búsqueda), `movil.spec.ts:65-82`, `central-tramitacion.spec.ts:163-184`.
- Archivos previstos: `app/src/domain/areas.ts`, `app/src/data/escenario-demo.ts`, `app/src/pages/acceso/Acceso.tsx`, `app/src/pages/socio/Inicio.tsx`, `app/src/layout/{Shell,BarraDemo}.tsx`, tests y e2e.
- Criterios de aceptación:
  - e2e: en `/acceso`, «Entrar como Berroa» lleva a `/socio` sin teclear; «Entrar como Central», a `/central`. El formulario sigue funcionando con el correo.
  - e2e: en `/socio`, `getByRole('search')` devuelve exactamente 1 elemento; en `/socio/pedido` también.
  - e2e a 390 × 844 con el guion plegado: el campo de búsqueda y los enlaces de área tienen su borde inferior por encima de 844 px sin hacer scroll.
  - e2e: con el pedido vacío no aparece «Retomar pedido»; tras añadir una línea aparece con «1 línea · <importe> de mercancía, sin IVA ni portes».
  - e2e: Cornellà no ve en su inicio ninguna solicitud de Berroa.
  - `/socio` no desborda a 390 px.
- Interfaz: sí. Entradas externas: no.
- Revisiones: revisor + seguridad (acceso y aislamiento entre gardens) + qa-visual.
- Desviaciones (implementación): (1) `domain/areas.ts` con `AREAS` (Brico/Deco, Planta Viva) y `areaDeProveedor`; `UsuarioDemo.etiqueta` en el escenario (la usa también el selector de `BarraDemo`). (2) `/acceso`: los tres «Entrar como Berroa / Cornellà / Central» sustituyen a «Rellenar» (llaman a `acceder`, con cargo y correo visibles); el formulario se queda. (3) `BuscadorCatalogo variante="pagina"`: etiqueta visible, selector de ámbito («Todo el catálogo» + áreas, que filtra sugerencias y pasa `ambito` a la búsqueda) y botón «Buscar». El desplegable sale bajo la fila del selector. (4) `Inicio`: «Catálogo de compras», buscador, filas de `AREAS`, «Pedido en curso · Retomar pedido» solo con líneas, «Mis solicitudes» (número y estado, «Ver todas» solo si hay) y «Destacados de la tarifa». Sin saludo, recuentos ni tarjeta de pedido vacío. (5) `Shell` no pinta el buscador de cabecera en `/socio` exacto. (6) El e2e de «cifras del inicio» pasa a comparar los directorios con la búsqueda sin término.

### Fase 6 — Central: dos listas de trabajo y un filtro que encuentra la solicitud  [x]
- Objetivo: que Central vea al entrar qué solicitudes y qué tarifas esperan, y pueda localizar una solicitud por su número.
- Tareas de dominio (`domain/selectores.ts`):
  - `FiltroCentral` (`:26-29`) gana `texto` y el estado `pendientes` (recibida o en revisión). `solicitudesCentral` (`:32`) filtra por número, garden y proveedor, sin tildes ni mayúsculas y con coincidencia parcial.
  - Nuevo `tarifasPorRevisar(estado, proveedores)`: lotes en curso con proveedor, estado e incidencias pendientes.
- Tareas de interfaz:
  - `layout/BuscadorGlobal.tsx:17-30` y `layout/Shell.tsx:103-105`: Central se queda sin campo en la cabecera.
  - `pages/central/Solicitudes.tsx:18-85`: campo «Buscar por número, garden o proveedor» (`?q=`) y filtro «Por tramitar».
  - `pages/central/Inicio.tsx`: dos listas, «Solicitudes por tramitar» (el conteo abre `/central/solicitudes?estado=pendientes`) y «Tarifas por revisar» (filas a `/central/lotes/:id`; vacío con «Nueva carga»). Se retiran el bloque de saludo (`:22-34`), las tres cajas por estado (`:53-66`) y «Últimas solicitudes» (`:102-128`). Se conservan `contador-solicitudes`, `contador-catalogos` y el enlace «Abrir la bandeja».
  - `pages/central/Catalogos.tsx:45-61`: se retira la banda de cifras; «Nueva carga» se queda en la cabecera.
  - `pages/central/DetalleSolicitudCentral.tsx:102-104`: «Solicitudes» vuelve a la bandeja con los filtros con los que se llegó.
- Sin excepciones: el filtro se comprueba con número completo (`SOL-2026-0006`), parcial (`0006`), garden («berroa») y proveedor («coplant»), solo y combinado con estado.
- Tests unitarios: `domain/selectores.test.ts`, `layout/layout.test.tsx:40-48`.
- e2e que cambian: `central-tramitacion.spec.ts:19-60,186-219` (dejan de existir `contador-recibidas`, `-revision` y `-tramitadas`), `hilo-completo.spec.ts:42,125`, `central-tarifas.spec.ts:21,96-112,202,297`, `humo.spec.ts:22-27`, `movil.spec.ts`.
- Archivos previstos: `app/src/domain/selectores.ts`, `app/src/layout/{BuscadorGlobal,Shell}.tsx`, `app/src/pages/central/{Inicio,Solicitudes,Catalogos,DetalleSolicitudCentral}.tsx`, tests y e2e.
- Criterios de aceptación:
  - e2e: Berroa envía una solicitud; en `/central/solicitudes`, escribir su número (`SOL-2026-0006` partiendo del reinicio) deja 1 fila y abrirla lleva a su detalle.
  - e2e: `/central` no contiene ningún `input:disabled`.
  - e2e: el conteo de «Solicitudes por tramitar» coincide con `contador-solicitudes` y con las filas de la bandeja filtrada por «Por tramitar».
  - e2e: con una carga en curso, «Tarifas por revisar» muestra 1 fila que abre su lote; sin cargas, el vacío ofrece «Nueva carga».
  - e2e: volver desde el detalle conserva `?estado=` y `?q=`.
  - `/central` y `/central/solicitudes` no desbordan a 390 px.
- Interfaz: sí. Entradas externas: no.
- Revisiones: revisor + qa-visual.
- Desviaciones (implementación): (1) `FiltroCentral` gana `texto` y `estado: 'pendientes'`; el texto se parte con `terminosBusqueda` (alfanuméricos, sin tildes ni mayúsculas, tope `MAX_CONSULTA`) y todos los términos deben aparecer en «número + garden + proveedores» de la solicitud. (2) `BuscadorGlobal.tsx` se elimina: `Shell` pinta `BuscadorCatalogo variante="cabecera"` solo para el socio fuera del inicio y Central no tiene campo. (3) `tarifasPorRevisar` devuelve `{ lote, proveedorNombre, incidenciasPendientes }`; usa `recuentosLote().incidenciasPendientes` (añadido en la Fase 7). (4) El inicio de Central: `contador-solicitudes` pasa a ser el enlace del conteo (abre `?estado=pendientes`) y `contador-catalogos` es el de «Tarifas por revisar»; «Nueva carga» y «Abrir catálogos» están siempre en esa tarjeta (con vacío el texto invita a subir un documento, sin botón dentro del vacío). Desaparecen `contador-recibidas`, `-revision`, `-tramitadas` y `catalogos-en-curso` (banda de `Catalogos`). (5) «Volver» desde el detalle usa `location.state.desde` (la cadena de consulta de la bandeja, saneada a `estado`, `garden`, `q`) en lugar de un parámetro en la URL: sobrevive a recargar. (6) El campo de la bandeja se llama «Buscar por número, garden o proveedor» y obliga a `getByLabel(/^Garden/)` en el e2e del filtro de garden. (7) Arrastres del bloque anterior cerrados aquí: `BarraDemo` cabe a 375 y 360 px (huecos más pequeños y el texto «Reiniciar» solo desde 380 px; el icono lleva `aria-label`), con dos e2e nuevos en `movil.spec.ts`; `Shell` usa `matchPath({ path: '/socio', end: true })` (cubre `/socio/`); el e2e de aislamiento Cornellà/Berroa exige solicitudes propias en ambos lados.

### Fase 7 — Revisión de tarifas por incidencias, publicación explicada y vuelta de la vista previa  [x]
- Objetivo: que Central entre viendo solo lo que necesita criterio, sepa exactamente qué cambia al publicar y pueda volver de la vista del socio.
- Tareas de dominio:
  - `domain/lote-simulado.ts:192-198` `recuentosLote`: añade `incidenciasPendientes`. Nuevo `pestanaInicial(filas)`: «incidencias» si quedan incidencias sin decidir; si no, «todas».
  - `domain/catalogo.ts`: nuevo `desglosePublicacion(filas)` → altas, cambios, `mantienenPrecio` (cambios no aplicados), `altasSinPublicar` (altas no aplicadas), pendientes y excluidas. `resumenPublicacion` (`:111`) no cambia.
  - `domain/catalogo-vista.ts`: `textosPublicacion(desglose, version)` con las frases del boceto. Sustituye a `textoPendientes` (`ui/ResumenPublicacion.tsx:18-19`).
- Tareas de interfaz:
  - `pages/central/LoteRevision.tsx`: pestaña inicial (`:46`) y selección inicial en la primera incidencia pendiente (`:48`); las cuatro tarjetas (`:118-155`) pasan a la frase «250 filas · 3 altas y 247 cambios de precio» y «Datos de ejemplo · Lectura de archivos simulada»; pestañas en el orden Incidencias, Todas, Altas, Cambios, con los `data-testid` de recuento en sus contadores (`:157-178`); botón «Aceptar 247 filas sin incidencias» y, después, «247 filas aceptadas» (`:179-182`); pie «247 listas para publicar · 3 pendientes» y «Revisar publicación» (`:226-237`). Al cambiar de pestaña, si la fila seleccionada no está a la vista, se selecciona la primera visible.
  - `ui/ResumenPublicacion.tsx:33-66`: título «Publicar tarifa v2», botón «Publicar v2», «La tarifa v2 incluye 1 alta y 246 cambios de precio.», «Quedan 3 filas pendientes. Las referencias existentes mantienen su precio vigente y las nuevas siguen fuera del catálogo.» y el desglose «1 referencia mantiene su precio» · «2 altas quedan sin publicar».
  - `ui/PanelOriginal.tsx:204,215,246` y `pages/central/NuevaCarga.tsx:77`: «Original» y «Valor leído» pasan a «Ejemplo de origen simulado» y «Valor de ejemplo»; desaparece «El sistema lee los documentos».
  - `pages/central/LotePublicado.tsx`: «Tarifa v2 publicada» (`:55`), desglose derivado de `lote.filas` (`:84-89`) y «Lo que ven los socios» (`:95`).
  - `pages/central/Lote.tsx`: al cambiar `lote.estado`, vuelve arriba y enfoca el título.
  - Vista previa: `LotePublicado.tsx:31-34,63-67,114-118` navega con `state: { vistaPrevia: { loteId } }` y rotula «Ver como socio (Berroa Garden)». `pages/socio/Ficha.tsx:71,84-88` muestra «Vista del socio · Berroa Garden» y «Volver a la publicación», que restaura la sesión de Central y abre el lote. `layout/GuardaRol.tsx:17-32`: en modo guiado ofrece además «Cambiar a {perfil de esta sección}».
- Sin excepciones: el desglose se comprueba con (1) el lote del guion tras aceptar sin incidencias, (2) un lote con todo aceptado o corregido y (3) un lote con un cambio y un alta excluidos. La vuelta se comprueba tras cambiar de perfil desde `LotePublicado`, desde `BarraDemo` (`:51-54`) y desde `PanelGuion` (`:57-62`).
- Tests unitarios: `domain/lote-simulado.test.ts`, `domain/catalogo.test.ts`, `domain/catalogo-vista.test.ts`, `domain/publicacion-real.test.ts`, `domain/auditoria-cifras.test.ts` (250 = 3 + 247; 1 + 246; 1 y 2), `layout/layout.test.tsx:63-70,86-97`.
- e2e que cambian: `central-tarifas.spec.ts:38,130-167,169-231,233-243,247-295`, `hilo-completo.spec.ts:60-63`, `sin-red.spec.ts:75-81`, `movil.spec.ts:144-163`, `csp.spec.ts` si publica.
- Archivos previstos: `app/src/domain/{lote-simulado,catalogo,catalogo-vista}.ts`, `app/src/pages/central/{LoteRevision,LotePublicado,Lote,NuevaCarga}.tsx`, `app/src/ui/{ResumenPublicacion,PanelOriginal}.tsx`, `app/src/pages/socio/Ficha.tsx`, `app/src/layout/GuardaRol.tsx`, tests y e2e.
- Criterios de aceptación:
  - e2e: al entrar en la revisión de FANSA, la pestaña activa es «Incidencias» con 3 filas, y se lee «250 filas · 3 altas y 247 cambios de precio».
  - e2e: el botón dice «Aceptar 247 filas sin incidencias»; tras pulsarlo, el pie dice «247 listas para publicar · 3 pendientes».
  - e2e: el diálogo «Publicar tarifa v2» contiene «1 alta y 246 cambios de precio», «1 referencia mantiene su precio» y «2 altas quedan sin publicar», y no contiene «conservan su versión anterior».
  - e2e: con otro proveedor y las 3 incidencias corregidas, al recargar la revisión la pestaña activa es «Todas».
  - e2e: tras publicar, `version-publicada` es «Tarifa v2 publicada». «Ver como socio» abre la ficha con «Vista del socio»; «Volver a la publicación» lleva a `/central/lotes/:id` con sesión de Central, sin pasar por «Esta sección es de otro perfil». Sigue funcionando tras recargar la ficha.
  - e2e a 390 px: al pasar de procesamiento a revisión, `window.scrollY` es 0 y el título es visible.
  - `grep -rn "Valor leído\|lee los documentos" app/src` no devuelve nada.
- Interfaz: sí. Entradas externas: no.
- Revisiones: revisor + seguridad (cambio de sesión y guarda de rol) + qa-visual.
- Desviaciones (implementación): (1) La pestaña «Incidencias» cuenta todas las filas con incidencia (también las ya decididas, para poder deshacer); `incidenciasPendientes` solo decide la pestaña inicial. Desaparece la tarjeta «Decididas» (`recuento-decididas`). (2) Frases y rótulos (`textoRecuentoLote`, `textoAceptarMasivo`, `textoPieRevision`, `textosPublicacion`) viven en `domain/catalogo-vista.ts`; omiten partes a cero y concuerdan en singular. (3) El resumen de publicación conserva las cuatro cifras (`resumen-altas/-cambios/-pendientes/-excluidas`) y añade la frase y el desglose; la frase de pendientes se adapta si solo hay cambios o solo altas sin aplicar. El desglose no lista las excluidas aparte (ya salen en las cifras). El pie de la revisión muestra además «N excluidas» si las hay. (4) El botón de la barra pasa de «Publicar» a «Revisar publicación» y el del diálogo es «Publicar v2». (5) `Lote.tsx` vuelve arriba y enfoca `main h1` al cambiar `lote.estado`. (6) Vista previa: `location.state.vistaPrevia.loteId` (hook `store/vista-previa.ts`, validado contra los lotes existentes); `Ficha` muestra «Vista del socio · {garden}» con «Volver a la publicación». `BarraDemo` devuelve a la publicación cuando se pasa a Central desde esa ficha; `PanelGuion` NO se cambia: su «Ir» ya navega a un destino explícito del guion y ese destino manda. `GuardaRol` ofrece «Cambiar a {etiqueta}» solo en modo guiado y sin salir de la página. (7) `csp.spec.ts` no ha necesitado cambios.

### Fase 8 — Una sola cesta, «Revisar solicitud» y acuse  [x]
- Objetivo: que el socio lea una vez qué pide, a quién y por cuánto, y reconozca el número con el que seguirá su solicitud.
- Tareas de dominio:
  - Se retira `vistaCarrito`: `domain/tipos.ts:148`, `domain/estado-inicial.ts:33`, `store/demo.ts:60,178`. `ESQUEMA_ESTADO` 3 → 4.
  - `domain/solicitudes.ts:258-282` `repetirPedido`: para cada línea ajustada añade el aviso «{artículo}: se añade la cantidad tramitada ({n}), no la solicitada ({m}).»
- Tareas de interfaz:
  - `pages/socio/Pedido.tsx`: una sola vista por proveedor (se van `:23,30-33,51-58,91-109,162-193`); CTA «Revisar solicitud» (`:201-203`); `PanelRepetido` (`:216-239`) dice «Se han añadido las cantidades tramitadas con el precio vigente.» El parámetro `?vista=` se ignora.
  - `pages/socio/Revision.tsx`: título «Revisar solicitud» y «Volver a mi pedido» (`:42,73-82`); «{garden} → Central de compras de Jardinarium» (`:86-103`); nota plegada «Añadir una nota para Central» que conserva el texto (`:143-155`); «Al enviar, guardaremos los precios que ves en esta revisión.» y «Enviando solicitud…» durante el clic (`:178-184`). Se retira «Numeración única… a validar el 10/12», que pasa a la guía.
  - `pages/socio/DetalleSolicitud.tsx:52,64-123`: con `acuse=1`, «Solicitud recibida», el número una sola vez, «Central de compras ha recibido tu solicitud.», resumen, «Ver seguimiento» (misma ruta sin `acuse`) y «Seguir comprando». Debajo, el seguimiento y «Detalle de la solicitud» plegado. Sin la animación de entrada y con el foco en el título.
  - `layout/IndicadorPedido.tsx:16,26`: «Mi pedido · 1 línea» o «Mi pedido».
- Tests unitarios: `store/demo.test.ts`, `domain/estado-inicial.test.ts`, `domain/solicitudes.test.ts` (repetir), `layout/layout.test.tsx:285-306,316-320`.
- e2e que cambian: `socio-pedido.spec.ts:44-77,79-90,92-128,150-170,184-190`, `movil.spec.ts:122-130`, `e2e/ayudas.ts:75-83` (la nota se abre antes de rellenar), `central-tramitacion.spec.ts:116,208`, `hilo-completo.spec.ts`.
- Archivos previstos: `app/src/domain/{tipos,estado-inicial,solicitudes}.ts`, `app/src/store/demo.ts`, `app/src/pages/socio/{Pedido,Revision,DetalleSolicitud}.tsx`, `app/src/layout/IndicadorPedido.tsx`, tests y e2e.
- Criterios de aceptación:
  - e2e: `/socio/pedido` no tiene el botón «Por producto» y `/socio/pedido?vista=producto` muestra la vista por proveedor.
  - e2e: con la tarifa v2 del guion publicada y 2 cajas de «Bol Arrozal», el pedido y la revisión muestran mercancía, porte y `total-importes` iguales a los calculados en el test (362,20 €, 45,00 € y 407,20 €).
  - e2e: «Revisar solicitud» lleva a la revisión, que nombra el garden y «Central de compras de Jardinarium». «Enviar solicitud a Jardinarium» lleva al acuse.
  - e2e: en el acuse el número aparece una sola vez (`getByText(numero)` devuelve 1), se lee «Solicitud recibida» y «Ver seguimiento» abre el detalle. Recargar conserva el acuse.
  - e2e: la nota escrita, plegada y vuelta a abrir conserva su texto y llega a Central.
  - e2e: repetir SOL-2026-0002 (ajustada de 3 a 2) añade 2 cajas y muestra el aviso de cantidad tramitada.
  - `npm test -- demo` pasa (reinicio por cambio de esquema).
  - A 390 px, pedido, revisión y acuse no desbordan y su CTA queda visible.
- Interfaz: sí. Entradas externas: no.
- Revisiones: revisor + qa-visual.
- Desviaciones (implementación): (1) `IndicadorPedido` conserva el importe de la mercancía (`indicador-pedido` sigue siendo «1 línea · importe», lo comprueban varios e2e de `socio-descubrir`); el rótulo «mercancía sin portes» pasa al título del enlace y se añade «Mi pedido» como etiqueta (con el pedido vacío, «Mi pedido»); el nombre accesible es «Mi pedido, vacío» / «Mi pedido, N líneas». (2) `repetirPedido` solo añade el aviso de cantidad tramitada a las líneas que se añaden (una línea dejada a 0 por Central se omite sin aviso, como antes). (3) En el acuse, el detalle plegado contiene bloques, nota y `total-importes`; el título del acuse es el `h1` y no hay migas ni cabecera con el número, para que aparezca una sola vez. Se retira también «Numeración a validar el 10/12» del acuse. (4) Para el test de la tarifa v2 se publica desde Central por la interfaz (fixtures de `hilo-completo`) y el artículo se elige entre las filas limpias de `filasEsperadas`, sin fijar «Bol Arrozal»: las cifras literales siguen solo en `auditoria-cifras.test.ts`. (5) Arrastres del bloque anterior: `textoAceptarMasivo` concuerda en singular («1 fila sin incidencia»); `Inicio` codifica el id del lote; `Catalogos` pasa su tabla de columnas de `lg` a `xl` (por debajo se apila como en móvil), de modo que entre 768 y 1279 px no se trunca el proveedor ni se monta la chapa de área.

### Fase 9 — Tres áreas como en el portal: Brico, Deco y Planta Viva  [x]
- Objetivo: que la demo use las tres entradas del portal real sin tocar la semilla.
- Tareas de dominio:
  - `data/escenario-demo.ts`: `proveedoresDeco = ['fansa-deroma']`, rotulado «a validar».
  - `domain/areas.ts`: `Area = 'brico' | 'deco' | 'planta'`; `areaDeProveedor(p)` → `planta` si `vertical === 'planta'`, `deco` si está en `proveedoresDeco`, `brico` en otro caso. `AREAS` con tres filas («Brico · Ver catálogos», «Deco · Ver catálogos», «Planta Viva · Ver disponibles»).
  - `domain/busqueda.ts:27,52`: el ámbito pasa de vertical a área.
- Tareas de interfaz: `router.tsx:43-44` (ruta `/socio/deco`), `pages/socio/Directorio.tsx:13-24,84-89`, `layout/MenuSocio.tsx:8-9`, `pages/socio/Inicio.tsx` (se alimenta de `AREAS`), `pages/socio/Busqueda.tsx:14-19,25,43`, `layout/BuscadorCatalogo.tsx` (selector de ámbito), `pages/socio/CatalogoProveedor.tsx:34,108`, `pages/socio/Ficha.tsx:79`, `pages/socio/Pedido.tsx:78-79` y `pages/central/Catalogos.tsx:87`.
- Añadido el 08/12 a partir de `docs/inventario-portal-actual/05-contraste-y-wireframe.md` (§3, «Catálogos Brico y Deco»): `/central/catalogos` filtra el listado por área con el mismo `AREAS` («Todas», «Brico», «Deco», «Planta Viva») y cada fila muestra su área; `NuevaCarga` rotula el tipo de trabajo según el área del proveedor elegido («Tarifa Brico», «Tarifa Deco», «Tarifa de vivero»). Criterio: en `/central/catalogos`, el filtro «Deco» deja solo FANSA - DEROMA y el recuento coincide con `/socio/deco`.
- Sin excepciones: se comprueba con `fansa-deroma` → Deco, `fiskars-gerber` → Brico, `coplant` → Planta Viva y un proveedor `brico` inventado en fixture → Brico.
- Tests unitarios: `domain/areas.test.ts` (con la semilla real: Brico 4, Deco 1, Planta Viva 2), `domain/busqueda.test.ts`, `layout/layout.test.tsx:319`.
- e2e que cambian: `central-tarifas.spec.ts:214`, `socio-descubrir.spec.ts:97-110`, `humo.spec.ts:15-20`, `movil.spec.ts:65-82`, `socio-pedido.spec.ts:184-190`.
- Archivos previstos: `app/src/domain/{areas,busqueda}.ts`, `app/src/data/escenario-demo.ts`, `app/src/router.tsx`, los nueve componentes citados, tests y e2e.
- Criterios de aceptación:
  - e2e: el menú del socio y el inicio muestran «Brico», «Deco» y «Planta Viva»; ya no aparece «Brico/Deco» en ninguna ruta del socio ni en `/central/catalogos`.
  - e2e: `/socio/deco` lista solo FANSA - DEROMA; `/socio/brico`, cuatro proveedores sin FANSA; `/socio/planta`, dos.
  - e2e: buscar «bol» con ámbito «Deco» solo devuelve artículos de FANSA - DEROMA.
  - e2e: las migas de la ficha de «Bol Arrozal 32 cm.» pasan por «Deco» y ese enlace abre `/socio/deco`.
  - e2e: el paso 3 del guion sigue abriendo `/socio/proveedor/fansa-deroma?novedades=1`.
  - `grep -rn "Brico/Deco" app/src app/e2e` no devuelve nada.
  - `/socio/deco` no desborda a 390 px.
- Interfaz: sí. Entradas externas: no.
- Revisiones: revisor + qa-visual.
- Desviaciones (implementación): (1) `areaDeProveedor` devuelve siempre un `Area` (ya no `undefined`) y recibe `id` y `vertical`; se añaden `areaPorId` y `enAmbito` (usado por `busqueda.ts`, `Busqueda`, `Catalogos`). `Area` gana `tarifa` y `descripcion`, de modo que el directorio, el filtro de Central y `NuevaCarga` leen del mismo `AREAS` y se retira la tabla `TEXTOS` de `Directorio`. (2) `Directorio` recibe `area` en vez de `vertical`. (3) El filtro de área de `/central/catalogos` es un grupo de botones («Todas», «Brico», «Deco», «Planta Viva») con estado local, no en la URL, y un `recuento-proveedores`. (4) En `NuevaCarga` solo cambia el rótulo de la opción «tarifa» (según el proveedor elegido); `CabeceraLote` sigue diciendo «Actualización de tarifa». (5) Tests: `areas.test.ts` cubre `fansa-deroma`, `fiskars-gerber`, `coplant`, un `brico` inventado y los recuentos 4/1/2 con la semilla real; nuevo `e2e/areas.spec.ts`; se corrigen `central-tarifas` (FANSA ahora está en `/socio/deco`) y `socio-descubrir`. (6) Las migas de la ficha de un artículo sin proveedor cargado omiten el área (antes caían en «Brico/Deco»). (7) Arrastres: concordancia de portes pendientes (`frasesPortePendiente` en `domain/carrito.ts`, usada por `ResumenImportes`, el acuse y `ConfirmarTramitacionModal`, con tests de 1 y 2); `repetirPedido` no añade el aviso de cantidad tramitada si ya hay aviso de recorte por disponible (y cuando sale, da la cantidad que de verdad se añade); el `summary` de la nota de la revisión dice «· con texto» si hay texto.

### Fase 10 — La demo cuenta lo que aporta sobre el portal actual  [x]
- Objetivo: que los textos del guion y de Central digan que Jardinarium ya importa y que la demo enseña lo siguiente: reunir varios originales, revisar excepciones, publicar una versión y seguir la solicitud.
- Tareas (solo textos, sin cambios de dominio ni de rutas):
  - `layout/PanelGuion.tsx:11-32`: títulos «Reunir los originales», «Revisar las excepciones y publicar la versión», «Pedir con el precio nuevo» y «Tramitar y seguir la solicitud», con sus descripciones.
  - `pages/central/NuevaCarga.tsx:77` y `ui/Cajetin.tsx`: «Reúne en una carga los originales del proveedor: Excel, PDF y fotos.»
  - `pages/central/Catalogos.tsx:37`: «El portal actual ya importa Excel de Brico y Deco y disponibles por vivero. Aquí se reúnen los originales, se revisan solo las excepciones y se publica una versión que el socio ve al momento.»
  - `pages/acceso/Acceso.tsx:10-14,66-70`: los tres puntos de la presentación siguen el mismo hilo.
  - `pages/socio/Directorio.tsx:13-24`: descripciones con los verbos del portal («Ver catálogos», «Ver disponibles»).
  - Añadido el 08/12 a partir del inventario del portal (§1 «Últimas novedades» y §3): en el inicio del socio, debajo de la compra, una lista breve «Tarifas actualizadas» (proveedor, área y fecha de la versión vigente, derivadas del estado; enlaza al catálogo con `novedades=1`). En `/central/catalogos`, una línea «Fuera de esta demo: campañas, carritos guardados, pedidos de WooCommerce, usuarios y control de disponibles siguen en el portal actual.» Sin rutas nuevas.
- Tests unitarios: `layout/layout.test.tsx:204-253`.
- e2e que cambian: `hilo-completo.spec.ts:155-165` y `movil.spec.ts:110-120`, solo si leen títulos de paso.
- Archivos previstos: `app/src/layout/PanelGuion.tsx`, `app/src/pages/central/{NuevaCarga,Catalogos}.tsx`, `app/src/ui/Cajetin.tsx`, `app/src/pages/acceso/Acceso.tsx`, `app/src/pages/socio/Directorio.tsx`.
- Criterios de aceptación:
  - e2e: el guion desplegado muestra los cuatro títulos nuevos y sus cuatro pasos siguen marcándose solos (`hilo-completo.spec.ts` pasa).
  - e2e: `/central/catalogos` contiene «ya importa» y «se publica una versión».
  - El aviso de datos simulados sigue visible en `/central/catalogos/nueva-carga` (`AvisoSimulado`).
  - El guion a 390 px no desborda (`movil.spec.ts`).
- Interfaz: sí. Entradas externas: no.
- Revisiones: revisor + qa-visual.
- Desviaciones (implementación): (1) Los títulos del guion y de `NuevaCarga` (cabecera de la tarjeta, «Reúne los originales y revisa solo lo que importa») se ajustan al mismo hilo; el texto del `Cajetin` es el de la tarea. (2) «Tarifas actualizadas» (inicio del socio, `tarifasActualizadas` en `domain/catalogo-vista.ts`, 4 como máximo) va justo debajo de las áreas y no debajo de «Mis solicitudes»; solo lista proveedores con catálogo y versión vigente con fecha. (3) `Acceso`: el primer punto pasa a «Una versión de tarifa por proveedor». (4) Los textos del guion se comprueban en `e2e/areas.spec.ts` (los e2e de hilo y móvil no leían los títulos de paso) y en `layout.test.tsx` («Ahora: Reunir los originales»).
- Corrección tras la revisión (08/12): «Tarifas actualizadas» solo enlaza con `novedades=1` cuando la versión vigente es posterior a la inicial (`conNovedades` en `tarifasActualizadas`); con la tarifa v1 abre el catálogo entero, porque el filtro de novedades saldría vacío.

### Fase 11 — Pedido por escáner (por código o referencia)  [x]
- Objetivo: ofrecer la entrada «Pedido por escáner» del portal real como alta rápida por código, con borrador y paso a «Mi pedido».
- Tareas de dominio:
  - `domain/tipos.ts`: `EstadoDemo.borradoresEscaner: Record<string, LineaBorrador[]>` (por garden). `domain/estado-inicial.ts:24-38,58-64` lo inicializa vacío. `ESQUEMA_ESTADO` 4 → 5.
  - Nuevo `domain/escaner.ts`: `resolverCodigo(codigo, productos, proveedores)` → `unico` | `varios` | `ninguno` | `fuera_de_area`. Coincidencia exacta de EAN o referencia (sin espacios, sin distinguir mayúsculas), solo publicados de Brico y Deco. `acumular(borrador, producto)` suma 1 formato respetando `maxFormatos` y devuelve aviso si topa. `pasarAPedido(carrito, borrador, productos)` reutiliza `anadirAlCarrito`.
  - `store/demo.ts`: acciones `leerCodigo`, `fijarBorrador`, `quitarDeBorrador`, `vaciarBorrador` y `pasarBorradorAPedido`, solo para socio.
- Tareas de interfaz:
  - Nueva `pages/socio/Escaner.tsx` en `/socio/escaner` (`router.tsx`): campo «Código o referencia» con foco inicial, que añade al pulsar Intro y se vacía (apto para lector USB); lista del borrador con `CampoCantidad` (`minimo={1}`) e importe; «Pasar a mi pedido (N líneas · importe)», deshabilitado con el borrador vacío. Aviso fijo: «Sin cámara en la demo. La tarifa no trae EAN: se usa la referencia. En la implantación real se leerá el código de barras.»
  - Entrada «Pedido por escáner» en `pages/socio/Inicio.tsx` y en `pages/socio/Directorio.tsx`, solo en Brico y Deco.
  - El campo limita la longitud a 64 caracteres y no construye expresiones regulares con la entrada.
  - Añadido el 08/12 a partir del inventario del portal (§1, «Escáner Brico y Deco»): cada línea del borrador muestra código, nombre, proveedor, área y formato; un código sin coincidencia ofrece «Buscar “{código}” en el catálogo», que abre `/socio/buscar?q={código}`. Criterio: tras `zzzz`, ese enlace lleva a la búsqueda con el término puesto.
- Sin excepciones: se comprueba con (1) `013870` (FANSA, caja), (2) una referencia de FISKARS - GERBER, (3) una referencia de COPLANT (rechazada por área) y (4) un código inexistente.
- Tests unitarios: nuevo `domain/escaner.test.ts`, `store/demo.test.ts`, `domain/estado-inicial.test.ts`.
- e2e: nuevo `escaner.spec.ts`; `csp.spec.ts` y `humo.spec.ts:35` sin cambios (no hay cámara ni red).
- Archivos previstos: `app/src/domain/{tipos,estado-inicial,escaner}.ts`, `app/src/store/demo.ts`, `app/src/pages/socio/{Escaner,Inicio,Directorio}.tsx`, `app/src/router.tsx`, `app/e2e/escaner.spec.ts`.
- Criterios de aceptación:
  - e2e: escribir `013870` e Intro añade «Bol Arrozal 32 cm.» con 1 caja; repetirlo deja 2 cajas y el importe de 2 cajas.
  - e2e: una referencia de COPLANT muestra «No es de Brico ni Deco» y no añade nada; `zzzz` muestra «No encontramos zzzz».
  - e2e: «Pasar a mi pedido» lleva a `/socio/pedido` con las mismas líneas y cantidades, y el borrador queda vacío.
  - e2e: el borrador de Berroa no aparece al entrar como Cornellà, y «Reiniciar demo» lo vacía.
  - e2e: «Pedido por escáner» aparece en `/socio/brico` y `/socio/deco`, y no en `/socio/planta`.
  - Test: un artículo con disponible 2 no pasa de 2 formatos por muchas lecturas.
  - Durante el flujo no sale ninguna petición a otro origen ni se pide permiso de cámara.
  - `/socio/escaner` no desborda a 390 px y el botón principal queda visible.
- Interfaz: sí. Entradas externas: sí (texto libre de un lector).
- Revisiones: revisor + seguridad (entrada libre y aislamiento del borrador) + qa-visual.
- Desviaciones (implementación, 08/12):
  1. `LineaBorrador` no existía: se crea en `domain/tipos.ts` como `{ productoId, formatos }` (sin precio; el precio se fija al pasar al pedido con `anadirAlCarrito`).
  2. «Solo Brico y Deco» sale de un campo `Area.escaner` en `domain/areas.ts` (no de un `if` por área en el componente ni en `escaner.ts`).
  3. `leerCodigo(codigo, elegido?)`: el segundo argumento resuelve el caso «varios» (el store solo acepta un artículo que case con el código). Además de `acumular`/`pasarAPedido` hay `fijarEnBorrador` y `vistaBorrador` (líneas con proveedor, área e importe) en `domain/escaner.ts`.
  4. Si al pasar a «Mi pedido» el pedido ya tenía parte del disponible y alguna cantidad se recorta, la pantalla se queda en el escáner, lo dice y ofrece «Ir a mi pedido» (nada se recorta en silencio). Sin recortes, navega a `/socio/pedido` directamente.
  5. Entrada en el inicio: una fila «Pedido por escáner · Brico y Deco» al final de la lista de áreas (el inicio no es de un área concreta); en `/socio/brico` y `/socio/deco`, botón en la cabecera.
  6. Un artículo con el mismo código en Brico y Deco no es un caso del seed actual; se cubre con test de dominio sintético.
  7. Arrastres: `tarifasActualizadas` usa `versionVigente` (sin ciclo de imports); el filtro de área de `Catalogos` pasa a `?area=` con `useParamsUrl` (valor desconocido → «Todas»), con e2e en `areas.spec.ts`.

### Fase 12 — Cierre: guía, guion y ensayo completo  [x]
- Objetivo: dejar la guía, el guion y los e2e alineados con la demo que se enseña.
- Tareas:
  - Reescribir `docs/guia-recorrido.md` con los rótulos y rutas finales y con «Cambios pendientes para la guía». Corregir los errores que lista la auditoría:
    - `:42-47`: las 3 pendientes son 1 referencia que mantiene su precio y 2 altas sin publicar;
    - `:55`: el filtro reúne 246 «Nuevo precio» y 1 «Novedad»;
    - `:41`: el proceso dura unos segundos (entre 2 y 5 según el archivo);
    - `:57`: la cantidad va en el formato indicado, no siempre en cajas;
    - `:60-62`: una sola vista del pedido, «Revisar solicitud» y acuse «Solicitud recibida»;
    - `:74,80`: confirmación al tramitar, porte pendiente y «Repetir pedido» con la cantidad tramitada;
    - `:101,113`: Central ya no tiene buscador de cabecera (filtro en la bandeja) y el del socio sí busca proveedores;
    - añadir los accesos directos, las tres áreas, el escáner si se hizo, y el aviso de «Reiniciar demo» antes del ensayo.
  - Añadir a la guía un apartado «Qué validar con Jardinarium el 10/12» con los supuestos de este plan.
  - Revisar `domain/guion.ts:57-84` y `layout/PanelGuion.tsx`: cada «Ir» lleva a una pantalla que existe y los cuatro pasos se marcan con las acciones.
  - Actualizar `CLAUDE.md` si cambian la estructura o los comandos (áreas, escáner).
  - Marcar las fases en este plan y anotar las desviaciones y lo que se haya saltado.
- Archivos previstos: `docs/guia-recorrido.md`, `docs/plan/continuacion.md`, `CLAUDE.md`, y los e2e que haya que estabilizar.
- Criterios de aceptación:
  - `cd app && npm run lint && npm test && npm run build && npm run e2e` termina con código 0.
  - `npm run e2e -- movil.spec.ts` pasa 3 veces seguidas.
  - `npm run e2e -- hilo-completo.spec.ts` pasa en modo guiado y en modo libre.
  - `grep -n "Rellenar\|Brico/Deco\|Por producto\|Revisar y enviar\|Versión v2 publicada" docs/guia-recorrido.md` no devuelve nada, y la guía no atribuye ningún buscador de cabecera a Central.
  - Cada rótulo entre «comillas» de la guía existe en `app/src` (comprobación con `grep` de una muestra de 15, anotada en el informe de la fase).
  - `du -sh app/dist` ≤ 12 MB y el JS principal ≤ 400 KB gzip.
  - `grep -rEn "[0-9]+,[0-9]{2} ?€" app/src/pages app/src/ui` no devuelve nada.
- Interfaz: no. Entradas externas: no.
- Revisiones: revisor + qa-visual (pase completo del recorrido en escritorio y a 390 px).
- Desviaciones (implementación, 08/12): (1) `docs/guia-recorrido.md` reescrita desde cero: preparación (con «Reiniciar demo» y su porqué), recorrido guiado por perfil (Central carga y publica → Berroa pide → Central tramita → Berroa sigue), cinco recorridos opcionales (escáner, tres áreas, repetir pedido, confirmar porte, ajuste de línea), ayudas y «Qué validar con Jardinarium el 10/12» (16 preguntas). Las cifras valen para el camino recomendado (no validar el +24 % de «Cubo Gypse 28 cm. Gris»); la guía da además las del otro camino (248 listas · 2 pendientes, 1 alta y 247 cambios). (2) `domain/guion.ts` y `PanelGuion.tsx` revisados sin cambios: cada «Ir» abre una ruta que existe (`/central/lotes/:id`, `/central/catalogos/nueva-carga?proveedor=`, `/socio/proveedor/:id?novedades=1`, `/central/solicitudes[/:id]`, `/socio/solicitudes?pestana=historico`) y `hilo-completo.spec.ts` marca los cuatro pasos en guiado y en libre. (3) Escáner: `acumular` devuelve `anadido` y `leerCodigo` del store lo propaga; la pantalla solo dice «Añadido al borrador» si `anadido` es true (con el artículo en su máximo sale solo el aviso de tope). Tests en `domain/escaner.test.ts` y `pages/socio/Escaner.test.tsx` (con un disponible de 2 puesto en la base de la prueba). (4) `break-words` en «No encontramos …», «No es de Brico ni Deco», «corresponde a varios artículos» y el enlace «Buscar “…” en el catálogo», con un e2e a 390 px y un código de 64 caracteres (falla sin la clase: scrollWidth 574). (5) El aviso del recorte al pasar el borrador pasa a «Se han ajustado cantidades al máximo disponible:». (6) `ui/porte.test.tsx` llevaba dos literales «35,00 €» que rompían el criterio del `grep` de importes en `ui/`: ahora usa `formatEuros(3500)`. (7) `CLAUDE.md` no se ha tocado; ver informe para una posible línea sobre áreas y escáner. (8) Cifras comprobadas con el dominio, no a mano: 407,20 €, 226,10 € tras ajustar a 1 caja (181,10 + 45,00), 282,52 € al confirmar 35,00 € en SOL-2026-0005 (247,52 + 35,00) y 351,60 € de dos cajas en v1. No se ha hecho un pase manual del recorrido en pantalla.

## Cambios pendientes para la guía

(Lo rellena cada fase; lo consume la Fase 12.)

- Fase 1: el botón «Añadir al pedido» (guía, paso 6 y líneas 112 y 114) pasa a rotularse «Añadir 1 caja · <importe>» (formato y cantidad variables); el campo de cantidad arranca en 1, no en 0. Tras añadir, el botón muestra «Añadido al pedido» un instante.
- Fase 2: el ajuste de una línea (guía, líneas 72 y 93) gana dos efectos: dejar una línea a 0 pide una segunda confirmación y, si el proveedor se queda sin mercancía, lo dice (su porte y su pedido mínimo dejan de contar). La línea se rotula «Línea no servida · 1 → 0 cajas» con la insignia «No servida» y el bloque del proveedor dice «Sin mercancía servida».
- Fase 3: «Marcar como Tramitada» (guía, paso 7 y línea 92) ya no tramita de golpe: abre el resumen «Tramitar solicitud» y hay que pulsar «Tramitar solicitud» (o «Seguir revisando»). Las solicitudes con porte pendiente se rotulan «Tramitada · porte de {proveedor} pendiente» y su total «Importe parcial sin IVA»; Central dispone de «Confirmar porte» (también tras tramitar). Si la guía cita el total como «Total» o los estados de las históricas (0001 y 0002 sin rótulo, 0005 con el porte de COPLANT pendiente), revisarlo.
- Fase 4: la etiqueta del buscador pasa a «Producto, referencia, EAN o proveedor» (la guía lo nombra con «Buscar producto…» si cita el campo) y las sugerencias salen en dos grupos, «Proveedores» y «Artículos». El diálogo «Ajustar línea» recupera los botones «−» y «+», y Intro guarda. Una línea restaurada a lo pedido deja de rotularse «Ajustada».
- Fase 5: el botón «Rellenar» del login (guía, líneas 29 y 37) desaparece: ahora hay «Entrar como Central / Berroa / Cornellà» (un clic). El inicio del socio ya no tiene saludo, bloque verde ni recuentos por área; es «Catálogo de compras» con buscador, áreas, «Retomar pedido» y «Mis solicitudes».
- Fase 5 (actualización): «Entrar como Berroa / Cornellà / Central» sustituye a «Rellenar»; el inicio del socio se titula «Catálogo de compras» y trae un solo buscador; el pedido a medias aparece como «Pedido en curso · Retomar pedido».
- Fase 6: el inicio de Central ya no tiene saludo ni cajas por estado: son dos listas, «Solicitudes por tramitar» (el número abre la bandeja con «Por tramitar») y «Tarifas por revisar». La cabecera de Central no tiene buscador; la bandeja lo tiene propio («Buscar por número, garden o proveedor») y un filtro «Por tramitar». Catálogos ya no abre con la banda de cifras. «Solicitudes» desde el detalle vuelve a la bandeja con los filtros.
- Fase 7: la revisión de tarifas abre en «Incidencias» (si las hay) con la frase «250 filas · 3 altas y 247 cambios de precio»; el botón es «Aceptar 247 filas sin incidencias» y el pie «247 listas para publicar · 3 pendientes» con «Revisar publicación» (antes «Publicar»). El diálogo es «Publicar tarifa v2» / «Publicar v2» (antes «Publicar la versión v2» / «Confirmar publicación») y explica «1 referencia mantiene su precio» y «2 altas quedan sin publicar». El panel de origen se llama «Ejemplo de origen simulado» («Valor de ejemplo»). La pantalla de resultado dice «Tarifa v2 publicada» y «Lo que ven los socios»; «Ver la referencia como socio» pasa a «Ver como socio (Berroa Garden)», y la ficha trae «Vista del socio» con «Volver a la publicación». En modo guiado, una sección de otro perfil ofrece «Cambiar a {perfil}».
- Fase 8: «Revisar y enviar» pasa a «Revisar solicitud» (botón del pedido y título de la revisión) y «Volver al pedido» a «Volver a mi pedido»; el pedido ya no tiene «Por producto»/«Agrupar por proveedor» (solo la vista por proveedor) y el indicador de la barra se rotula «Mi pedido». La revisión nombra «{garden} → Central de compras de Jardinarium» y la nota pasa a «Añadir una nota para Central», plegada (hay que abrirla antes de escribir). «Enviando solicitud…» durante el envío. El acuse ya no es «Solicitud enviada a Jardinarium» con «Ir a mis solicitudes»: se titula «Solicitud recibida», muestra el número una vez y ofrece «Ver seguimiento» y «Seguir comprando»; el detalle queda plegado como «Detalle de la solicitud». «Numeración única… a validar el 10/12» (revisión) y «Numeración a validar el 10/12» (acuse) desaparecen de pantalla: si el aviso sigue haciendo falta, va en la guía. «Repetir pedido» avisa «{artículo}: se añade la cantidad tramitada (n), no la solicitada (m).» y el panel dice «Se han añadido las cantidades tramitadas con el precio vigente.». Catálogos de Central se apila por debajo de 1280 px.
- Fase 9: «Brico/Deco» desaparece: hay tres áreas, «Brico», «Deco» (nueva ruta `/socio/deco`, con FANSA - DEROMA) y «Planta Viva» en el menú, el inicio, el buscador (ámbito), las migas y el listado de Central (que gana el filtro por área y un recuento de proveedores). En `NuevaCarga`, la opción de tarifa se rotula «Tarifa Brico», «Tarifa Deco» o «Tarifa de vivero» según el proveedor. Revisar en la guía cualquier cita de «Brico/Deco», de `/socio/brico` para llegar a FANSA o del rótulo «Actualización de tarifa» en la carga. Los portes pendientes concuerdan en plural («los confirma Central y no están sumados en el total»).
- Fase 10: el guion se titula «Reunir los originales», «Revisar las excepciones y publicar la versión», «Pedir con el precio nuevo» y «Tramitar y seguir la solicitud» (la guía cita los títulos antiguos «Cargar la tarifa», «Publicar una referencia», «Pedirla con el precio nuevo» y «Tramitarla y seguirla»). `/central/catalogos` abre con «El portal actual ya importa Excel…» y cierra con «Fuera de esta demo: …»; el cajetín dice «Reúne en una carga los originales del proveedor: Excel, PDF y fotos.»; el inicio del socio trae «Tarifas actualizadas» (proveedor, área, versión y fecha, enlazan a las novedades). La revisión de la solicitud marca «· con texto» en la nota plegada cuando hay nota.
- Fase 11: nueva pantalla `/socio/escaner` («Pedido por escáner», solo Brico y Deco): campo «Código o referencia» (Intro suma 1 formato, hasta 64 caracteres), borrador con cantidad e importe por línea y «Pasar a mi pedido (N líneas · importe)». Entradas en el inicio del socio y en `/socio/brico` y `/socio/deco`. Avisos «No es de Brico ni Deco» y «No encontramos {código}» con «Buscar “{código}” en el catálogo». Si la guía menciona el escáner del portal, es esto; no usa cámara. El estado persistido sube a esquema 5: «Reiniciar demo» antes del ensayo. En Central, el filtro de área de «Catálogos» queda en la URL (`?area=`) y sobrevive a abrir una carga y volver.

## Preguntas abiertas

Ninguna bloquea: cada una tiene un supuesto aplicado. Si el usuario responde otra cosa, cambia la fase indicada.

1. **¿Se puede confirmar un porte después de «Tramitada»?** Supuesto: sí. Si no, «Marcar como Tramitada» tendría que bloquearse hasta confirmar, lo que contradice «estado e importe independientes». Afecta a la Fase 3.
2. **¿Qué hacemos con las tres históricas tramitadas con porte pendiente?** Supuesto: el escenario confirma 0001 y 0002 (25,00 € y 35,00 € de demo) y deja 0005 pendiente como ejemplo. Alternativas: confirmar las tres o dejar las tres pendientes. Afecta a la Fase 3.
3. **¿Se puede tramitar una solicitud con todas las líneas a 0?** Supuesto: sí, avisando en el resumen. Afecta a las Fases 2 y 3.
4. **Vista previa del socio:** ¿vale el cambio de perfil con «Volver a la publicación», o se quiere una vista de solo lectura sin salir de Central? La segunda no cabe en el plazo. Afecta a la Fase 7.
5. **Acceso:** ¿se retira «Rellenar» al añadir los tres accesos directos? Supuesto: sí. Afecta a la Fase 5.
6. **Escáner:** ¿una lectura suma 1 formato y un código repetido en dos proveedores pide elegir? Supuesto: sí a ambas. Afecta a la Fase 11.
7. **Línea de corte:** si el 10/12 a las 08:00 no se han empezado las Fases 10 u 11, ¿se saltan sin consultar? Supuesto: sí, empezando por la 11.

## Pendiente tras el 10/12

- Contestar con Jardinarium las 16 preguntas de «Qué validar con Jardinarium el 10/12» (guía) y ajustar el dominio según las respuestas (portes, cierre a cero, áreas, escáner, vista previa).
- Hecho el 08/12: `qa-visual` siguió la guía entera en pantalla (escritorio a 1280 px y el recorrido guiado a 390 px) sin discrepancias que rompan el recorrido; se corrigieron tres detalles de la guía, el importe cortado de la línea en «Mi pedido» a 1280 px y la fecha truncada en el inicio de Central. Queda un ensayo de la persona que presenta, tras «Reiniciar demo».
- Detalles visuales que se dejan para la fase de estética: la barra fija de la revisión de tarifas tapa el borde de la primera fila a 800 px de alto; títulos de fila truncados en la revisión a 390 px; el texto «menos de un piso» en líneas de vivero no se explica.
- Sin hacer por estar fuera de alcance: cámara y lectura de EAN, vista de solo lectura del socio dentro de Central, edición de un porte confirmado, carga de «Disponible», reversión de versiones, prueba con usuarios reales, despliegue en Vercel.
