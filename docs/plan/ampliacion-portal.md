# Ampliación: las pantallas del portal real, dentro de la maqueta

Plan por fases · 08/12/2026 · Reunión de contraste: 10/12/2026, 14:00.
Continúa `docs/plan/continuacion.md` (12 fases cerradas, rama `simplificacion-flujos`, commit `97d0dfa`, etiqueta `antes-ampliacion`) y aplica el inventario de `docs/inventario-portal-actual/` (solo lectura).
Fuente de verdad de esta iteración. Marca cada fase `[x]` al cerrarla y anota aquí las desviaciones.

## Dudas y supuestos

### Comprobado en el código y en el inventario
- ✓ **Lo que el documento 05 da por pendiente y ya existe:** tres áreas (`domain/areas.ts`, rutas `/socio/brico|deco|planta`), buscador que encuentra proveedores (`domain/busqueda.ts`), escáner por código con borrador por garden (`/socio/escaner`, `EstadoDemo.borradoresEscaner`), «Tarifas actualizadas» en el inicio del socio (`tarifasActualizadas`), porte por bloque (`estadoPorte`) y filtro por área en `/central/catalogos` (`?area=`). Nada de esto se replanifica.
- ✓ **Lo que sigue sin existir:** ninguna ruta de carritos guardados, pedidos a proveedores, pedidos de campaña, disponibles, fotografías, vigencia, cuadro de mando, usuarios, configuración, rendimiento ni mi cuenta (`router.tsx` tiene 7 rutas de Central y 12 de socio). El menú de Central tiene 3 entradas (`layout/MenuCentral.tsx`).
- ✓ **Restricciones que imponen los tests actuales** (condicionan el diseño del menú y de los datos):
  - `e2e/central-tarifas.spec.ts:354` busca **un único** enlace `/Catálogos/` dentro de «Menú de Central», y `:353` exige que el menú no diga «Pronto». Por eso el menú solo lista pantallas que existen y solo un enlace se llama «Catálogos».
  - `e2e/central-tarifas.spec.ts:148` exige exactamente 4 `role="tab"` en la revisión de un lote: ningún elemento global (menú, cabecera) puede usar `role="tab"`.
  - `domain/estado-inicial.test.ts:18` y `store/demo.test.ts:86,114` exigen **carritos vacíos** tras reiniciar: no se siembran pedidos en curso.
  - `e2e/humo.spec.ts:10` exige 3 botones «Entrar como»: no se añaden usuarios a `usuarios` (`data/escenario-demo.ts`).
  - `e2e/areas.spec.ts:122` lee `data-testid="fuera-de-demo"` con el texto «Fuera de esta demo»: se conserva y su contenido pasa a derivarse.
  - `layout/layout.test.tsx:70` exige un único enlace «Nueva carga» en `/central`.
- ✓ **`crearSolicitud` lanza si una línea supera el disponible** (`domain/solicitudes.ts:178`) y el carrito no se vuelve a validar cuando el disponible baja. Por eso la actualización de disponible de esta ampliación **no cambia cantidades** (ver decisiones).
- ✓ **`Lote.tipoCarga` ya admite `'disponible'`**, pero `NuevaCarga.tsx:111` lo pinta desactivado («Disponible · pronto»).
- ✓ **Semilla:** 7 proveedores, todos con catálogo. Fecha de actualización: FANSA - DEROMA 02/12, FISKARS - GERBER 27/11, COPLANT 02/12; HORTALIA, CATRAL NORTENE, SIDIPAL y POLEPLANTS, sin fecha. COPLANT tiene artículos con `imagenes: []`, así que «Fotografías · faltan N» se puede derivar. 0 EAN.
- ✓ **Solicitudes del escenario tras reiniciar:** tramitadas SOL-2026-0001 (1 bloque), 0002 (2 bloques) y 0005 (2 bloques); 0003 en revisión y 0004 recibida. De ahí salen 5 pedidos a proveedores de 2 gardens.
- ✓ **`vite preview` aplica las cabeceras de `vercel.json`** (`e2e/csp.spec.ts:5`): las descargas de CSV se prueban con la CSP puesta.
- ✓ **`BloqueProveedor` ya tiene la prop `detalle`**: la chapa «Pedido PED-…» cabe sin tocar el componente.
- ✓ **No hacen falta dependencias nuevas** ni consultas externas. `Permissions-Policy: camera=()` no se toca.
- ⚠️ **No he ejecutado los tests** (no tengo terminal). Las cifras «440 unitarios y 119 e2e» son las del encargo; en `e2e/` cuento 104 llamadas `test(` en 12 specs, varias dentro de bucles. La Fase 1 empieza anotando el recuento real.

### Supuestos de diseño (el orquestador puede cambiarlos; los que cambian el diseño están en «Preguntas abiertas»)
- ⚠️ **Menú de Central como barra lateral agrupada**, no como 5 entradas con pestañas dentro de cada sección. Motivo: todas las pantallas del portal quedan a un clic y a la vista, y los e2e actuales solo se cruzan con el menú en dos puntos ya controlados.
- ⚠️ **Tres objetos, tres nombres.** «Pedido en curso» (socio) = «Carrito guardado» (Central): todavía no se ha enviado. «Solicitud de compra» (`SOL-…`): lo que el garden envía a Central; estados Recibida → En revisión → Tramitada. «Pedido a proveedor» (`PED-…`): lo que nace de cada bloque con mercancía al tramitar; estados Enviado al proveedor → Confirmado por el proveedor → Servido.
- ⚠️ **Un pedido a proveedor por bloque tramitado.** No se guarda: se deriva de la solicitud. Solo se persiste su seguimiento (cambios de estado y reenvíos).
- ⚠️ **Los seis importadores de vivero** se representan con una tabla de escenario de seis orígenes (`data/fuentes-disponible.ts`). COPLANT (web) y POLEPLANTS (XLS) están enlazados a su proveedor de la semilla y su actualización **funciona**. CORMA, Sempreflora (JSON), ROYAL PLANTS y Viveros Amoros (PDF) enseñan su formulario y sus campos; su botón de análisis dice que en la demo no se ejecuta porque no hay artículos suyos. Sus fechas y recuentos son los del inventario, rotulados «dato del portal a 08/12/2026». Estos cuatro **no** entran en `base.proveedores`: no aparecen en el directorio del socio ni en `/central/catalogos`.
- ⚠️ **Actualizar un disponible cambia la fecha, no las cantidades.** Registra la carga, pone al día la vigencia y el socio ve «Disponible según vivero a {hoy}». La vista previa solo enseña recuentos reales del catálogo (artículos leídos, con y sin disponible, sin foto).
- ⚠️ **Campañas con las propuestas que cita el inventario**, no con las 100: 4 de «CC Primavera Verano 2027» (todas de febrero) y 3 de «Mesas Temáticas 2027». La pantalla lo dice («Muestra de demo: 4 de las 100 propuestas del portal»).
- ⚠️ **Precios de campaña.** Los cuatro que se leen en las capturas del inventario (764,28 €, 712,38 €, 424,92 € y 218,66 €) se usan tal cual, rotulados «precio del portal a 08/12/2026». El ½ CC de «Anthurium nacional San Valentín» no consta y se inventa («precio de demo»). «Especial Dianthus Collection», «Aromáticas y Herbbio» y «Fresones Mix» van con «Importe a confirmar».
- ⚠️ **Composición de campaña.** Del inventario salen «7 pisos y 336 plantas» (Especial cactus Color) y los dos pisos de 120 plantas de «Aromáticas y Herbbio». El reparto por piso del primero se rotula «reparto de ejemplo». Las propuestas sin composición en el inventario dicen «El inventario no recoge la composición de esta propuesta».
- ⚠️ **Sin fotos de campaña** (no están en el repositorio y la demo tiene que funcionar sin wifi): la tarjeta enseña pisos y plantas en lugar de la foto.
- ⚠️ **Las altas de usuario no se guardan.** El formulario valida y, al enviar, dice qué pasaría en la implantación. Lo mismo «Guardar» en configuración, mi cuenta y rendimiento.
- ⚠️ **«Recuperar versión anterior» de una tarifa se enseña pero no se ejecuta**; «Recuperar copia anterior» de un disponible sí funciona.
- ⚠️ **Estados del pedido a proveedor de demo**, no los de WooCommerce. La pantalla dice a qué equivalen («Procesando» ≈ Enviado o Confirmado; «Completado» ≈ Servido).
- ⚠️ **Central no ve importes ni cantidades en los carritos guardados**, igual que en el portal real.
- ⚠️ **«Actividad por socio» sin accesos, páginas ni búsquedas:** la demo no registra navegación. Se enseñan las columnas que se derivan (pedidos, neto, campañas, abiertos) y una nota con la definición del portal (una sesión = accesos separados por 30 minutos).
- ⚠️ `matchRoutes` de `react-router` 8 se usa en un test para comprobar que cada ruta del mapa existe. Si no estuviera exportada, el test monta `createMemoryRouter(rutas)` como hace `layout.test.tsx`.
- ✓ Siguen vigentes las reglas del producto de `CLAUDE.md` y las decisiones de `continuacion.md`.

## Objetivo

Que Jardinarium reconozca en la maqueta **todas las pantallas que ya tiene su portal**, mejor ordenadas: Central agrupada en Pedidos, Catálogos y disponibles, Actividad y Administración; el socio con campañas y novedades. Cada pantalla nueva sale del mismo estado que ya mueve la demo, de modo que lo que hace un perfil se ve en el otro.

## Métrica de éxito

1. `npm test -- mapa-portal` pasa: cada pantalla del inventario (`data/mapa-portal.ts`) tiene una ruta que existe en `router.tsx` o figura como fuera de alcance. Al cerrar la Fase 7, las únicas sin ruta son las de «Fuera de alcance».
2. La puerta completa termina con código 0 al cerrar la última fase ejecutada: `npm run lint && npm run typecheck && npm test && npm run build && npm run e2e`, con al menos los tests de partida (recuento anotado en la Fase 1) más los nuevos.
3. `npm run e2e -- hilo-completo.spec.ts` pasa en guiado y en libre al cerrar **cada** fase: el recorrido de la guía no cambia.
4. Tests de cuadre en verde: importe del cuadro de mando = suma de los pedidos a proveedores = suma de los subtotales de los bloques tramitados; composición de cada propuesta = su total declarado; filas del registro de envíos = eventos que las generan.
5. `grep -rEn "[0-9]+,[0-9]{2} ?€" app/src/pages app/src/ui` sigue sin devolver nada, y `grep -rEn "[A-Za-z0-9._-]+@[a-z0-9.-]+\.(com|es|eu|net|org|cat)" app/src` tampoco (solo correos `.example`).
6. Ningún control muerto: todo botón que no ejecuta es un `AccionDemo` (`grep -rn "onClick={() => {}}" app/src` vacío).

## Fuera de alcance

