# Portal B2B Jardinarium · Diagnóstico para el wireframe navegable

4 de diciembre de 2026 · Reunión de contraste: jueves 10 de diciembre, 14:00–15:00.

## Dudas y supuestos

- **Supuesto:** el entregable es un wireframe navegable para la reunión del 10, no un producto. No tiene backend y guarda el estado en `localStorage`.
- **Supuesto:** los datos son ficticios pero verosímiles, como la opción «demo con datos ficticios» de la propuesta V1, y se marcan como tales.
- **Duda:** no se sabe qué hace el prototipo interno que Jardinarium enseñará. El wireframe tiene que poder compararse recorriendo el mismo ejemplo.
- **Duda:** «Pedidos abiertos» solo se auditó con una cuenta de administrador. Aún no se sabe cómo lo ve un socio real.
- **Duda:** quedan por decidir el número de solicitud (uno o uno por proveedor), qué precio ve el garden y si se puede publicar una tarifa parcialmente. En el wireframe se elige una opción y se señala como «a validar».

## Qué es el proyecto

Jardinarium (la central de compras) recibe tarifas y disponibles de proveedores y viveros en formatos variables (XLSX, PDF con tablas, PDF escaneado, fotos). Central las normaliza y las publica. Los gardens asociados buscan, preparan cantidades y envían una **solicitud** que Central tramita. El wireframe tiene que enseñar esos dos recorridos **conectados**: lo que publica Central es lo que compra el socio, y lo que pide el socio es lo que tramita Central.

## Qué hay en la mesa (verificado)

| Material | Estado | Veredicto |
|---|---|---|
| Dossier de Codex (6 informes) | Riguroso y bien documentado, pero muy prudente: casi todo queda «por validar» | Sirve como fuente de requisitos y como guion para el 10. No sirve como diseño |
| 26 HTML de Stitch | Estáticos, con Tailwind por CDN y unos 9 MB (imágenes en base64). Ningún enlace funciona. Las cifras no cuadran (el pedido de la 25 dice 140 uds y las líneas suman 144) | **Muy aprovechables como sistema visual** (tokens, shell, tablas, fichas). El código no se reutiliza |
| Pantallas 16–20 de Stitch (carrito, revisión, pedidos abiertos, detalle, histórico) | **No existen** | Hay que diseñarlas de cero. Es justo el corazón del recorrido del socio |
| Pantalla 24 de Stitch (importación) | Pensada para el proveedor, sin cajetín de subida ni procesamiento | Es la mejor base para la revisión de Central: se mueve a Central y se completa |
| Sistema de diseño de Stitch | Completo: colores, Inter, 260/64 px, 8 px, radios 8–16 | Se usa como base. El verde de marca `#006641` (logo) va en cabecera y marca |
| Propuesta GD-JAR-01 V1 (PDF) | 16 páginas, «propuesta para revisión» | Define el alcance del piloto: 3 proveedores, 2 gardens, estados Recibida → En revisión → Tramitada y dos bandejas de Central |
| Proyectos vecinos (Berroa, Click & Collect, HerbaQuiz, Cornellà) | Línea retail (B2C), no este portal | Solo como referencia. HerbaQuiz confirma el stack habitual: React 19 + Vite + TS |

## Portal actual (WordPress + WooCommerce + WCFM)

**Lo que sirve, que se conserva como concepto en el wireframe:**
- Dos verticales que el socio ya reconoce: **Brico/Deco** y **Planta Viva**, cada una con catálogos, búsqueda global y pedidos abiertos.
- Directorio de proveedores y viveros con **fecha de actualización** (y el estado «no registrada»).
- Búsqueda por nombre, referencia o EAN, con filtro por proveedor.
- **Múltiplos de compra**: maceta en cajas de 24 y ciclamen en 12, con equivalencias de 4 cajas por piso y 7 pisos por carry.
- Carrito con el proveedor en cada línea.
- Plugins propios: pedidos por proveedor, edición de pedidos abiertos, portes en pedidos pendientes. Indican reglas de negocio que el wireframe debe reflejar (portes y mínimo por proveedor).

**Lo que no sirve o contradice el piloto:**
- **Checkout genérico de WooCommerce** (pago, envío, facturación). En el piloto no se paga: se envía una *solicitud a Central*.
- La portada dice «haz tus pedidos directamente a cada proveedor», pero el piloto canaliza todo por Central.
- Tienda general con 4.759 productos mezclados, sin el contexto del socio.
- «Pedidos abiertos» da un error de acceso con la cuenta de administrador.
- El icono del carrito apunta a Brico aunque hayas añadido una planta.
- Hay cinco estilos visuales distintos (Storefront, WCFM, checkout, campañas, portada) y la barra móvil tapa contenido.
- **No hay ningún flujo de importación**: la importación de WCFM pide la versión Ultimate. El trabajo de Central hoy es manual, y ese es el dolor que vende el proyecto.

**Lo que se puede conectar (en el wireframe, simulado):**
1. Central publica la tarifa v2 → el catálogo del socio cambia de precio y aparecen la etiqueta «Novedad» y la fecha de vigencia.
2. El socio envía una solicitud → aparece en la bandeja «Solicitudes de compra» de Central con contador.
3. Central cambia el estado o ajusta una línea → el socio lo ve en «Mis solicitudes», con su historial.
4. Una solicitud enviada conserva el precio que se vio aunque después se publique una tarifa nueva.
5. Un segundo garden no ve las solicitudes del primero (aislamiento).

## Riesgos

- **Plazo:** quedan 6 días hasta la reunión. Hay que priorizar el hilo completo antes que la cantidad de pantallas.
- **Coherencia de datos:** es lo que pides explícitamente. Todos los totales salen de las líneas, las cantidades respetan los múltiplos y la disponibilidad limita lo que se puede pedir (o avisa).
- **Se puede confundir con un producto real:** por eso hay que marcar «Demo con datos ficticios» y dar un botón para reiniciar la demo.
- Copiar a ciegas los HTML de Stitch arrastraría sus 9 MB y sus incoherencias. Se reconstruye con sus tokens.

## Lo que Codex dejó como siguiente paso

Enlazar el recorrido del socio (03 → listados → ficha → 16–20) y el de Central (05 → bandejas → cajetín → procesamiento → revisión 24 → publicación). Después, una pasada con datos de prueba (tarifa vigente, actualización con imágenes por separado, una fila con unidad dudosa, un pedido con dos proveedores y planta en cajas, lista vacía y error de carga) y el contraste con el prototipo interno el 10.