| Qué | Por qué |
|---|---|
| WooCommerce, WCFM y el escritorio de WordPress | Son los sistemas de origen. La maqueta dibuja la operación de Central, no su backoffice |
| Checkout con dirección, pago e impuestos | No se ha verificado que ese paso forme parte del flujo que Jardinarium quiere mantener (doc. 05 §2) |
| Editar un artículo publicado fuera de una carga | Contradice la publicación por versiones, que es lo que la demo propone. Va como pregunta |
| Cambiar cantidades al actualizar un disponible | Obliga a reconciliar los pedidos en curso con el disponible nuevo; hoy esa regla no existe y no cabe en el plazo |
| Revertir de verdad una tarifa publicada | Los cambios de precio se acumulan entre versiones; revertir exige guardar el estado previo de cada referencia. Se enseña el botón y se explica |
| Guardar altas de usuario, configuración o cuenta | Sin backend no dan acceso a nada; se validan y se explican |
| Envío real de correo, SMTP, cámara y lectura de EAN | Sin backend y con `camera=()` en la política de permisos |
| Registro de navegación (accesos, páginas, búsquedas) y «año anterior» | No hay histórico del que derivarlos |
| Las 100 propuestas de Primavera y las fotos de campaña | El inventario detalla 7 propuestas y no hay fotos locales |
| Extracción de fotos de PDF, búsqueda en Openverse y optimización WebP | Son procesos reales; se enseñan sus controles |
| Acceso de proveedor, despliegue en Vercel y `git push` | No forman parte de estas fases |
| Estética, movimiento y jerarquía visual (P2 de la auditoría) | Solo entra lo necesario para que nada desborde a 390 px ni en escritorio |

## Decisiones (y por qué)

| Decisión | Por qué |
|---|---|
| El menú sale de una tabla (`layout/menu-central.ts`) y un grupo sin entradas no se pinta | Cada fase añade sus entradas. Si se para a mitad, el menú no enseña nada que no exista |
| «Solicitudes» y «Catálogos» conservan su rótulo, su ruta y sus insignias | La guía y los e2e los nombran así |
| Ninguna ruta actual se mueve | No hacen falta redirecciones |
| `data/mapa-portal.ts` lista cada pantalla del portal real y su ruta en la demo | Da la métrica de cobertura, alimenta «Fuera de esta demo» y sirve de chuleta en la reunión |
| El pedido a proveedor se deriva de la solicitud tramitada | Una sola fuente: líneas, precios y porte son los congelados en la solicitud. No se pueden descuadrar |
| El seguimiento del pedido vive aparte (`seguimientoPedidos`), no dentro de la solicitud | La solicitud sigue siendo una foto congelada. Sus tests no cambian |
| Los carritos guardados son `estado.carritos` agrupado por garden, área y proveedor | Lo que el socio tiene a medias es lo que ve Central, sin copia |
| No se siembran carritos | Los tests exigen carritos vacíos al reiniciar; el vacío de Central explica el concepto y la guía enseña a llenarlo |
| La actualización de disponible es un registro propio (`actualizacionesDisponible`), no un `Lote` | El lote de tarifa es el módulo más delicado y más testeado. No se toca para algo que solo cambia una fecha |
| La fecha del disponible se aplica como `override` del artículo | `productosVigentes` ya mezcla base y overrides: ficha, avisos y tablas leen la fecha nueva sin cambios |
| La vigencia sale de la última carga aplicada y, si no hay, de la versión vigente | Es la misma fecha que ve el socio. Sin fecha no se afirma nada: «Sin fecha registrada» |
| Las campañas tienen su propio modelo y su propio pedido (`CAM-…`), fuera del carrito | En el portal real son un circuito aparte, con formatos (CC, ½ CC, mesa) que no son artículos del catálogo |
| El importe de un pedido de campaña separa «importe conocido» y «líneas a confirmar» | Es lo que hace el portal real, y es la misma idea que el «Importe parcial» del porte |
| Los indicadores del cuadro de mando llevan su definición al lado | El inventario detecta dos definiciones distintas de importe según la pestaña; la demo las nombra |
| El registro de envíos de correo se deriva de los eventos | Cada fila tiene un hecho que la explica. No hay tabla escrita a mano |
| Un único componente `AccionDemo` para lo que no se ejecuta | Mismo texto y mismo aspecto en todas partes; se puede auditar con `grep` |
| Cada fase actualiza la guía en su propio commit | Se puede parar después de cualquier fase con la guía al día |

### Mapa de navegación final de Central

| Grupo | Entrada del menú | Ruta | Fase | Pantalla del portal real |
|---|---|---|---|---|
| — | Inicio | `/central` | hoy | Inicio (aquí, bandeja de trabajo) |
| Pedidos | Solicitudes | `/central/solicitudes`, `/central/solicitudes/:id` | hoy | Sin equivalente: es lo que aporta la demo |
| Pedidos | Carritos guardados | `/central/carritos?area=` | 1 | Pedidos abiertos Brico, Deco y Planta Viva |
| Pedidos | Pedidos a proveedores | `/central/pedidos-proveedores`, `/central/pedidos-proveedores/:numero` | 1 | Pedidos a proveedores |
| Pedidos | Pedidos de campaña | `/central/pedidos-campana`, `/central/pedidos-campana/:id` | 3 | Pedidos de campaña |
| Catálogos y disponibles | Catálogos | `/central/catalogos?area=`, `/central/catalogos/nueva-carga`, `/central/catalogos/:proveedorId`, `/central/lotes/:loteId` | hoy (+5) | Catálogos Brico y Catálogos Deco |
| Catálogos y disponibles | Disponibles | `/central/disponibles`, `/central/disponibles/:fuenteId` | 2 | Disponibles (seis importadores) |
| Catálogos y disponibles | Control de vigencia | `/central/vigencia` | 2 | Control disponibles |
| Catálogos y disponibles | (desde Catálogos y Disponibles) | `/central/fotografias`, `/central/fotografias/:proveedorId` | 5 | Fotografías · faltan N |
| Actividad | Cuadro de mando | `/central/cuadro-mando?pestana=` | 4 | Cuadro de mando (5 pestañas) |
| Administración | Usuarios | `/central/usuarios?perfil=`, `/central/usuarios/nuevo?perfil=` | 6 | Usuarios |
| Administración | Configuración | `/central/configuracion` | 6 | Configuración (correo) |
| Administración | Rendimiento | `/central/rendimiento` | 6 | Rendimiento |
| Pie del menú | Nombre del usuario → Mi cuenta | `/central/cuenta` | 6 | Mi cuenta |

El inicio sigue siendo una bandeja: «Solicitudes por tramitar», «Tarifas por revisar» y, desde la Fase 2, «Disponibles por actualizar». En modo guiado añade al final, plegado, «Dónde está cada pantalla del portal actual» (del mapa).

### Mapa de navegación final del socio

| Entrada | Ruta | Fase | Pantalla del portal real |
|---|---|---|---|
| Inicio | `/socio` | hoy (+3, +7) | Bienvenida |
| Brico, Deco, Planta Viva | `/socio/brico`, `/socio/deco`, `/socio/planta`, `/socio/proveedor/:id`, `/socio/producto/:id`, `/socio/buscar` | hoy (+7) | Catálogos y disponibles |
| Pedido por escáner (desde Inicio, Brico y Deco) | `/socio/escaner` | hoy | Pedido por escáner |
| Campañas | `/socio/campanas`, `/socio/campanas/:campanaId`, `/socio/campanas/:campanaId/revision`, `/socio/pedidos-campana/:id` | 3 | Campañas de la Central |
| Mi pedido (indicador de la cabecera) | `/socio/pedido`, `/socio/pedido/revision` | hoy | Pedidos abiertos por área y carrito |
| Mis solicitudes | `/socio/solicitudes`, `/socio/solicitudes/:id` | hoy (+1) | Sin equivalente acreditado |
| Novedades (desde Inicio) | `/socio/novedades` | 7 | Últimas novedades |

Cómo se nombra el pedido: **«Mi pedido»** es el pedido en curso, uno por garden y agrupado por proveedor; cada área enseña cuántas líneas suyas lleva y ofrece «Continuar» (lo que el portal llama «Pedidos abiertos» junto a cada área). **«Mis solicitudes · Abiertas»** son las ya enviadas y sin tramitar. Los pedidos de campaña viven en «Campañas».

## Modelo de datos nuevo

Lo persistido es lo mínimo; todo lo demás se deriva.

```ts
// Fase 1 — domain/tipos.ts
type EstadoPedidoProveedor = 'enviado' | 'confirmado' | 'servido';
interface EventoPedido { tipo: 'estado' | 'reenvio'; estado?: EstadoPedidoProveedor; el: string; por: string }
// EstadoDemo.seguimientoPedidos: Record<string /* PED-2026-0002-1 */, EventoPedido[]>
// EstadoDemo.carritosActualizadosEl: Record<string /* gardenId */, string>

// Derivado, no persistido — domain/pedidos-proveedor.ts
interface PedidoProveedor {
  numero: string; solicitudId: string; solicitudNumero: string; gardenId: string;
  proveedorId: string; proveedorNombre: string; area: AreaId; creadoEl: string; // fecha de tramitación
  lineas: LineaSolicitud[]; mercancia: Cent; porte: Cent | null; estado: EstadoPedidoProveedor; eventos: EventoPedido[];
}

// Fase 2 — data/fuentes-disponible.ts (escenario) y domain/tipos.ts
interface FuenteDisponible {
  id: string; nombre: string; proveedorId: string | null; // null = vivero sin artículos en la demo
  variante: 'web' | 'json' | 'xls' | 'pdf'; rotulo: string; alternativa: string | null;
  sinPisos: boolean; extractor: string | null;
  portal: { ultimaActualizacion: FechaISO; articulos: number | null; fotosPendientes: number } | null; // solo si proveedorId es null
}
interface ActualizacionDisponible {
  id: string; fuenteId: string; proveedorId: string; el: string; por: string;
  origen: { variante: FuenteDisponible['variante']; archivo: string | null };
  articulosLeidos: number; conDisponible: number; sinDisponible: number; estado: 'aplicada' | 'recuperada';
}
// EstadoDemo.actualizacionesDisponible: ActualizacionDisponible[]; OverrideProducto gana 'disponible'

// Fase 3 — data/campanas-demo.ts (escenario) y domain/tipos.ts
interface FormatoCampana { id: string; etiqueta: string; precio: number | null; origenPrecio: 'portal' | 'demo' | null }
interface PropuestaCampana {
  id: string; campanaId: string; ref: string; familia: string; proveedorNombre: string; nombre: string;
  mes: number | null; entrega: { desde: FechaISO; hasta: FechaISO }; formatos: FormatoCampana[];
  composicion: { pisos: { piso: number; planta: string; maceta: string; cantidad: number }[]; totalPisos: number; totalPlantas: number; origen: 'portal' | 'demo' } | null;
  condicion: string | null; minimoFormatos: number | null;
}
interface LineaSeleccionCampana { propuestaId: string; formatoId: string; cantidad: number }
interface PedidoCampana { // foto congelada al enviar
  id: string; numero: string /* CAM-2026-0001 */; gardenId: string; campanaId: string; campanaNombre: string; creadoEl: string; por: string;
  lineas: { ref: string; nombre: string; proveedorNombre: string; formatoEtiqueta: string; cantidad: number; entrega: PropuestaCampana['entrega']; precioFormato: Cent | null }[];
}
// EstadoDemo.seleccionesCampana: Record<gardenId, Record<campanaId, LineaSeleccionCampana[]>>
// EstadoDemo.pedidosCampana: PedidoCampana[]; EstadoDemo.contadorPedidosCampana: number

// Fase 5 — Lote gana tipoActualizacion: 'completa' | 'solo_precios' y denominacion: string | null
```

| Fase | Cambio persistido | Versión (si se ejecutan en orden) |
|---|---|---|
| 1 | `seguimientoPedidos`, `carritosActualizadosEl`; `PlantillaSolicitud.seguimientoPedidos`; direcciones ficticias en `gardens` | `ESQUEMA_ESTADO` 5 → 6, `VERSION_ESCENARIO` 3 → 4 |
| 2 | `actualizacionesDisponible`; `OverrideProducto.disponible` | `ESQUEMA_ESTADO` 6 → 7 |
| 3 | `seleccionesCampana`, `pedidosCampana`, `contadorPedidosCampana`; un pedido de campaña en el escenario | `ESQUEMA_ESTADO` 7 → 8, `VERSION_ESCENARIO` 4 → 5 |
| 5 | `Lote.tipoActualizacion`, `Lote.denominacion` | `ESQUEMA_ESTADO` + 1 |

Las Fases 4, 6 y 7 no cambian lo persistido. Si se salta una fase, la siguiente sube en 1 el valor que encuentre.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| **Plazo:** 7 fases en día y medio | Orden por valor y corte previsto (ver «Calendario y orden de recorte»). Cada fase deja menú, guía y mapa coherentes |
| **Fases grandes para una sola pasada** | Cada fase trae «No entra»; pantallas con `Cabecera`, `Tabla`, `Modal`, `Badge`, `Aviso` y `EstadoVacio` existentes, sin componentes visuales nuevos salvo los que se nombran |
| **El menú nuevo rompe e2e** que buscan enlaces por nombre | Los dos cruces conocidos están resueltos por diseño. La Fase 1 ejecuta el e2e completo |
| **Pantallas vacías al reiniciar** (carritos guardados) | Vacío que explica el concepto, recorrido en la guía y pregunta abierta 1 |
| **Tres o cuatro reinicios de estado** borran lo que haya en el navegador | «Reiniciar demo» antes del ensayo, como ya dice la guía |
| **Fechas relativas a hoy** (vigencia, antigüedad) hacen frágiles los e2e | Reglas probadas en dominio con `ahora` inyectado; los e2e solo afirman lo que ocurre tras una acción («0 días») o fijan el reloj con `page.clock` |
| **Datos del portal real que envejecen** (fechas de los cuatro viveros sin artículos) | Van rotulados «dato del portal a 08/12/2026»; que pasen a «Atrasado» con los días es lo que la pantalla debe enseñar |
| **Precios reales de campaña en una URL pública** | Mismo aviso que ya da `CLAUDE.md` para el despliegue; pregunta abierta 2 |
| **Descarga de CSV bloqueada por la CSP** | Se prueba con `vite preview`. Si falla, el botón enseña el CSV en un cuadro de texto copiable |
| **Texto libre nuevo** (formularios de alta, denominación de tarifa, nombre de archivo) | Longitudes máximas, validación en `domain/`, sin expresiones regulares construidas con la entrada y revisión de seguridad en esas fases |
| **Confundir solicitud, pedido a proveedor y pedido de campaña** | Prefijos distintos (`SOL`, `PED`, `CAM`), estados con nombres distintos y ambos números a la vista donde se cruzan |

## Costes

**Ninguno.** Todo es local: sin APIs de pago, sin IA en bucle y sin dependencias nuevas. El despliegue no forma parte de estas fases.

## Reglas comunes de ejecución

Quien ejecute una fase lee su fase y esta sección. Las siete primeras vienen de `continuacion.md` y siguen valiendo.

- **Puerta de cada fase:** dentro de `app/`, `npm run lint && npm run typecheck && npm test && npm run build`, más los e2e que la fase lista (`npm run e2e -- <archivo>.spec.ts`) y siempre `hilo-completo.spec.ts` y `humo.spec.ts`. El e2e completo va en las Fases 1 y 7, y como cierre si se para antes. Un commit `feat(<ámbito>): ...` en español. Sin `git push`.
- **Orden dentro de la fase:** datos de escenario → dominio y sus tests → store → interfaz → e2e → guía.
- **Capas:** `pages`/`ui` → `store` → `domain`. Ningún componente calcula totales, recuentos, estados ni vigencias: los pide a `domain/`.
- **Sin excepciones:** nada de `if` por proveedor, garden, campaña, vivero o usuario concretos. Lo que distingue a un origen (variante, sin pisos, extractor) es un campo de su fila en `data/`. Cada fase dice con qué tres casos se comprueba su regla.
- **Sin cifras escritas a mano:** importes con `formatEuros`, fechas con `formatFecha`, recuentos desde `domain/`. Los e2e calculan lo esperado con el dominio (`e2e/ayudas.ts` ya importa de `src/`). Lo que no se puede derivar vive en `data/` y se rotula en pantalla como «de demo» o «dato del portal a 08/12/2026».
- **Estado persistido:** si cambia la forma de `EstadoDemo` o del escenario, sube `ESQUEMA_ESTADO` o `VERSION_ESCENARIO` y comprueba que `store/demo.test.ts` («persistir, cambiar ESQUEMA_ESTADO y rehidratar…») sigue pasando. «Reiniciar demo» lo deja todo como al principio: cada campo nuevo se inicializa en `estadoVacio` y en `estadoInicialDesdeBase`.
- **Móvil:** toda pantalla nueva comprueba a 390 × 844 que `document.documentElement.scrollWidth <= 390` y que su acción principal queda dentro del viewport. Las tablas anchas se apilan o llevan desplazamiento propio.
- **Textos:** español de España, *sentence case*.
- **Tests existentes:** no se editan salvo los que la fase lista. Se conservan todos los `data-testid`, en particular `menu-pendientes`, `menu-catalogos`, `sidebar`, `usuario-sesion`, `contador-solicitudes`, `contador-catalogos`, `fuera-de-demo`, `tarifas-actualizadas`, `recuento-proveedores`, `fila-proveedor`, `solicitud-central`, `estado-solicitud`, `bloque-proveedor`, `total-importes`, `numero-solicitud`, `indicador-pedido` y `aviso-simulado`.
- **Menú:** una entrada se añade a `layout/menu-central.ts` (o a `MenuSocio`) en la misma fase que crea su pantalla. Nada de «Pronto» ni de enlaces a rutas que no existen. Dentro de «Menú de Central» solo un enlace contiene la palabra «Catálogos».
- **Mapa:** la fase que crea una ruta la apunta en `data/mapa-portal.ts`.
- **Acciones que no se ejecutan:** siempre con `ui/AccionDemo` («En la demo no se ejecuta. {qué haría en la implantación}»). Nunca un control desactivado sin explicación ni un botón sin efecto.
- **Datos personales:** ningún nombre, correo, teléfono o dirección reales. Correos solo `.example`; direcciones y personas, ficticias y en `data/`.
- **Permisos:** las acciones nuevas del store empiezan por `central()` o `socio()`; un garden solo lee lo suyo (misma regla que `solicitudDeGarden`).
- **Guía:** la fase añade a `docs/guia-recorrido.md` lo que indica su apartado «Guía», sin tocar las partes 1 a 4.
- **Revisión:** una pasada de `revisor` por fase; `seguridad` solo donde la fase lo indica; `qa-visual` una vez, en la Fase 7, sobre todas las pantallas nuevas.

## Calendario y orden de recorte

- **08/12 (noche):** Fases 1 y 2.
- **09/12 (mañana):** Fases 3 y 4.
- **09/12 (tarde):** Fases 5 y 6.
- **09/12 (noche) o 10/12 (primera hora):** Fase 7.
- **Línea de corte:** la Fase 7 empieza como tarde el 10/12 a las 09:00.
- **Orden de recorte si falta tiempo:** primero la 6 (Administración), después la 5 (catálogos como el importador real y fotografías) y después la 4 (cuadro de mando). Las Fases 1, 2 y 3 son el núcleo. De la Fase 7 se hace siempre el bloque de cierre; su parte de socio (novedades y pedido en curso por área) se salta la última.
- **Si se para antes de la Fase 7:** se ejecuta `npm run e2e` completo y se anota en este plan qué queda sin ruta en el mapa.

## Replanteo del 08/12 (alcance de demo) — manda sobre las Fases 2 a 7

Pablo, 08/12 por la tarde: «es una demo. Lo básico e indispensable para que funcione bien y que se vean bien
las pantallas… no hace falta sobreingeniería». Las Fases 2 a 7 de abajo quedan como **referencia de contenido**
(qué muestra cada pantalla del portal real); lo que se ejecuta son estos tres bloques y un cierre.

**Criterio:** cada pantalla del portal actual tiene su sitio en la maqueta, se ve cuidada y cuenta algo con datos
creíbles. Una pantalla = un archivo de página + una tabla de datos en `data/` si hace falta. Se persiste solo lo
que conecta a los dos lados (pedido de campaña) o lo que se ve al volver (fecha de un disponible). Lo demás es
lectura.

**Qué se relaja respecto a «Reglas comunes de ejecución»:**
- Tests: unitarios solo para funciones nuevas de `domain/`; un único spec e2e por bloque (cada ruta nueva carga,
  no desborda a 390 px, y el flujo conectado del bloque si lo hay). Puerta por bloque: lint, typecheck, unit,
  build, ese spec, `humo` e `hilo-completo`. E2e completo solo en el cierre.
- Revisión: una sola pasada de `revisor` en el cierre, sobre el diff de los tres bloques. El repaso visual lo
  hace el orquestador en el navegador tras cada bloque.
- Las acciones que el portal real tiene y la demo no necesita (altas, guardar configuración, restaurar copias,
  reenviar) van con `ui/AccionDemo` o no se pintan. Nada de formularios completos para enseñar un botón.

**Qué no se relaja:** capas (`pages` no calcula), sin cifras a mano en componentes, sin `if` por caso concreto,
sin datos personales reales, datos no derivados rotulados «de demo» o «dato del portal a 08/12/2026», menú y
mapa del portal al día, `data-testid` existentes intactos, «Reiniciar demo» lo deja todo como al principio.

### Bloque A — Socio: campañas y novedades · Central: pedidos de campaña  [x]
- `data/campanas.ts` con las dos campañas reales (MESAS TEMÁTICAS 2027, 7 propuestas; CC PRIMAVERA VERANO 2027,
  las 13 de febrero) y las composiciones leídas.
- `/socio/campanas` (dos campañas y «Tus pedidos de campaña») y `/socio/campanas/:id` (filtros, tarjetas,
  «Ver composición», cantidades, «Tu selección», enviar). Al enviar nace `CAM-AAAA-NNNN`.
- `/central/pedidos-campana`: listado con detalle desplegable. Dos pedidos de otro garden en el escenario.
- `/socio/novedades`: rejilla de artículos nuevos, derivada del catálogo; entrada desde el inicio del socio.
- Se cae: «pedido en curso por área» y `/socio/pedidos-campana/:id`.
- Desviaciones: el número `CAM-AAAA-NNNN` se deriva de `pedidosCampana.length + 1` (sin contador aparte, no se borra nada); «Mes» solo sale si la campaña tiene más de un mes en los datos (hoy ninguna); el rango de entregas de la campaña y el total de propuestas del portal (100) son dato de `data/campanas.ts`; el panel «Tu selección» va al final en móvil con un enlace «Ir a tu selección»; el garden de los dos pedidos de ejemplo es Cornellà.

### Bloque B — Central: disponibles, control de vigencia y cuadro de mando  [x]
- `data/disponibles-vivero.ts` con los seis orígenes. `/central/disponibles`: seis tarjetas (formato, última
  actualización, fotos pendientes) y «Actualizar disponible» con el cajetín simulado, que cambia la fecha.
- `/central/vigencia`: tabla con plazo de 7 días y estado derivado de la fecha.
- `/central/cuadro-mando`: cinco pestañas (Resumen, Socios, Proveedores, Campañas, Actividad) con indicadores
  y gráficos de barras propios, derivados de solicitudes, pedidos a proveedores y pedidos de campaña. «Importe»
  = mercancía neta sin porte, igual que en «Pedidos a proveedores».
- Desviaciones: solo COPLANT y POLEPLANTS existen como proveedor en la semilla (el nº de artículos de los otros cuatro no se pinta); el `id` de cada origen coincide con el id de proveedor; el cuadro de mando suma a «Actividad» un grupo propio en el menú y un acceso desde el inicio de Central; «Disponible actualizado el…» se muestra en el directorio de Planta Viva del socio; «Vence pronto» = quedan ≤ 2 días de los 7 (antigüedad 5 a 7), de modo que con las fechas del portal el 08/12 todo sale «Actualizado» y el 10/12 cuatro «Vencen pronto».

### Bloque C — Central: administración y fotografías  [x]
- `/central/usuarios` (Administradores, Proveedores, Socios; los dos últimos derivados de la semilla),
  `/central/configuracion` (correo, con valores `.example` y «Últimos envíos» derivados), `/central/rendimiento`
  y `/central/cuenta`.
- `/central/fotografias`: artículos sin foto por proveedor, derivado del catálogo, enlazado desde «Catálogos».
- Se cae: rehacer la carga como el importador real («Sustituir catálogo» / «Solo precios»); queda en el mapa
  como «fuera de esta demo».
- Desviaciones (implementación): `/central/fotografias` lista todos los proveedores con catálogo (Brico, Deco y los dos viveros de la semilla), no solo Brico y Deco, porque los cinco de Brico/Deco tienen foto en el 100 % de sus artículos y la rejilla de «sin foto» quedaría vacía; el mapa gana cuatro entradas «fuera de esta demo» con `motivo` (importador completo, importador de precios, edición de artículo, alta y baja de usuarios), que el inicio de Central en modo guiado muestra; «Últimos envíos» enseña los 12 más recientes; el recordatorio semanal cuenta los viveros con disponible «fuera de plazo».

### Cierre  [x]
Guía de recorrido con los recorridos nuevos, mapa del portal sin huecos, e2e completo, una pasada de `revisor`
y repaso visual en escritorio y a 390 px.

Cierre del 08/12: puerta completa en verde (498 unitarios, 137 e2e). El `revisor` devolvió dos bloqueantes, ya
corregidos: las campañas del socio no rotulaban el origen de sus datos («dato del portal a 08/12/2026») y el
texto de vigencia llevaba el umbral escrito a mano. También corregido: COPLANT (origen «Web») ya no pide archivo
al actualizar, doble envío de un pedido de campaña, ids del cajetín del modal y dos pasos de la guía.
Queda anotado, sin corregir: COPLANT muestra 156 fotos pendientes en «Disponibles» (dato del portal del 08/12) y
224 en «Fotografías» (catálogo de la demo, extracción del 04/12); la pantalla lo explica en una nota.

### Bloque D — Central más limpia: menú de 5 entradas e inicio de un vistazo  [x]
Pablo, 08/12 por la noche: «el menú lateral es enorme… el dashboard no lo veo claro… el administrador tiene que
entrar y ver de un vistazo». Decidido con él (cuatro preguntas, todas la opción recomendada):
- **Menú de 5 entradas:** Inicio, Pedidos, Catálogos, Cuadro de mando y Administración. Las pantallas siguen
  existiendo en sus rutas; pasan a ser pestañas dentro de su sección (Pedidos: Solicitudes · Carritos guardados ·
  A proveedores · De campaña; Catálogos: Tarifas · Disponibles · Fotografías; Administración: Usuarios · Correo ·
  Rendimiento). «Mi cuenta» se abre desde el avatar del menú.
- **Inicio de un vistazo:** cuatro cifras clave del cuadro de mando, «Por hacer hoy» (solicitudes por tramitar,
  tarifas por revisar, disponibles que vencen), áreas (Brico, Deco, Planta Viva, Campañas) con su estado, y la
  última actividad. El cuadro de mando completo no cambia.
- **Áreas que llevan a la gestión:** cada tarjeta de área abre la pantalla de Central de esa área. Sin «ver como
  socio».
- **Secundarias integradas:** el control de vigencia pasa a ser el resumen y el estado de «Disponibles»
  (`/central/vigencia` redirige allí).
- Desviaciones (implementación): las pestañas de sección se pintan en el shell de Central (también en los detalles, con la pestaña madre activa) y se ocultan solo en `/central/lotes/*` y `/central/catalogos/nueva-carga`; Usuarios conserva sus pestañas de perfil (píldoras) y la de sección es un subrayado, así que no se parecen; el inicio cita las 2 solicitudes y las 2 tarifas más antiguas/recientes en una línea (la lista de «Solicitudes por tramitar» pasa de 5 a 2 filas, con e2e actualizado); `Indicador` y la lista de actividad se extraen a `ui/` y se comparten con el cuadro de mando; nueva `domain/areas-central.ts` con su test.

Cierre del Bloque D (08/12): puerta completa en verde y `revisor` sin bloqueantes. Cambio no previsto: la
actividad reciente (inicio y pestaña «Actividad» del cuadro de mando) ya no lista las fechas de partida de los
disponibles, solo los que se actualizan durante la demo.

## Fases

### Fase 1 — Central por grupos, carritos guardados y pedidos a proveedores  [x]
- Objetivo: que Central vea su trabajo ordenado en grupos y distinga de un vistazo lo que un garden tiene a medias, lo que ha solicitado y lo que ya se ha pedido a cada proveedor.
- Antes de empezar: anota aquí el recuento real de tests (`npm test` y `npm run e2e`).
  - Recuento de partida (08/12/2026, commit `08a2673`): **440 tests unitarios** (`npm test`) y **119 e2e** (`npx playwright test --list`, 12 specs).
- Datos de escenario:
  - `data/mapa-portal.ts`: una fila por pantalla del inventario (nombre en el portal, bloque, `ruta` en la demo o `null`, y `fuera: true` para las de «Fuera de alcance»).
  - `data/escenario-demo.ts`: `Garden.direcciones` (ficticias, una predeterminada); `PlantillaSolicitud.seguimientoPedidos?: { proveedorId; estado; el }[]` con SOL-2026-0001 servido y, en 0002, un bloque servido y otro confirmado (0005 queda en «Enviado»). `VERSION_ESCENARIO` 3 → 4.
- Dominio:
  - `domain/tipos.ts`: `EstadoPedidoProveedor`, `EventoPedido`, `EstadoDemo.seguimientoPedidos`, `EstadoDemo.carritosActualizadosEl`. `ESQUEMA_ESTADO` 5 → 6.
  - Nuevo `domain/pedidos-proveedor.ts`: `numeroPedidoProveedor(s, proveedorId)` (`PED-` + la parte numérica de la solicitud + posición del bloque); `pedidosDeSolicitud(s, seguimiento, proveedores)` (solo tramitadas; un bloque sin mercancía no genera pedido); `pedidosAProveedor(estado, proveedores, filtro)` con `desde`, `hasta`, `proveedorId`, `gardenId` y `area`; `resumenPedidos(lista)` (pedidos, socios e importe); `etiquetaEstadoPedido`, `transicionesPedido` (solo hacia delante), `cambiarEstadoPedido` y `reenviarPedido` (lanzan si el pedido no existe o la transición no vale). Importes con `subtotalBloque` y `porteBloque`.
  - Nuevo `domain/carritos-guardados.ts`: `carritosGuardados(estado, productos, proveedores)` → una fila por garden y proveedor con área, número de líneas y `actualizadoEl`; `resumenCarritos(filas, area)` → socios y pedidos abiertos. Un carrito vacío no genera filas.
  - `domain/estado-inicial.ts`: inicializa los dos campos y aplica `seguimientoPedidos` del escenario con `cambiarEstadoPedido`.
- Store (`store/demo.ts`): un único `guardarCarrito` interno que escribe el carrito y su `carritosActualizadosEl` con el reloj, usado por todas las acciones que tocan el carrito; `cambiarEstadoPedido(numero, estado)` y `reenviarPedido(numero)`, solo Central.
- Interfaz:
  - Nuevo `layout/menu-central.ts` (grupos y entradas) y `layout/GrupoMenu.tsx`; `layout/MenuCentral.tsx` lo pinta; `layout/ItemMenu.tsx` gana `compacto`. Con el menú plegado, el rótulo del grupo es un separador con `title`. En esta fase: Inicio; Pedidos (Solicitudes, Carritos guardados, Pedidos a proveedores); Catálogos y disponibles (Catálogos).
  - Nuevos `ui/AccionDemo.tsx` y `ui/NotaDemo.tsx`.
  - Nueva `pages/central/CarritosGuardados.tsx` (`/central/carritos`): filtro de área como el de `Catalogos` (`?area=`), «Socios con pedidos abiertos» y «Pedidos abiertos», bloques plegables por garden con proveedor, área, líneas y última actualización. Sin importes ni cantidades. Nota fija: qué es un carrito guardado y que el borrador del escáner no aparece. Vacío por área: «No hay pedidos abiertos registrados».
  - Nueva `pages/central/PedidosProveedores.tsx`: filtros Desde, Hasta, Proveedor, Socio y Área en la URL; resumen; columnas Pedido, Fecha, Socio, Proveedor, Área, Importe, Estado y Solicitud.
  - Nueva `pages/central/DetallePedidoProveedor.tsx`: número de pedido y de solicitud (enlazada), socio, proveedor, fecha, estado y su equivalencia con el portal, dirección de envío del garden, tabla Foto, Referencia, Artículo, Cantidad, Precio neto ud. e Importe neto, pie con mercancía y porte, y seguimiento. Acciones: «Reenviar al proveedor» (pide confirmación, añade un evento y dice que no se envía correo) y «Estado del pedido» con casilla «Confirmo el cambio de estado» y «Guardar estado».
  - `pages/central/DetalleSolicitudCentral.tsx`: en una tramitada, sección «Pedidos a proveedores» con número, proveedor y estado de cada uno. `pages/socio/DetalleSolicitud.tsx`: cada bloque de una tramitada añade a `detalle` «Pedido PED-… · {estado}».
  - `pages/central/Inicio.tsx`: en modo guiado, `<details>` «Dónde está cada pantalla del portal actual». `pages/central/Catalogos.tsx`: `fuera-de-demo` se deriva del mapa y sigue empezando por «Fuera de esta demo:».
  - `router.tsx`: las tres rutas nuevas.
- No entra: exportar CSV (Fase 4), pedidos de campaña (Fase 3), sembrar carritos.
- Sin excepciones: los pedidos se comprueban con una solicitud de un bloque (0001), una de dos (0002), una sin tramitar (0003, ninguno) y un bloque a 0 en fixture (ninguno). Los carritos, con un garden con dos proveedores de la misma área, uno con proveedores de dos áreas y uno vacío.
- Tests unitarios: nuevos `domain/pedidos-proveedor.test.ts`, `domain/carritos-guardados.test.ts` y `data/mapa-portal.test.ts`; se amplían `store/demo.test.ts`, `domain/estado-inicial.test.ts` y `layout/layout.test.tsx` (grupos del menú).
- e2e: nuevo `central-pedidos.spec.ts`; `e2e/ayudas.ts` gana `sinDesbordeA390(page)`. Además `central-tramitacion`, `central-tarifas`, `areas`, `movil` y **el e2e completo**.
- Archivos previstos: `app/src/data/{mapa-portal,escenario-demo}.ts`, `app/src/domain/{tipos,estado-inicial,pedidos-proveedor,carritos-guardados}.ts`, `app/src/store/demo.ts`, `app/src/layout/{menu-central.ts,GrupoMenu.tsx,MenuCentral.tsx,ItemMenu.tsx}`, `app/src/ui/{AccionDemo,NotaDemo}.tsx`, `app/src/pages/central/{CarritosGuardados,PedidosProveedores,DetallePedidoProveedor,DetalleSolicitudCentral,Inicio,Catalogos}.tsx`, `app/src/pages/socio/DetalleSolicitud.tsx`, `app/src/router.tsx`, tests y `app/e2e/{central-pedidos.spec.ts,ayudas.ts}`, `docs/guia-recorrido.md`.
- Criterios de aceptación:
  - e2e: «Menú de Central» muestra los grupos «Pedidos» y «Catálogos y disponibles»; dentro hay un solo enlace que contiene «Catálogos» y ninguno apunta a una ruta que dé «No encontrado».
  - e2e: tras reiniciar, `/central/carritos` muestra el vacío en las tres áreas. Berroa añade un artículo de FANSA - DEROMA sin enviar; Central ve 1 socio y 1 pedido abierto, que sale con el filtro «Deco» y no con «Brico».
  - e2e: la lista de carritos de `main` no contiene «€».
  - e2e: cuando Berroa envía ese pedido, la fila desaparece de carritos y la solicitud está en la bandeja.
  - e2e: tras reiniciar, `/central/pedidos-proveedores` lista tantos pedidos como calcula `pedidosAProveedor(estadoInicial(semilla))` en el test, y el importe del resumen es la suma de las filas.
  - e2e: el detalle de un pedido muestra su número `PED-…` y el `SOL-…` de origen, y este abre la solicitud.
  - e2e: una solicitud «En revisión» no tiene pedidos; al tramitarla aparece uno por proveedor con mercancía, en «Enviado al proveedor».
  - e2e: «Guardar estado» no hace nada sin la casilla marcada; marcada, el pedido pasa a «Confirmado por el proveedor» y el garden lo lee igual en su solicitud.
  - Test: una sesión de socio no puede ejecutar `cambiarEstadoPedido` ni `reenviarPedido`.
  - Test: `cambiarEstadoPedido` lanza con un número inexistente y con una transición hacia atrás.
  - `npm test -- mapa-portal`: toda ruta no nula del mapa existe en `rutas`.
  - `npm test -- demo` pasa (reinicio por cambio de esquema) y `hilo-completo.spec.ts` pasa en guiado y en libre.
  - A 390 px no desbordan `/central/carritos`, `/central/pedidos-proveedores` ni el detalle de un pedido, y el menú abierto deja ver «Catálogos».
- Interfaz: sí. Entradas externas: no (selectores y casillas; filtros de la URL saneados contra valores conocidos).
- Revisiones: revisor + seguridad (permiso por rol y que un garden solo vea los pedidos de sus solicitudes).
- Guía: en «Qué puede hacer cada perfil», el menú de Central por grupos. Dos recorridos opcionales: «Carritos guardados» (Berroa añade sin enviar, Central lo ve, Berroa envía y pasa a la bandeja) y «Pedidos a proveedores» (de SOL-2026-0002 a sus dos pedidos, cambiar un estado y verlo como Berroa). Se reescribe la pregunta 16.
- Desviaciones (Fase 1):
  - `AccionDemo` y `NotaDemo` están creados y probados (`ui/ui.test.tsx`), pero `AccionDemo` no se usa todavía en ninguna pantalla: ninguna acción de esta fase es «de mentira» («Reenviar» y «Guardar estado» sí se ejecutan). Lo estrenan las Fases 2 y siguientes.
  - `cambiarEstadoPedido` admite saltar estados hacia delante (de «Enviado» directo a «Servido»), no solo al siguiente; lo que no admite es ir hacia atrás ni repetir el actual. Así el escenario fija «Servido» sin pasos intermedios inventados.
  - Sin la casilla «Confirmo el cambio de estado», «Guardar estado» no cambia nada y muestra un aviso («Marca … para guardarlo»), en lugar de no responder.
  - `PedidoProveedor` gana `creadoPor` (quien tramitó) para dibujar el primer evento del seguimiento (`historialPedido`). Además se añaden `pedidosDeGarden`, `equivalenciaPortal` y `fechaFiltroValida` (sanea `desde`/`hasta` de la URL) en `domain/pedidos-proveedor.ts`, y `filasDeArea` en `domain/carritos-guardados.ts`.
  - La columna «Importe» y el resumen de «Pedidos a proveedores» son la **mercancía neta sin portes** (el porte va en el detalle, con «Pendiente de confirmar» cuando no se conoce): es la definición que debe cuadrar con el cuadro de mando de la Fase 4. Total de partida: 5 pedidos, 2 socios.
  - `data/mapa-portal.ts` ya lista todas las pantallas del inventario, también las de fases posteriores (con `ruta: null` hasta que se creen), más dos de «fuera de alcance». Por eso la frase `fuera-de-demo` se deriva de **todas** las pantallas sin ruta (pendientes y fuera de alcance) y encoge fase a fase; el test de la Fase 1 solo comprueba que toda ruta no nula existe (la comprobación «cada pantalla tiene ruta o es fuera de alcance» corresponde al cierre de la Fase 7).
  - Seguimiento de partida elegido: SOL-2026-0001 servido; SOL-2026-0002, FANSA - DEROMA servido y COPLANT confirmado; SOL-2026-0005 sin seguimiento (nace «Enviado»).
  - Direcciones ficticias de los gardens en `data/escenario-demo.ts` (`Garden.direcciones`); el detalle del pedido enseña la predeterminada rotulada «Dirección ficticia de demo».

### Fase 2 — Disponibles de vivero: seis orígenes, actualización y control de vigencia  [ ]
- Objetivo: que Central encuentre los seis importadores de vivero con su forma de entrada, actualice un disponible y vea qué orígenes están al día, y que el socio lea la fecha nueva.
- Datos de escenario: nuevo `data/fuentes-disponible.ts` con las seis filas. COPLANT («Lectura directa de la web») y POLEPLANTS («Importador XLS · Vista previa», con subida manual) llevan `proveedorId`. CORMA y Sempreflora («Importador JSON · Vista previa», con su extractor; CORMA con alternativa PDF / TXT), ROYAL PLANTS («Importador PDF · Sin pisos», `sinPisos: true`) y Viveros Amoros («Importador PDF · Vista previa») llevan `portal` con la fecha, los artículos y las fotos pendientes del inventario.
- Dominio:
  - `domain/tipos.ts`: `FuenteDisponible`, `ActualizacionDisponible`, `EstadoDemo.actualizacionesDisponible`; `OverrideProducto` gana `disponible`. `ESQUEMA_ESTADO` 6 → 7.
  - Nuevo `domain/disponibles.ts`:
    - `vistaPreviaDisponible(fuente, productos)` → artículos leídos, con disponible, sin disponible, sin foto y una muestra de 8 por referencia;
    - `archivoAdmitido(variante, nombre)` (extensiones por variante; la web no pide archivo);
    - `aplicarDisponible(estado, productos, datos)` → escribe la fecha en el `override` de cada artículo del vivero con disponible y añade la actualización; lanza si la fuente no tiene proveedor en la demo o el archivo no vale;
    - `recuperarDisponible(estado, base, fuenteId)` → marca la última aplicada como recuperada y deja la fecha de la anterior aplicada o, si no hay, la de la base;
    - `PLAZO_VIGENCIA_DIAS = 7` y `vigenciaFuentes(fuentes, estado, ahora)` → última actualización, origen de la fecha (carga de la demo, tarifa vigente o portal), días y estado `actualizado` | `atrasado` | `sin_fecha`;
    - `vigenciaTarifas(proveedores, catalogos, ahora)` para Brico y Deco, con la regla de 30 días que ya existe (`tarifaAntigua`).
  - `domain/estado-inicial.ts`: `actualizacionesDisponible: []`.
- Store: `aplicarDisponible(fuenteId, archivo | null)` y `recuperarDisponible(fuenteId)`, solo Central.
- Interfaz:
  - Nueva `pages/central/Disponibles.tsx`: seis tarjetas con vivero, rótulo de la variante, última actualización con su chapa de vigencia, «Analizar disponible» y «Fotografías · faltan N» (texto; la Fase 5 lo convierte en enlace).
  - Nueva `pages/central/ImportadorDisponible.tsx` (`/central/disponibles/:fuenteId`): el bloque de entrada depende de `variante` (web: «Leer disponible de {vivero}»; JSON: extractor, instrucciones plegadas, archivo y «Analizar JSON»; XLS: «Descargar y analizar disponible» y «Subir XLS manualmente»; PDF: archivo y «Analizar disponible», con «unidades y carrys, sin pisos» si `sinPisos`). Común: vista previa con `AvisoSimulado`, «Confirmar actualización», «Recuperar copia anterior» (solo con una carga aplicada) e historial. En las fuentes sin proveedor, los botones de análisis son `AccionDemo` y una `NotaDemo` explica por qué.
  - Nueva `pages/central/ControlVigencia.tsx` (`/central/vigencia`): tabla de viveros (Vivero, Última actualización, De dónde sale la fecha, Antigüedad, Plazo, Estado, «Actualizar») y tabla de tarifas Brico y Deco con su regla de 30 días.
  - `pages/central/Inicio.tsx`: tercera lista, «Disponibles por actualizar» (atrasados y sin fecha), con `data-testid="contador-disponibles"`.
  - `pages/central/NuevaCarga.tsx`: la opción «Disponible · pronto» y su texto se sustituyen por «El disponible de un vivero se actualiza en Disponibles» (enlace).
  - Menú: «Disponibles» y «Control de vigencia». Mapa: sus rutas.
- No entra: cambiar cantidades, altas o retiradas; la página de fotografías (Fase 5); leer el contenido del archivo.
- Sin excepciones: se comprueba con COPLANT (web, con fecha), POLEPLANTS (XLS, sin fecha de partida) y una fuente sin proveedor (el análisis no se ejecuta). La vigencia, con `ahora` fijo: 7 días es «Actualizado», 8 es «Atrasado» y sin fecha es «Sin fecha registrada». Recuperar, tras una carga y tras dos.
- Tests unitarios: nuevo `domain/disponibles.test.ts`; se amplían `store/demo.test.ts` y `domain/estado-inicial.test.ts`.
- e2e: nuevo `central-disponibles.spec.ts`. Además `central-tarifas` (por `NuevaCarga`) y `movil`.
- Archivos previstos: `app/src/data/fuentes-disponible.ts`, `app/src/domain/{tipos,estado-inicial,disponibles}.ts`, `app/src/store/demo.ts`, `app/src/pages/central/{Disponibles,ImportadorDisponible,ControlVigencia,Inicio,NuevaCarga}.tsx`, `app/src/layout/menu-central.ts`, `app/src/data/mapa-portal.ts`, `app/src/router.tsx`, tests, `app/e2e/central-disponibles.spec.ts`, `docs/guia-recorrido.md`.
- Criterios de aceptación:
  - e2e: `/central/disponibles` muestra seis tarjetas y cada una el rótulo de su variante tal como está en `fuentes-disponible.ts`.
  - e2e: en COPLANT, «Leer disponible de Coplant» abre una vista previa cuyo número de artículos es el que el test cuenta en la semilla; no cambia nada hasta «Confirmar actualización».
  - e2e: tras confirmar, `/central/vigencia` muestra COPLANT «Actualizado» con 0 días, y la ficha de un artículo de COPLANT, como Berroa, dice «Disponible según vivero a» con la fecha de hoy.
  - e2e: «Recuperar copia anterior» devuelve esa ficha a la fecha de partida y el historial marca la carga como recuperada.
  - e2e: POLEPLANTS sale «Sin fecha registrada»; con un archivo `.xls` y la confirmación pasa a «Actualizado». Con un `.exe`, el análisis no arranca y lo dice.
  - e2e: en CORMA, «Analizar JSON» dice que en la demo no se ejecuta y no añade nada al historial.
  - e2e: la cantidad disponible y el tope del selector de un artículo de COPLANT son los mismos antes y después de actualizar.
  - e2e: «Reiniciar demo» deja el historial vacío y las fechas de partida.
  - Test: con `ahora` = 10/12/2026, COPLANT (02/12) está «Atrasado» con 8 días; con 09/12, «Actualizado» con 7.
  - Test: una sesión de socio no puede ejecutar `aplicarDisponible`.
  - `grep -rn "pronto" app/src/pages` no devuelve nada.
  - A 390 px no desbordan las tres pantallas nuevas y «Confirmar actualización» queda dentro del viewport.
- Interfaz: sí. Entradas externas: sí (archivo: solo nombre y tamaño).
- Revisiones: revisor + seguridad (nombre de archivo y permiso por rol).
- Guía: recorrido opcional «Actualizar un disponible» (COPLANT sale atrasado el día de la reunión; se lee, se confirma, pasa a «Actualizado» y Berroa ve la fecha). Nota: la demo cambia la fecha, no las cantidades. Pregunta 11 reescrita.

### Fase 3 — Campañas de la Central: del socio al pedido de campaña  [ ]
- Objetivo: que un garden consulte una campaña, vea la composición, elija formatos y envíe un pedido de campaña que Central recibe con el importe conocido y las líneas a confirmar.
- Datos de escenario: nuevo `data/campanas-demo.ts` con las dos campañas (nombre, filtros que ofrece y propuestas que tiene en el portal: 100 y 7) y sus 4 + 3 propuestas, con ref, familia, proveedor, entrega, formatos (`1 CC`, `½ CC`, `Mesa`), precio y su origen, composición y condición («mínimo de 2 CC…»). Un pedido de campaña histórico de Cornellà (una línea con precio y una a confirmar), creado con la misma función de envío. `VERSION_ESCENARIO` 4 → 5.
- Dominio:
  - `domain/tipos.ts`: tipos de campaña del modelo; `EstadoDemo.seleccionesCampana`, `pedidosCampana` y `contadorPedidosCampana`. `ESQUEMA_ESTADO` 7 → 8.
  - Nuevo `domain/campanas.ts`: `filtrarPropuestas(propuestas, { mes, proveedor, formato })` y `opcionesFiltro`; `fijarSeleccion` (entero entre 0 y `MAX_FORMATOS_CAMPANA`; 0 quita la línea); `resumenSeleccion` → líneas, importe conocido, líneas a confirmar y avisos de mínimo (informan, no bloquean); `textoComposicion` («7 pisos y 336 plantas»); `enviarSeleccion(estado, { gardenId, campanaId, el, por })` → congela nombre, formato, entrega y precio, numera `CAM-AAAA-NNNN`, vacía esa selección y lanza si está vacía; `resumenPedidoCampana`; `pedidosCampanaDeGarden`; `pedidosCampanaCentral(estado, { campanaId, proveedor, gardenId, desde, hasta })` y su resumen (pedidos, socios, importe conocido y líneas con precio pendiente).
  - `domain/estado-inicial.ts`: inicializa los campos y crea el pedido histórico.
- Store: `fijarSeleccionCampana`, `vaciarSeleccionCampana` y `enviarPedidoCampana`, solo socio.
- Interfaz:
  - Socio: `pages/socio/Campanas.tsx` (las dos campañas y «Mis pedidos de campaña»); `pages/socio/Campana.tsx` (filtros en la URL, «N de M propuestas», tarjetas con ref, familia, proveedor, nombre, entrega, «Ver composición», formatos, precio u «Importe a confirmar» y `− n +`; panel «Tu selección» con «Revisar pedido», desactivado y explicado si está vacía; nota «Muestra de demo: …»); diálogo de composición con `Modal` (ventana de entrega, resumen, tabla Piso, Planta, Maceta y Cantidad, condición y «Ficha del Libro Blanco» como `AccionDemo`); `pages/socio/RevisionCampana.tsx` (líneas, importe conocido, líneas a confirmar, «portes aparte» y «Enviar pedido de campaña a Jardinarium»); `pages/socio/PedidoCampana.tsx` (acuse con el número y detalle).
  - `layout/MenuSocio.tsx`: «Campañas». `pages/socio/Inicio.tsx`: bloque «Campañas de la Central» bajo las áreas. `pages/socio/Solicitudes.tsx`: una línea «Los pedidos de campaña están en Campañas».
  - Central: `pages/central/PedidosCampana.tsx` (filtros Campaña, Proveedor, Socio, Desde y Hasta; resumen; columnas Pedido, Fecha, Socio, Campaña, Proveedores e Importe conocido) y `pages/central/DetallePedidoCampana.tsx` (Ref., Propuesta, Proveedor, Formato, Cantidad, Entrega, Precio formato e Importe; pie con importe conocido, líneas pendientes y portes aparte).
  - Menú de Central: «Pedidos de campaña». Mapa: campañas del socio y pedidos de campaña.
- No entra: que Central confirme el importe de una línea, tramitación del pedido de campaña, nota libre, fotos, exportación (Fase 4).
- Sin excepciones: se comprueba con una propuesta de dos formatos (Anthurium nacional San Valentín), una a confirmar (Aromáticas y Herbbio) y una con mínimo (Especial cactus Color).
- Tests unitarios: nuevo `domain/campanas.test.ts` (incluye: en toda propuesta con composición, la suma de cantidades es `totalPlantas` y los pisos distintos son `totalPisos`); se amplían `store/demo.test.ts` y `domain/estado-inicial.test.ts`.
- e2e: nuevo `campanas.spec.ts`. Además `areas`, `socio-descubrir` y `movil` (cambian el menú y el inicio del socio).
- Archivos previstos: `app/src/data/campanas-demo.ts`, `app/src/domain/{tipos,estado-inicial,campanas}.ts`, `app/src/store/demo.ts`, `app/src/pages/socio/{Campanas,Campana,RevisionCampana,PedidoCampana,Inicio,Solicitudes}.tsx`, `app/src/pages/central/{PedidosCampana,DetallePedidoCampana}.tsx`, `app/src/layout/{MenuSocio.tsx,menu-central.ts}`, `app/src/data/mapa-portal.ts`, `app/src/router.tsx`, tests, `app/e2e/campanas.spec.ts`, `docs/guia-recorrido.md`.
- Criterios de aceptación:
  - e2e: como Berroa, «Campañas» lista las dos campañas; la de primavera muestra «N de M propuestas» con los valores que el test calcula desde `campanas-demo.ts`, y el filtro «Proveedor» reduce N a los de ese proveedor.
  - e2e: «Ver composición» de «Especial cactus Color» muestra el texto de `textoComposicion` y tantas filas como pisos; Escape cierra y la lista sigue igual.
  - e2e: con la selección vacía, «Revisar pedido» no navega y explica por qué.
  - e2e: con 2 × «Especial cactus Color» (1 CC) y 1 × «Especial Dianthus Collection» (½ CC), el panel y la revisión muestran el mismo importe conocido (2 × su precio, calculado en el test) y «1 línea con importe a confirmar».
  - e2e: al enviar sale el acuse con un número `CAM-`; la selección queda vacía y el pedido aparece en «Mis pedidos de campaña».
  - e2e: Central ve ese pedido en «Pedidos de campaña» con Berroa, el mismo importe conocido y 1 línea pendiente; el detalle muestra «Importe a confirmar» en esa línea.
  - e2e: Cornellà no ve el pedido de Berroa y su selección está vacía; «Reiniciar demo» deja solo el pedido del escenario.
  - Test: el precio del pedido no cambia si después cambia el precio de la propuesta (fixture).
  - Test: una sesión de Central no puede ejecutar `enviarPedidoCampana`.
  - A 390 px no desbordan la campaña, el diálogo, la revisión ni el detalle de Central, y «Revisar pedido» queda dentro del viewport.
- Interfaz: sí. Entradas externas: no (cantidades con botones y filtros saneados).
- Revisiones: revisor + seguridad (aislamiento entre gardens y permiso por rol).
- Guía: recorrido opcional «Campañas» (Berroa elige, ve la composición, envía; Central lo consulta). Explicar «Importe a confirmar» y que la muestra son 7 propuestas. Preguntas nuevas sobre campañas.

### Fase 4 — Actividad: cuadro de mando con sus definiciones  [ ]
- Objetivo: que Central vea cuánto se ha pedido, quién y a quién, con cada indicador explicado, y pueda llevarse las listas en CSV.
- Dominio:
  - Nuevo `domain/cuadro-mando.ts` sobre `pedidosAProveedor`, `carritosGuardados` y, si existe la Fase 3, `pedidosCampanaCentral`: `rangoPorDefecto(estado, hoy)` (del primer pedido a hoy), `indicadoresResumen`, `evolucionMensual`, `distribucionPorArea`, `comprasPorSocio`, `importePorProveedor`, `resumenCampanas`, `actividadPorSocio`, `comprasPorProveedor` (ordenable) y `DEFINICIONES` (un texto por indicador).
  - Definición única de importe: mercancía neta de los pedidos a proveedores, sin IVA ni portes, por fecha de tramitación. Campañas aparte, como importe conocido.
  - Nuevo `domain/csv.ts`: `aCsv(cabeceras, filas)` con `;`, coma decimal, comillas escapadas y celdas que empiezan por `=`, `+`, `-` o `@` neutralizadas.
- Interfaz:
  - Nueva `pages/central/CuadroMando.tsx` (`/central/cuadro-mando`): filtros Desde, Hasta, Socio, Proveedor y Área en la URL; cinco vistas como enlaces con `?pestana=` (Resumen, Socios, Proveedores, Campañas y Actividad), sin `role="tab"`. Cada indicador lleva «Cómo se calcula». Barras con CSS. En «Actividad», nota sobre accesos, páginas y búsquedas. «Año anterior» no se pinta.
  - Nuevo `ui/descargar.ts` y botón «Exportar CSV» en el cuadro de mando, en «Pedidos a proveedores» y en «Pedidos de campaña».
  - Menú: grupo «Actividad» con «Cuadro de mando». `pages/central/Inicio.tsx`: enlace «Ver el cuadro de mando». Mapa: su ruta.
- No entra: detalle por socio o por proveedor al pulsar su nombre, gráficos con librería, registro de navegación.
- Sin excepciones: se comprueba sin filtros, con un socio, con un proveedor presente en dos solicitudes y con un rango que deja fuera la primera tramitada. Si la Fase 3 no se ha hecho, la vista «Campañas» enseña su vacío.
- Tests unitarios: nuevos `domain/cuadro-mando.test.ts` (cuadres de la métrica 4) y `domain/csv.test.ts`.
- e2e: nuevo `central-actividad.spec.ts` y `csp.spec.ts`.
- Archivos previstos: `app/src/domain/{cuadro-mando,csv}.ts`, `app/src/ui/descargar.ts`, `app/src/pages/central/{CuadroMando,PedidosProveedores,PedidosCampana,Inicio}.tsx`, `app/src/layout/menu-central.ts`, `app/src/data/mapa-portal.ts`, `app/src/router.tsx`, tests, `app/e2e/central-actividad.spec.ts`, `docs/guia-recorrido.md`.
- Criterios de aceptación:
  - e2e: tras reiniciar, «Importe a proveedores», «Pedidos cursados» y «Socios compradores» muestran lo que el test calcula con el dominio.
  - e2e: filtrar por Berroa cambia los tres a los valores calculados para ese garden, y la URL conserva el filtro al recargar.
  - e2e: cada indicador del resumen tiene su definición a la vista o a un clic.
  - e2e: tras tramitar una solicitud nueva de dos proveedores, «Pedidos cursados» sube en 2 y el importe sube en la suma de sus dos subtotales.
  - e2e: «Exportar CSV» en «Pedidos a proveedores» dispara una descarga con tantas líneas como filas más la cabecera, sin violaciones de CSP.
  - Test: el importe del resumen coincide con `resumenPedidos` para el mismo filtro y con la suma de `subtotalBloque` de los bloques tramitados con mercancía.
  - Test: `aCsv` escapa `;`, comillas y saltos de línea, y antepone `'` a una celda que empieza por `=`.
  - A 390 px el cuadro de mando no desborda en ninguna de sus cinco vistas.
- Interfaz: sí. Entradas externas: sí (fechas en la URL y contenido que acaba en un CSV).
- Revisiones: revisor + seguridad (parámetros de la URL e inyección de fórmulas en CSV).
- Guía: recorrido opcional «Cuadro de mando» y la definición de importe que usa la demo. Pregunta nueva sobre qué definición quiere Jardinarium.

### Fase 5 — Catálogos Brico y Deco como el importador real, y fotografías  [ ]
- Objetivo: que la carga de tarifa ofrezca lo que ya ofrece el importador del portal y que Central vea qué fotos faltan en cada proveedor.
- Dominio:
  - `domain/tipos.ts`: `Lote.tipoActualizacion` y `Lote.denominacion`. `ESQUEMA_ESTADO` + 1.
  - `domain/lote-simulado.ts`: `crearLote` los acepta (por defecto `completa` y `null`; denominación recortada a 60 caracteres); `generarFilas` e `iniciarRevision` reciben `soloPrecios` y, con él, no generan altas.
  - `domain/catalogo-vista.ts`: `textoCatalogoActual(version, lote, articulos)` (denominación, fecha y artículos) y `fechasDeVersion` (fecha del documento, de la carga y de la publicación).
  - Nuevo `domain/fotos.ts`: `recuentoFotos(productos, proveedorId)` → con foto y sin foto; `referenciasSinFoto`; `fotosPendientesDeFuente(fuente, productos)` (derivado si hay proveedor; del inventario si no).
- Interfaz:
  - `pages/central/NuevaCarga.tsx`: «Denominación de la tarifa», «Tipo de actualización» («Sustituir catálogo completo» o «Actualizar únicamente precios»), «Descargar plantilla» (CSV de cabeceras con `ui/descargar.ts`; se crea aquí si la Fase 4 no se hizo) y «Cómo preparar las fotografías», plegado, con las reglas del importador real.
  - `pages/central/CatalogoProveedorCentral.tsx`: «Catálogo actual» con denominación, fecha y artículos; «Fotografías · faltan N»; en el historial, las tres fechas de cada versión y «Recuperar versión anterior» como `AccionDemo`.
  - `pages/central/Catalogos.tsx`: en cada fila, «Faltan N fotos», que abre las fotografías del proveedor.
  - Nueva `pages/central/Fotografias.tsx` (`/central/fotografias` y `/central/fotografias/:proveedorId`): recuentos, orden de prioridad de las fuentes, «Web del proveedor» con su casilla de autorización y «Guardar web», «Completar fotos que faltan», «Fotografías del catálogo PDF» (todo ello `AccionDemo`) y «Referencias sin fotografía (N)» con sus artículos. Nota: la demo no distingue foto original de genérica.
  - `pages/central/Disponibles.tsx`: «Fotografías · faltan N» pasa a ser enlace. Mapa: fotografías.
- No entra: revertir de verdad una versión, editar un artículo publicado, asignar o buscar fotos.
- Sin excepciones: «solo precios» se comprueba con FANSA - DEROMA (tiene altas reservadas), con un vivero y con un proveedor sin altas (mismo resultado en ambos modos). Los recuentos de fotos, con COPLANT, un proveedor sin faltantes y una fuente sin proveedor.
- Tests unitarios: `domain/lote-simulado.test.ts`, `domain/catalogo-vista.test.ts` y nuevo `domain/fotos.test.ts`. Los tests que llaman a `crearLote` sin los campos nuevos siguen valiendo.
- e2e: nuevo `central-catalogos-real.spec.ts`. Además `central-tarifas` e `hilo-completo` (el camino por defecto no cambia).
- Archivos previstos: `app/src/domain/{tipos,estado-inicial,lote-simulado,catalogo-vista,fotos}.ts`, `app/src/store/demo.ts`, `app/src/pages/central/{NuevaCarga,CatalogoProveedorCentral,Catalogos,Fotografias,Disponibles}.tsx`, `app/src/data/mapa-portal.ts`, `app/src/router.tsx`, tests, `app/e2e/central-catalogos-real.spec.ts`, `docs/guia-recorrido.md`.
- Criterios de aceptación:
  - e2e: con «Actualizar únicamente precios», la revisión de FANSA - DEROMA muestra 0 altas y los cambios que el test calcula con `generarFilas`; con «Sustituir catálogo completo», las cifras de la guía no cambian.
  - e2e: la denominación escrita aparece en la ficha del proveedor tras publicar, junto a la fecha y el número de artículos.
  - e2e: «Faltan N fotos» de COPLANT coincide con los artículos publicados sin imagen que el test cuenta en la semilla y con el número de «Referencias sin fotografía».
  - e2e: «Recuperar versión anterior» dice que en la demo no se ejecuta y la versión vigente no cambia.
  - e2e: «Descargar plantilla» dispara una descarga sin violaciones de CSP.
  - Test: una denominación de más de 60 caracteres se recorta, y una con `<` se muestra como texto.
  - `npm test -- auditoria-cifras` sigue pasando sin tocar el test.
  - A 390 px no desbordan `/central/fotografias/:proveedorId` ni la carga con los campos nuevos.
- Interfaz: sí. Entradas externas: sí (denominación).
- Revisiones: revisor + seguridad (texto libre).
- Guía: en la parte 1, una frase: la carga ofrece denominación y tipo de actualización, y el recorrido usa los valores por defecto. Recorrido opcional «Fotografías». Pregunta 8 ampliada con la reversión.

### Fase 6 — Administración: usuarios, configuración de correo, rendimiento y mi cuenta  [ ]
- Objetivo: que estén las cuatro pantallas de administración del portal con sus campos, sin datos reales y sin fingir que guardan.
- Datos de escenario: nuevo `data/escenario-admin.ts` con dos administradores ficticios más (no pueden entrar), la configuración de correo de demo (remitente «Jardinarium», correo `.example`, puerto 587, STARTTLS), las mediciones de rendimiento de demo y el teléfono ficticio de cada usuario.
- Dominio:
  - Nuevo `domain/usuarios.ts`: `usuariosPorPerfil(perfil, base, texto)` → administradores (escenario); proveedores (los de la base más las fuentes sin proveedor, con usuario y correo derivados del identificador, estado y catálogo vigente o «Sin catálogo en la demo»); socios (gardens y sus usuarios). `nombreAcceso(nombreTienda)`. `validarAltaProveedor` y `validarAltaSocio` → errores por campo (obligatorios, correo, código postal de 5 cifras, importes con `importeDesdeTexto`, una sola dirección predeterminada, longitudes máximas).
  - Nuevo `domain/correo.ts`: `registroEnvios(estado, base)` → una fila por hecho: solicitud creada (al garden y a Central), solicitud tramitada (al garden), pedido enviado o reenviado al proveedor y, si existe la Fase 3, pedido de campaña (al garden y a Central). Fecha, destino, asunto y estado «Aceptado». `destinoReenvio(estado, numero)` para «Reenviar confirmación al socio».
- Interfaz:
  - `pages/central/Usuarios.tsx`: vistas Administradores, Proveedores y Socios como enlaces con `?perfil=`, buscador, contador y sus columnas. «Editar» es `AccionDemo`.
  - `pages/central/NuevoUsuario.tsx`: formulario de proveedor (nombres, correo y teléfono de pedidos, enlaces, autorización de fotos, descripción, logotipo como `AccionDemo`, tipo, estado, modalidad de venta, zonas, mínimos y portes, nombre de acceso generado) y de socio (nombre de acceso, nombre comercial, correo, responsable, teléfono y varias direcciones con una predeterminada). Al enviar valida y, sin errores, dice que en la demo no se crea el usuario.
  - `pages/central/Configuracion.tsx`: campos de correo, recordatorio semanal de disponibles atrasados (enlaza al control de vigencia si existe), «Enviar prueba a mi correo», «Reenviar confirmación al socio» por número y «Últimos envíos» con la definición de «Aceptado».
  - `pages/central/Rendimiento.tsx`: los cuatro bloques del portal con sus controles como `AccionDemo` y la tabla de mediciones de demo, con unidad, origen y alcance.
  - `pages/central/MiCuenta.tsx`: nombre, correo y teléfono del usuario en sesión y cambio de contraseña; «Guardar cambios» es `AccionDemo`. `layout/Shell.tsx`: en Central, el nombre del pie enlaza a «Mi cuenta» (se conserva `usuario-sesion`).
  - Menú: grupo «Administración». Mapa: sus rutas.
- No entra: guardar nada, permisos por usuario, subida de logotipo, mediciones reales.
- Sin excepciones: el registro se comprueba con una solicitud recibida (2 envíos), una tramitada de dos proveedores (suma el aviso al garden y uno por pedido) y un reenvío. La validación, con un alta vacía, una con correo mal formado y una correcta, en los dos formularios.
- Tests unitarios: nuevos `domain/usuarios.test.ts` y `domain/correo.test.ts`; `layout/layout.test.tsx` (enlace a «Mi cuenta»).
- e2e: nuevo `central-administracion.spec.ts`. Además `humo` y `movil`.
- Archivos previstos: `app/src/data/escenario-admin.ts`, `app/src/domain/{usuarios,correo}.ts`, `app/src/pages/central/{Usuarios,NuevoUsuario,Configuracion,Rendimiento,MiCuenta}.tsx`, `app/src/layout/{Shell.tsx,menu-central.ts}`, `app/src/data/mapa-portal.ts`, `app/src/router.tsx`, tests, `app/e2e/central-administracion.spec.ts`, `docs/guia-recorrido.md`.
- Criterios de aceptación:
  - e2e: los contadores de las tres vistas de «Usuarios» son los que el test calcula con `usuariosPorPerfil`, y el buscador filtra por nombre.
  - e2e: enviar vacío el alta de proveedor marca los obligatorios; con datos válidos dice que no se crea y el contador no cambia.
  - e2e: en el alta de socio se añade una segunda dirección y, al marcarla como predeterminada, la primera deja de serlo.
  - e2e: «Últimos envíos» tiene tantas filas como `registroEnvios(estadoInicial(semilla))`; cuando Berroa envía una solicitud aparecen sus dos filas con el número de la solicitud.
  - e2e: «Reenviar confirmación al socio» con un número que existe nombra al garden destinatario; con uno que no existe, lo dice.
  - e2e: ninguna dirección de correo de las cinco pantallas termina en algo distinto de `.example`.
  - e2e: `/acceso` sigue mostrando 3 botones «Entrar como».
  - Test: cada fila del registro corresponde a un evento existente y no hay evento de esos tipos sin fila.
  - A 390 px no desbordan las cinco pantallas y el botón de envío de cada formulario queda dentro del viewport.
- Interfaz: sí. Entradas externas: sí (formularios).
- Revisiones: revisor + seguridad (formularios, datos personales y que nada se guarde).
- Guía: «Administración» en «Qué puede hacer cada perfil», con la advertencia de que valida pero no guarda. Preguntas nuevas sobre usuarios y correo.

### Fase 7 — Socio: novedades y pedido en curso por área · cierre  [ ]
- Objetivo: completar la bienvenida del socio y dejar guía, mapa y pruebas alineados con lo que se enseña.
- Parte de socio (se salta la última si falta tiempo):
  - Nuevo `domain/novedades.ts`: `novedadesPortal(estado, base, hoy)` reúne, con fecha, los hechos que existan en el código: tarifa nueva publicada (versión > 1), catálogo o disponible con fecha (versión vigente), disponible actualizado (Fase 2) y campaña abierta (Fase 3). Cada una con tipo, área, fecha y destino. La más reciente primero.
  - Nueva `pages/socio/Novedades.tsx` (`/socio/novedades`): lista con filtros por tipo y área. `pages/socio/Inicio.tsx`: bajo «Tarifas actualizadas», enlace «Ver todas las novedades» (el bloque y su `data-testid` no cambian).
  - `domain/carrito.ts`: `pedidoEnCursoPorArea(bloques, proveedores)` → líneas, proveedores y mercancía por área. `pages/socio/Directorio.tsx`: si el área tiene líneas, banda «Pedido en curso de {área}: N líneas · importe de mercancía» con «Continuar». `pages/socio/Inicio.tsx`: «Pedido en curso» desglosa las líneas por área. `pages/socio/Solicitudes.tsx`: la descripción aclara que aquí están las solicitudes enviadas y que el pedido en curso está en «Mi pedido».
  - Tests: nuevo `domain/novedades.test.ts`; `domain/carrito.test.ts`. e2e: nuevo `socio-novedades.spec.ts`.
- Parte de cierre (siempre):
  - `docs/guia-recorrido.md`: repaso completo. Las partes 1 a 4 no cambian salvo el menú de Central. «Qué puede hacer cada perfil» y «Qué validar con Jardinarium» quedan al día con las preguntas de este plan. Nuevo apartado «Qué pantalla del portal es cada pantalla de la demo», generado a partir del mapa.
  - `data/mapa-portal.ts`: ninguna fila sin ruta salvo las marcadas `fuera`. `fuera-de-demo` refleja el resultado.
  - `CLAUDE.md`: estructura (grupos de Central, campañas), la puerta con `typecheck` y una línea sobre `data/` de escenario.
  - Este plan: fases marcadas, desviaciones y lo que se haya saltado.
  - `qa-visual`: pase de todas las pantallas nuevas a 1280 px y a 390 px, y el recorrido guiado completo.
- Archivos previstos: `app/src/domain/{novedades,carrito}.ts`, `app/src/pages/socio/{Novedades,Inicio,Directorio,Solicitudes}.tsx`, `app/src/data/mapa-portal.ts`, `app/src/router.tsx`, tests, `app/e2e/socio-novedades.spec.ts`, `docs/guia-recorrido.md`, `docs/plan/ampliacion-portal.md`, `CLAUDE.md`.
- Criterios de aceptación:
  - e2e: tras reiniciar, `/socio/novedades` lista tantas novedades como calcula el dominio y cada enlace abre una pantalla con contenido.
  - e2e: tras publicar la tarifa v2 del guion, la primera novedad es la de FANSA - DEROMA y abre su catálogo con `novedades=1`.
  - e2e: con un artículo de FANSA - DEROMA en el pedido, `/socio/deco` muestra la banda con 1 línea y el mismo importe que `indicador-pedido`; `/socio/brico` no la muestra.
  - e2e: en `/socio`, `getByRole('search')` sigue devolviendo exactamente 1.
  - `cd app && npm run lint && npm run typecheck && npm test && npm run build && npm run e2e` termina con código 0.
  - `npm run e2e -- movil.spec.ts` pasa 3 veces seguidas y `npm run e2e -- hilo-completo.spec.ts` pasa en guiado y en libre.
  - `npm test -- mapa-portal`: 0 filas sin ruta fuera de las marcadas `fuera`.
  - Los tres `grep` de la métrica de éxito (importes, correos y controles muertos) no devuelven nada.
  - Cada rótulo entre comillas angulares añadido a la guía existe en `app/src` (muestra de 20 con `grep`, anotada en el informe).
  - `du -sh app/dist` ≤ 12 MB y el JS principal ≤ 400 KB gzip.
- Interfaz: sí. Entradas externas: no.
- Revisiones: revisor + qa-visual.
- Guía: es la propia tarea de cierre.

## Preguntas abiertas

Para el orquestador. Ninguna bloquea: cada una tiene un supuesto aplicado. Si la respuesta es otra, cambia la fase indicada.

1. **¿Se siembra un pedido en curso para que «Carritos guardados» no arranque vacío?** Supuesto: no. Sembrarlo obliga a cambiar tres aserciones que hoy exigen carritos vacíos tras reiniciar y puede cruzarse con los e2e que entran como Cornellà. Afecta a la Fase 1.
2. **¿Se usan los cuatro precios de campaña que se leen en las capturas del inventario?** Supuesto: sí, rotulados como del portal. Alternativa: inventarlos todos. Cuenta para el aviso de `CLAUDE.md` sobre una URL pública. Afecta a la Fase 3.
3. **Los cuatro viveros sin artículos (CORMA, ROYAL PLANTS, Sempreflora y Viveros Amoros), ¿solo en Central?** Supuesto: sí. Llevarlos al directorio del socio como «sin catálogo en la demo» cambia recuentos que hoy comprueban tests. Afecta a la Fase 2.
4. **¿Basta con que actualizar un disponible cambie la fecha y no las cantidades?** Supuesto: sí. Cambiarlas exige una regla nueva para los pedidos en curso que superen el disponible. Afecta a la Fase 2.
5. **Menú de Central: ¿barra lateral agrupada (11 entradas en 4 grupos) o 5 entradas con pestañas dentro?** Supuesto: barra agrupada. Afecta a la Fase 1.
6. **¿Las altas de usuario deben quedar en la lista durante la sesión?** Supuesto: no; se validan y se explica. Afecta a la Fase 6.
7. **¿«Recuperar versión anterior» de una tarifa puede quedarse en botón explicado?** Supuesto: sí. Afecta a la Fase 5.
8. **Línea de corte:** si el 10/12 a las 09:00 no se han empezado las Fases 4, 5 o 6, ¿se saltan sin consultar, en el orden 6, 5, 4? Supuesto: sí.
9. **¿Se suben a git `docs/inventario-portal-actual/` y `docs/auditoria-ux-2026-12-08/`?** Hoy están sin seguimiento. Este plan los enlaza y no los modifica.

## Preguntas abiertas para Jardinarium

Salen de esta ampliación y se añaden a «Qué validar con Jardinarium el 10/12» de la guía.

**Pedidos**
1. ¿Qué es «Tramitada» en su operación: Central cursa un pedido a cada proveedor, o solo valida y el pedido lo emite el sistema? La demo genera un pedido por proveedor con mercancía.
2. ¿Qué estados necesita un pedido a proveedor y quién los cambia? La demo usa Enviado, Confirmado y Servido en lugar de Procesando y Completado.
3. Al cambiar el estado o reenviar, ¿a quién se avisa? ¿Debe el garden ver el estado de cada pedido, como en la demo?
4. ¿Debe Central ver importes y cantidades de los carritos guardados, o solo que existen, como hoy?
5. «Pedidos abiertos» por área en el portal y «pedido en curso» único en la demo: ¿el garden trabaja con un pedido por área o por proveedor? ¿Qué significa «pasar a pedidos abiertos» desde el escáner?
6. ¿Hace falta una dirección de entrega elegible por centro al revisar la solicitud?

**Campañas**
7. ¿Un pedido de campaña es un circuito aparte, como en la demo, o debe acabar en el mismo pedido que el resto?
8. ¿Quién confirma un «Importe a confirmar» y cuándo? ¿Lo ve el garden antes de que se sirva?
9. El mínimo de 2 CC combinable con un CC de selección libre: ¿bloquea el envío o lo revisa Central?
10. ¿Las campañas necesitan tramitación y estados como las solicitudes?

**Catálogos y disponibles**
11. ¿Quién actualiza cada disponible y cada cuánto? ¿El plazo de 7 días vale para los seis viveros?
12. Cuando un disponible baja y un garden ya tiene esa planta en su pedido, ¿qué debe pasar?
13. ¿Qué fecha manda para la vigencia: la del documento, la de la carga o la de la publicación?
14. ¿Una foto ausente bloquea la publicación? ¿Quién la resuelve y con qué permisos de uso?
15. ¿La edición directa de un artículo debe convivir con la publicación por versiones? ¿Hace falta revertir una tarifa publicada?
16. ¿Los seis importadores de vivero se mantienen tal cual o se quiere un circuito común de revisión como el de las tarifas?

**Actividad y administración**
17. ¿Qué definición de importe quieren en el cuadro de mando: con o sin portes, y descontando o no las devoluciones? El portal usa dos según la pestaña.
18. ¿Necesitan el registro de accesos, páginas y búsquedas por garden, o basta con pedidos e importes?
19. ¿Quién da de alta a proveedores y gardens, y qué campos son obligatorios? ¿Rendimiento y configuración de correo son para Central o para quien mantiene el portal?
