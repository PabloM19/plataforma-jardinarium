# Guía de recorrido de la demo · Portal B2B Jardinarium

Para la reunión del 10/12/2026, 14:00. Qué pulsar y qué se ve, paso a paso. Lo que va entre comillas angulares es el rótulo exacto de la pantalla (cuando lleva un número o un nombre variable, se indica con el valor de este recorrido).

## Dudas y supuestos

- Los recorridos opcionales «Campañas de la Central», «Disponibles y vigencia», «Cuadro de mando» y «Administración y fotografías» se escribieron leyendo las páginas y calculando los importes con el dominio; no incluyen estados de vigencia que dependan del día. No se han ensayado en pantalla.
- Rótulos, rutas y cifras comprobados el 08/12/2026 contra el código de la demo (rama `simplificacion-flujos`). Las cifras salen del dominio con la semilla real (`app/src/domain/auditoria-cifras.test.ts`) y de los e2e. El 08/12/2026 se siguió la guía entera en pantalla (escritorio a 1280 px y el recorrido guiado a 390 px) y las cifras coinciden. Si algo no coincide el día de la reunión, manda la pantalla.
- Las cifras de la parte 1 a la 4 valen para **el camino recomendado**: aceptar solo las filas sin incidencia, sin validar el precio con incidencia (el +24 % de «Cubo Gypse 28 cm. Gris») y pedir 2 cajas de «Bol Arrozal 32 cm.» de FANSA - DEROMA. Si se decide otra cosa durante el recorrido, cambian: abajo se indica cuánto.
- Los precios, los pedidos mínimos y los portes son condiciones de demo, no las del contrato. Vienen rotulados así en pantalla.
- Los datos de los archivos que se cargan son de ejemplo: la demo no lee su contenido.
- Todo lo que dice «a validar» está recogido al final, en «Qué validar con Jardinarium el 10/12».

## Antes de empezar

1. **Pulsa «Reiniciar demo» y confirma con «Sí, reiniciar».** Está en la barra oscura de arriba. Hazlo justo antes de la reunión y antes de cada ensayo.
   - Por qué: la demo guarda todo en el navegador. Un ensayo previo deja la tarifa en v2, solicitudes enviadas y pedidos a medias; el recorrido ya no saldría igual (el primer paso estaría hecho y la nueva solicitud sería SOL-2026-0007 en vez de SOL-2026-0006).
   - Qué hace: restaura las solicitudes del escenario, las tarifas v1 y las cargas, vacía los pedidos de todos los gardens y cierra la sesión. Conserva el modo (Guiado o Libre).
2. **Ten a mano un archivo cualquiera** (PDF, Excel o foto). El cajetín lo pide, pero solo lee el nombre, el tamaño y el tipo. Mejor dos archivos: se ve que se reúnen varios originales.
3. **Elige el modo en la barra oscura.**
   - «Guiado»: aparece el «Guion de la demo» (4 pasos, con «Ir» en cada uno) y el desplegable «Perfil» para saltar de usuario sin pasar por el acceso. El guion arranca plegado: pulsa el chevrón (Desplegar el guion) para ver los cuatro pasos. Los pasos se marcan solos cuando haces la acción.
   - «Libre»: sin guion ni desplegable. Para cambiar de usuario, pulsa «Cerrar sesión» (icono de salida en el pie del menú lateral) y entra de nuevo desde la pantalla de acceso.
   - Esta guía sirve para los dos. Donde dice «cambia a», en guiado usa el desplegable «Perfil»; en libre, «Cerrar sesión» y «Entrar en la demo» y el botón «Entrar como» del perfil que toque.
4. **Entra desde la pantalla de acceso.** La pantalla es un acceso limpio («Acceder al portal»). Pulsa «Entrar en la demo» y se despliegan tres botones, un clic cada uno. Los usuarios se identifican por organización y cargo, nunca por nombre de persona:

| Botón (dentro de «Entrar en la demo») | Quién es | Correo del formulario | Qué ve |
|---|---|---|---|
| «Entrar como Central» | Compras y tramitación, Central de compras | `central@jardinarium.example` | Solicitudes de todos los gardens y las tarifas de los proveedores |
| «Entrar como Berroa» | Responsable de compras, Berroa Garden | `compras@berroagarden.example` | El catálogo y solo las solicitudes de Berroa |
| «Entrar como Cornellà» | Jefe de sección de planta, Jardinarium Garden Cornellà | `planta@gardencornella.example` | El catálogo y solo las solicitudes de Cornellà |

El formulario de correo también vale: la contraseña es `demo` (o cualquier otra).

En el móvil los rótulos de la barra se acortan: «Reiniciar demo» es «Reiniciar», el desplegable de perfil no lleva la etiqueta «Perfil» y ofrece «Berroa», «Cornellà» y «Central», y el indicador del pedido dice «1 · 362,20 €». La reunión está pensada para pantalla de portátil.

La historia es una sola: **Central reúne los originales y publica una tarifa nueva → el socio ve el precio nuevo y pide → Central tramita → el socio sigue la solicitud.** Dura unos 8 minutos.

## Recorrido guiado

### Parte 1 · Central carga y publica la tarifa de FANSA - DEROMA

Entra como Central. En guiado, el paso 1 del guion es «Reunir los originales» y su botón «Ir» te lleva a la carga.

1. En el menú de la izquierda, pulsa «Catálogos». Ves los 7 proveedores, todos en «Tarifa v1». Arriba, una línea explica que el portal actual ya importa Excel y que aquí se reúnen los originales y se publica una versión.
2. En la fila de FANSA - DEROMA, pulsa «Nueva carga». (En guiado, «Ir» del paso 1 abre esta pantalla con el proveedor ya elegido.)
3. En «Nueva carga de tarifa», FANSA - DEROMA aparece como «Tarifa Deco». Arrastra tus archivos al recuadro «Arrastra aquí las tarifas del proveedor» o pulsa «Seleccionar archivos». Debajo se ve el aviso «Datos simulados.».
4. Pulsa «Procesar archivos». La barra avanza entre 2 y 5 segundos por archivo, según el nombre. Cuando acaba, sale «Procesado. Ya puedes revisar lo que se ha detectado antes de publicar nada.» Paso 1 del guion: hecho.
5. Pulsa «Revisar». Se abre en la pestaña «Incidencias» con 3 filas, y arriba pone «250 filas · 3 altas y 247 cambios de precio».
6. Enseña las tres incidencias (el panel de la derecha explica cada una):
   - «Bonsai San Rectangular 32 cm. Burdeos»: alta con el formato de compra incompleto.
   - «Cilindro Sicilia 23 cm.»: alta con una referencia que ya es de «Cubo Gypse 28 cm. Gris».
   - «Cubo Gypse 28 cm. Gris»: cambio de precio que varía un 24 %. Su botón es «Validar precio».
   - **No las toques.** Es el camino recomendado. Son las únicas filas que piden criterio.
7. Pulsa «Aceptar 247 filas sin incidencias». El botón pasa a «247 filas aceptadas» y el pie dice «247 listas para publicar · 3 pendientes».
8. Pulsa «Revisar publicación». Se abre «Publicar tarifa v2»: «La tarifa v2 incluye 1 alta y 246 cambios de precio.», «Quedan 3 filas pendientes…», «1 referencia mantiene su precio» y «2 altas quedan sin publicar».
9. Pulsa «Publicar v2». Sale «Tarifa v2 publicada» y la lista «Lo que ven los socios», con el precio antiguo tachado y el nuevo. Paso 2 del guion: hecho.

Qué decir: Central no teclea nada, solo decide lo dudoso. Las 3 filas con incidencia no se publican: la referencia que ya existía conserva su precio y las dos altas quedan fuera del catálogo.

Si en el paso 6 se valida el precio de «Cubo Gypse 28 cm. Gris» (o se corrige), las cifras cambian: «248 listas para publicar · 2 pendientes», «La tarifa v2 incluye 1 alta y 247 cambios de precio.», sin «1 referencia mantiene su precio», y el socio ve 248 artículos en «Nuevo precio y novedades» en vez de 247.

Opcional en guiado, desde esta pantalla: «Ver como socio (Berroa Garden)» abre la ficha como lo vería Berroa, con «Vista del socio · Berroa Garden». «Volver a la publicación» te devuelve aquí como Central.

### Parte 2 · Berroa ve el precio nuevo y pide

1. Cambia a Berroa («Entrar en la demo» → «Entrar como Berroa» en libre; en guiado, el desplegable «Perfil» → «Berroa Garden»). Llegas a «Catálogo de compras»: un único buscador, las áreas «Brico», «Deco» y «Planta Viva», «Pedido por escáner» y «Tarifas actualizadas» (FANSA - DEROMA sale con v2).
2. Abre el catálogo de FANSA, por cualquiera de estos caminos:
   - guiado: «Ir» del paso 3 (lo abre ya filtrado a las novedades);
   - escribe FANSA en el buscador «Producto, referencia, EAN o proveedor» y elige «FANSA - DEROMA» en el grupo «Proveedores»;
   - menú «Deco» → «FANSA - DEROMA» → «Ver catálogo».
3. Arriba pone «Tarifa v2 · vigente desde» con la fecha de hoy. Pulsa «Nuevo precio y novedades» (si no estaba ya activo): quedan 247 artículos, 246 con «Nuevo precio» y 1 con «Novedad».
4. Escribe «Bol Arrozal» en «Filtrar por nombre o referencia…» y abre «Bol Arrozal 32 cm.». En la ficha ves el precio nuevo, **181,10 € por caja 10 ud**, y «antes» el anterior, 175,80 €.
5. El campo de cantidad arranca en 1 caja. Pulsa el botón + una vez: 2 cajas. El subtotal y el botón dicen lo mismo: «Añadir 2 cajas · 362,20 €».
6. Pulsa ese botón. Cambia un instante a «Añadido al pedido». Arriba a la derecha, el indicador pasa de «Mi pedido» a «1 línea · 362,20 €».
7. Pulsa el indicador. En «Mi pedido» hay un solo bloque, FANSA - DEROMA:
   - mercancía 362,20 €;
   - «Pedido mínimo alcanzado» (300,00 €, condición de demo);
   - porte 45,00 € (gratis desde 600,00 €, condición de demo);
   - «Total sin IVA»: **407,20 €**.
8. Pulsa «Revisar solicitud». Sale el garden (Berroa Garden), una flecha y «Central de compras de Jardinarium», y el mismo total. Si quieres, abre «Añadir una nota para Central» y escribe algo. Al pie: «Al enviar, guardaremos los precios que ves en esta revisión.»
9. Pulsa «Enviar solicitud a Jardinarium». Sale el acuse «Solicitud recibida» con el número **SOL-2026-0006** (una sola vez). Paso 3 del guion: hecho.

Qué decir: lo que publicó Central es lo que ve el socio, y la solicitud conserva el precio que se vio al pedir.

### Parte 3 · Central tramita

1. Cambia a Central. En «Inicio de Central», «Solicitudes por tramitar» muestra 3: las 2 del escenario y la de Berroa.
2. Pulsa el número de «Solicitudes por tramitar» (o «Pedidos» en el menú, que lleva una insignia con el 3). La bandeja se abre filtrada por «Por tramitar».
3. Escribe SOL-2026-0006 en «Buscar por número, garden o proveedor»: queda una fila. Ábrela.
4. Pulsa «Pasar a En revisión».
5. Pulsa «Marcar como Tramitada». No tramita de golpe: abre «Tramitar solicitud» con el resumen y el «Total sin IVA» de 407,20 €. Pulsa «Tramitar solicitud» (o «Seguir revisando» para volver).
6. La solicitud queda con la chapa «Solicitud cerrada» y el «Seguimiento» con los pasos, la fecha y el autor. Paso 4 del guion: hecho. El guion marca «4 de 4».

Aquí no hay porte pendiente porque FANSA - DEROMA tiene porte conocido. Si la solicitud llevase un proveedor con porte pendiente (por ejemplo COPLANT), el resumen lo diría y se tramitaría con «Importe parcial sin IVA». Se enseña en el recorrido opcional de confirmar el porte.

### Parte 4 · Berroa sigue la solicitud

1. Cambia a Berroa. En el menú, «Mis solicitudes» → pestaña «Histórico». SOL-2026-0006 sale como «Tramitada» (junto a SOL-2026-0002 y SOL-2026-0005, del escenario).
2. Ábrela: «Seguimiento» completo, las líneas con el precio que se vio y el botón «Repetir pedido».
3. Para enseñar que cada garden solo ve lo suyo, cambia a Cornellà y abre «Mis solicitudes»: la de Berroa no está.

## Recorridos opcionales

Hazlos después del recorrido guiado (con la tarifa v2 publicada) o tras «Reiniciar demo» (las cifras cambian donde se indica).

### Pedido por escáner (Berroa)

1. En el inicio, pulsa «Pedido por escáner» (también está en la cabecera de «Brico» y de «Deco», no en «Planta Viva»). Aviso fijo: «Sin cámara en la demo. La tarifa no trae EAN: se usa la referencia. En la implantación real se leerá el código de barras.»
2. En «Código o referencia» escribe 013870 y pulsa Intro. Sale «Añadido al borrador» con «Bol Arrozal 32 cm. · +1 caja» y la línea con código, proveedor, área (Deco) y formato. Repítelo: 2 cajas, 362,20 € con la tarifa v2 (351,60 € con la v1).
3. Escribe COPLANT-INT-04A038FC19313506: «No es de Brico ni Deco». No se añade nada.
4. Escribe zzzz: «No encontramos zzzz», con el enlace «Buscar “zzzz” en el catálogo».
5. Pulsa «Pasar a mi pedido», que lleva entre paréntesis 1 línea · 362,20 €. Llegas a «Mi pedido» con las mismas líneas. El borrador de Cornellà es aparte.
6. Si el artículo ya está en su máximo disponible, no se suma y sale solo el aviso de tope.

### Tres áreas

- El menú y el inicio ofrecen «Brico», «Deco» y «Planta Viva». «Deco» tiene un proveedor (FANSA - DEROMA), «Brico» cuatro y «Planta Viva» dos.
- En «Planta Viva» abre COPLANT y «Acer campestre 10L 150/175»: formato unidad, disponible 2, 24,00 € la unidad. El botón dice «Añadir 1 unidad · 24,00 €» y el + se para en 2 (48,00 €). Es disponible de vivero: Central lo confirma al tramitar.
- En Central, «Catálogos» tiene los filtros «Todas», «Brico», «Deco» y «Planta Viva».

### Carritos guardados (Berroa → Central)

Qué enseña: lo que un garden tiene a medias es visible para Central, sin importes ni cantidades, y desaparece al enviarlo. Tras «Reiniciar demo» no hay ningún pedido en curso, así que el primer paso es crear uno.

1. Como Central, abre «Pedidos» en el menú y, en las pestañas de arriba, «Carritos guardados». Con «Todas», «Brico», «Deco» y «Planta Viva» sale «No hay pedidos abiertos registrados», con 0 en «Socios con pedidos abiertos» y en «Pedidos abiertos».
2. Cambia a Berroa y añade un artículo de FANSA - DEROMA (por ejemplo, «Bol Arrozal 32 cm.», 1 caja) sin enviar el pedido.
3. Vuelve a Central → «Pedidos» → «Carritos guardados»: 1 socio y 1 pedido abierto. Berroa Garden aparece en un bloque plegable con FANSA - DEROMA, el área «Deco», «1 línea» y la hora de la última actualización. No hay un solo importe. Con el filtro «Deco» sigue el 1; con «Brico», el vacío.
4. Cambia a Berroa, «Revisar solicitud» y «Enviar solicitud a Jardinarium». En Central, «Pedidos» → «Carritos guardados» vuelve a 0 y la solicitud está en la bandeja «Por tramitar».

El borrador del escáner no aparece aquí hasta que se pasa a «Mi pedido».

### Pedidos a proveedores (Central → Berroa)

Qué enseña: al tramitar, cada proveedor con mercancía recibe su pedido, que Central puede seguir. Tras «Reiniciar demo» ya hay 5 pedidos (de SOL-2026-0001, 0002 y 0005) y 417,37 € de mercancía neta.

1. Como Central, abre «Pedidos» en el menú y la pestaña «A proveedores». Resumen: 5 pedidos, 2 socios y 417,37 € (mercancía neta; los portes se ven en el detalle). Los filtros «Desde», «Hasta», «Proveedor», «Socio» y «Área» reducen la lista y el resumen.
2. Abre SOL-2026-0002 desde «Solicitudes»: en «Pedidos a proveedores» salen PED-2026-0002-1 (FANSA - DEROMA, «Servido») y PED-2026-0002-2 (COPLANT, «Confirmado por el proveedor»). Un solo pedido por proveedor con mercancía.
3. Entra en PED-2026-0005-1 (COPLANT, «Enviado al proveedor»): líneas congeladas de la solicitud con su precio, mercancía, «Porte: Pendiente de confirmar» y la dirección de envío del garden (ficticia, rotulada así).
4. En «Estado del pedido» elige «Confirmado por el proveedor», marca «Confirmo el cambio de estado» y pulsa «Guardar estado». Sin la casilla no se guarda. El seguimiento suma el evento. «Reenviar al proveedor» pide confirmación y deja un evento, pero no envía ningún correo.
5. Cambia a Berroa → «Mis solicitudes» → «Histórico» → SOL-2026-0005: el bloque de COPLANT dice «Pedido PED-2026-0005-1 · Confirmado por el proveedor».

Los estados son de demo: «Enviado al proveedor» y «Confirmado por el proveedor» equivalen a «Procesando» en el portal actual y «Servido», a «Completado».

### Repetir pedido (Berroa)

«Mis solicitudes» → «Histórico» → SOL-2026-0002 → «Repetir pedido». Llegas a «Mi pedido» con «Pedido repetido desde SOL-2026-0002» y «Se han añadido las cantidades tramitadas con el precio vigente.» En «Vaso Guffy 18 cm.», Central tramitó 2 cajas de las 3 pedidas, y el aviso dice «se añade la cantidad tramitada (2), no la solicitada (3).»

### Confirmar el porte (Central)

SOL-2026-0005 (Berroa) está «Tramitada · porte de COPLANT pendiente», con «Importe parcial sin IVA» de 247,52 €. COPLANT no tiene porte conocido y Central lo confirma.

1. Como Central, abre SOL-2026-0005 desde «Solicitudes».
2. En el bloque de COPLANT, pulsa «Confirmar porte».
3. En «Importe del porte, sin IVA (€)» escribe 35,00 (sin puntos de miles) y pulsa «Confirmar porte».
4. El rótulo de pendiente desaparece, el importe pasa a «Total sin IVA» de **282,52 €** y el seguimiento añade «Porte confirmado». Berroa lo ve igual.

También se puede confirmar con la solicitud «En revisión» (por ejemplo SOL-2026-0003, de Berroa, con FISKARS - GERBER). Una vez confirmado, no se edita. Con la solicitud «Recibida» (por ejemplo SOL-2026-0004, de Cornellà) no hay botón.

### Ajuste de línea (Central)

Con una solicitud nueva de 2 cajas de «Bol Arrozal 32 cm.» «En revisión»:

1. Pulsa «Ajustar» en la línea. Se abre «Ajustar línea».
2. Pon 1 caja (Central solo puede bajar), escribe el «Motivo del ajuste» (obligatorio) y pulsa «Guardar ajuste».
3. El total pasa a **226,10 €** (181,10 € de mercancía y 45,00 € de porte) y avisa de lo que falta para el pedido mínimo (118,90 €). La línea queda con la insignia «Ajustada» y el motivo, y el socio la ve igual.
4. Si se deja la línea en 0, pide una segunda confirmación («Sí, dejar en 0»). La línea queda con la insignia «No servida» y «Línea no servida · 2 → 0 cajas» (compara con las 2 cajas que pidió el socio), y, si era la única del proveedor, el bloque dice «Sin mercancía servida: este proveedor no suma porte ni pedido mínimo a la solicitud.» Una solicitud con todas las líneas a 0 se puede tramitar.

### Campañas de la Central (Berroa → Central)

Qué enseña: el socio prepara un pedido de campaña con el precio que ve, lo envía y Central lo recibe con ese precio congelado. Hazlo tras «Reiniciar demo»: en «Pedidos de campaña» ya hay 2 pedidos de Cornellà.

1. Como Central, abre «Pedidos» en el menú y la pestaña «De campaña». Resumen de partida: 2 pedidos, 1 socio y 3.872,36 € de «Importe con precio», más «+ 3 líneas a confirmar» (las propuestas sin importe no suman).
2. Cambia a Berroa y pulsa «Campañas» en el menú. Salen dos tarjetas, «Mesas temáticas 2027» y «CC Primavera Verano 2027», y debajo «Tus pedidos de campaña» vacío («Aún no has enviado ningún pedido de campaña»).
3. Abre «CC Primavera Verano 2027» con «Ver propuestas». Cada tarjeta lleva su código (FEB 01…), proveedor, entrega, formato, precio y «Ver composición». Pulsa «Ver composición» en FEB 01 (Especial cactus Color): tabla por pisos con el total de plantas y la condición del pedido.
4. Pulsa + en FEB 01 («1 CC», 764,28 €) y en FEB 07 (Rosales David Austin, «1 CC», 953,24 €). «Tu selección» lista las dos líneas y «Total con precio» dice **1.717,52 €**. Si añades una propuesta con «Importe a confirmar» (por ejemplo FEB 04), sale «A confirmar» y no suma.
5. Pulsa «Enviar pedido a la Central». Vuelves a «Campañas» con el aviso «Pedido CAM-2026-0003 enviado a la Central» y el pedido en «Tus pedidos de campaña».
6. Cambia a Central → «Pedidos» → «De campaña»: ahora hay 3 pedidos, 2 socios y **5.589,88 €**. Abre la fila del nuevo (Berroa Garden, CC Primavera Verano 2027) y se despliegan sus líneas con el precio que vio el socio.

Qué decir: lo que envía el socio aparece en Central al momento y con su precio; las propuestas «a confirmar» se quedan marcadas hasta que Central fije el importe. El pedido de ejemplo de Cornellà es de demo.

### Disponibles y vigencia (Central)

Qué enseña: cada vivero entrega su disponible a su manera y es vigente 7 días; al actualizarlo, cambian su fecha y su estado. No hay cifras de estado fijas aquí porque dependen del día en que se mire: manda la pantalla.

1. Como Central, abre «Catálogos» en el menú y la pestaña «Disponibles». Arriba, tres contadores («Al día», «Vencen pronto», «Fuera de plazo») y la explicación del plazo de 7 días («Vence pronto» avisa cuando quedan 2 días o menos). Debajo, seis tarjetas (COPLANT, CORMA, POLEPLANTS, ROYAL PLANTS, Sempreflora y Viveros Amoros) con su formato (Web, JSON, XLS o PDF), la última actualización, un rótulo de estado, la antigüedad («hace N días · plazo 7», con su barrita) y las fotos pendientes. La fecha de partida de COPLANT es 04/12/2026.
2. Fíjate en la tarjeta de COPLANT: fecha, estado y antigüedad. (El antiguo «Control de vigencia» ya no es una pantalla aparte: es este resumen.)
3. En COPLANT, pulsa «Actualizar disponible». Se abre «Actualizar disponible de COPLANT» con el aviso de datos simulados. COPLANT se lee de su web, así que no pide archivo (los demás viveros sí: JSON, XLS o PDF).
4. Pulsa «Leer y actualizar». Tras unos segundos sale «Disponible actualizado» con la fecha y la hora. Pulsa «Cerrar».
5. La tarjeta de COPLANT muestra la fecha de hoy y el estado «Actualizado». Los contadores de arriba se recalculan y la antigüedad de COPLANT pasa a «hoy · plazo 7». Los demás no se han movido.
6. Opcional como Berroa: en «Planta Viva», el directorio muestra «Disponible actualizado el…» con esa fecha.

Qué decir: es la foto fechada del vivero; el portal avisa de lo que se queda atrás. En la demo no se lee el archivo, solo se simula el proceso.

### Cuadro de mando (Central)

Qué enseña: lo mismo que ya ven las pantallas de pedidos, resumido en cinco pestañas y con las cifras cuadradas entre sí. Tras «Reiniciar demo» y con el recorrido de campañas hecho o sin hacer; abajo se indica la diferencia.

1. Como Central, abre «Cuadro de mando» en el menú. Se abre en «Resumen», con los indicadores «Importe a proveedores», «Pedidos cursados» y «Socios compradores», y los de campañas («Importe conocido de campañas», «Pedidos de campaña», «Socios en campañas»).
2. Fíjate en «Importe a proveedores»: **417,37 €** tras «Reiniciar demo». Es mercancía neta, sin portes. Abre «Pedidos» → «A proveedores»: el «Importe» del resumen es el mismo.
3. De vuelta en «Resumen», enseña «Evolución mensual» (las barras con trama son histórico de demo; las demás salen de los pedidos) y «Distribución por actividad» (Brico, Deco y Planta Viva).
4. Recorre las pestañas: «Socios» (compras por garden), «Proveedores» (importe neto por proveedor), «Campañas» (pedidos, socios e importe de cada campaña; las líneas sin precio se cuentan aparte) y «Actividad» (lo último que ha pasado, de más a menos reciente).
5. «Importe conocido de campañas» coincide con el de «Pedidos de campaña»: 3.872,36 € tras reiniciar, o 5.589,88 € si has hecho antes el recorrido de campañas.

Qué decir: el importe es siempre mercancía neta sin porte, con la misma definición en todas las pantallas. Qué definición quieren ver es una pregunta para el cliente (abajo).

### Administración y fotografías (Central)

Qué enseña: las pantallas de gestión del portal actual, con datos de demo. Son de lectura: las acciones que el portal real tiene («Añadir usuario», «Guardar», «Enviar prueba», «Cambiar contraseña», «Completar fotos que faltan») explican con «En la demo no se ejecuta…» qué harían en la implantación.

1. Como Central, abre «Catálogos» en el menú y la pestaña «Fotografías». En «Catálogos de proveedor» hay una tarjeta por proveedor con su barra de artículos con foto y sin foto; pulsa una (por ejemplo COPLANT, que tiene artículos sin foto) y debajo salen los primeros artículos sin foto, con el emblema de la marca en lugar de la imagen. En «Disponibles de vivero», las fotos pendientes de cada vivero (dato del portal a 08/12/2026). Pulsa «Completar fotos que faltan».
2. Abre «Administración» en el menú: se abre en «Usuarios» (las pestañas de arriba son «Usuarios», «Correo» y «Rendimiento»). Dentro hay tres pestañas de perfil: «Administradores» (3 cargos de demo: «Compras y tramitación», «Dirección de compras» y «Administración del portal»), «Proveedores» (los 7 de la demo, con su área, nº de artículos y tarifa vigente) y «Socios» (los 2 gardens, con solicitudes, pedidos de campaña y última actividad). En la pestaña «Socios», escribe «cornell» en «Buscar por nombre»: queda Cornellà. «Añadir usuario» no se ejecuta.
3. Abre la pestaña «Correo» (la pantalla «Configuración»): «Remitente» y «Servidor de correo» con valores de ejemplo (`.example`, puerto 587, STARTTLS), el recordatorio semanal de disponibles atrasados (con cuántos viveros lo recibirían hoy y un enlace a «Disponibles») y «Últimos envíos», una fila por solicitud, pedido a proveedor y pedido de campaña. «Aceptado» significa que el servidor aceptó el envío, no que llegara a la bandeja.
4. Abre la pestaña «Rendimiento»: «Esta visita» mide de verdad, con el navegador, el primer byte, el DOM y la carga («Sin medición» si el navegador no da el dato), y «Fotografías optimizadas» cuenta las fotos con copia local. Es una medición local de esta visita, no el rendimiento general del portal.
5. Pulsa el bloque del usuario, al pie del menú («Mi cuenta»): ficha del usuario en sesión (cargo «Compras y tramitación», organización «Jardinarium · Central de compras», `central@jardinarium.example`) con «Cambiar contraseña» y «Guardar cambios», que no se ejecutan.

Qué decir: cada pantalla del portal actual tiene su sitio en la demo. Lo que queda fuera (el importador «Sustituir catálogo completo» / «Actualizar únicamente precios», la edición de artículo y las altas reales de usuario) está en «Catálogos», en la línea «Fuera de esta demo», y en el desplegable del inicio de Central en modo guiado, con su motivo.

## Qué puede hacer cada perfil

**Central** (menú lateral de cinco entradas: «Inicio», «Pedidos», «Catálogos», «Cuadro de mando» y «Administración». Cada sección con varias pantallas lleva una barra de pestañas bajo la cabecera: «Pedidos» = «Solicitudes», «Carritos guardados», «A proveedores» y «De campaña»; «Catálogos» = «Tarifas», «Disponibles» y «Fotografías»; «Administración» = «Usuarios», «Correo» y «Rendimiento». «Mi cuenta» se abre pulsando el nombre del usuario, al pie del menú. En la revisión de una tarifa («Nueva carga» y sus pasos) las pestañas no se muestran)
- «Inicio de Central»: un panel de un vistazo. Arriba, cuatro cifras clave (importe a proveedores, pedidos cursados, socios compradores y pedidos de campaña, las mismas del cuadro de mando) y «Ver cuadro de mando». Después, «Por hacer hoy»: «Solicitudes por tramitar» (con «Abrir la bandeja»), «Tarifas por revisar» (con «Nueva carga» y «Abrir catálogos») y «Disponibles que vencen» (con «Ver disponibles»); con 0 dice «Nada pendiente». Luego «Áreas» (Brico, Deco, Planta Viva y Campañas, cada una con su estado y un enlace a su gestión) y «Última actividad» (las 5 últimas, con «Ver toda la actividad»). En modo guiado, al final, el desplegable «Dónde está cada pantalla del portal actual» enlaza cada pantalla del portal con la de la demo, o dice que aún no está.
- «Carritos guardados»: los pedidos que los gardens tienen sin enviar, por socio y proveedor, con filtro de área; sin importes ni cantidades.
- «Pedidos» → «A proveedores»: los pedidos que nacen al tramitar, con sus filtros y su detalle (estado, reenvío y dirección de envío).
- «Pedidos» → «De campaña»: lo que los socios envían desde «Campañas», con el precio que vieron y sus líneas desplegables.
- «Disponibles» (con la vigencia integrada): los seis viveros, su última actualización, su antigüedad y el estado según el plazo de 7 días; «Actualizar disponible» simula la carga.
- «Fotografías», «Usuarios», «Correo» (la configuración), «Rendimiento» y «Mi cuenta»: pantallas de lectura de la administración (ver el recorrido «Administración y fotografías»).
- «Cuadro de mando»: cinco pestañas (Resumen, Socios, Proveedores, Campañas, Actividad) con los mismos importes que las pantallas de pedidos.
- «Solicitudes»: filtros por estado («Todas», «Por tramitar», «Recibidas», «En revisión», «Tramitadas»), por «Garden» y el campo «Buscar por número, garden o proveedor». **Central no tiene buscador en la cabecera.**
- Detalle de solicitud: «Pasar a En revisión», «Ajustar», «Confirmar porte», «Nota para el socio» con «Enviar nota» y «Marcar como Tramitada».
- «Catálogos»: tarifa vigente de cada proveedor, filtro por área, «Nueva carga», «Continuar» una carga en curso y el nombre de cada proveedor, que abre su «Catálogo vigente» e «Historial de versiones». En la revisión, cada fila admite «Aceptar», «Corregir» o «Excluir» (y «Validar precio» si varía más de un 20 %). «Descartar carga» tira la carga.

**Socio** (menú «Inicio», «Brico», «Deco», «Planta Viva», «Campañas», «Mis solicitudes»)
- Buscador «Producto, referencia, EAN o proveedor»: en el inicio es grande, con selector de ámbito y botón «Buscar»; en el resto de pantallas está en la cabecera. Sugiere proveedores y artículos.
- Catálogo de un proveedor: filtros por nombre y «Familia», «Nuevo precio y novedades», vistas «Cuadrícula» y «Tabla» (en la tabla, «Añadir selección»).
- Ficha: precio por formato y por unidad, formato de compra, disponible y «Añadir … · importe».
- «Mi pedido»: una sola vista, por proveedor, con pedido mínimo y porte de cada uno, «Vaciar pedido», «Seguir comprando» y «Revisar solicitud».
- «Campañas»: las campañas de la Central con sus propuestas, composición, «Tu selección» y «Enviar pedido a la Central»; «Tus pedidos de campaña» al pie.
- «Mis solicitudes»: pestañas «Abiertas» e «Histórico», seguimiento y «Repetir pedido».

## Si algo no sale como esperas

- **No hay desplegable «Perfil» ni guion:** estás en «Libre». Pulsa «Guiado» en la barra de arriba.
- **«Procesar archivos» no se activa:** falta añadir un archivo.
- **El socio no ve «Nuevo precio y novedades» o no hay precio nuevo:** todavía no se ha publicado la tarifa (parte 1, paso 9).
- **El número de solicitud no es SOL-2026-0006, o la tarifa ya sale en v2:** hay restos de un ensayo. Pulsa «Reiniciar demo» y confirma con «Sí, reiniciar».
- **Un paso del guion no se marca:** se marcan por los datos. El paso 3 necesita una solicitud enviada con un artículo de la tarifa v2, y el 4, que esté tramitada.

## Qué validar con Jardinarium el 10/12

Todo esto está construido como supuesto de demo. Son preguntas para el cliente.

**Porte y tramitación**
1. ¿Puede Central tramitar una solicitud con el porte de un proveedor sin confirmar, y confirmarlo después? Hoy sí: el estado y el importe son independientes. Se lee «Tramitada · porte de COPLANT pendiente» e «Importe parcial sin IVA» en los dos lados hasta que se confirma.
2. ¿Ese rótulo de porte pendiente debe verse en cualquier estado («En revisión · porte de … pendiente») o solo al tramitar?
3. ¿Se puede confirmar o corregir un porte ya confirmado? Hoy no se edita.
4. ¿Es correcto que un proveedor sin mercancía servida (todas sus líneas a 0) no sume porte ni pedido mínimo?
5. ¿Se puede tramitar una solicitud con todas las líneas a 0? Hoy sí, y el resumen avisa con «Ninguna línea servida».
6. Los importes de porte (por ejemplo, 45,00 € gratis desde 600,00 € en FANSA - DEROMA), los pedidos mínimos (300,00 € en FANSA - DEROMA) y los portes confirmados de las históricas (25,00 € de FISKARS - GERBER, 35,00 € de COPLANT) son de demo. ¿Cuáles son los reales? ¿El pedido mínimo bloquea el envío o solo avisa? Hoy solo avisa: Central decide.

**Catálogo y áreas**
7. ¿Qué proveedores son Deco y cuáles Brico? Hoy Deco es solo FANSA - DEROMA y Brico el resto de los que no son viveros.
8. ¿Basta una versión de tarifa por proveedor, con publicación completa? ¿Hace falta revertir una versión?
9. ¿El umbral del 20 % de variación de precio es el correcto para marcar una incidencia? ¿Qué debe pasar con las bajas de referencias, que esta carga no trata?
10. ¿Las altas con incidencia deben quedar fuera hasta que Central las resuelva, como ahora?
11. ¿Quién carga el «Disponible» de los viveros y cada cuánto? Hoy no está en la demo.

**Pedido y escáner**
12. ¿Una cesta única por proveedor y el paso «Revisar solicitud» antes de enviar es lo que esperan los gardens?
13. ¿Cada garden debe ver solo sus solicitudes? Hoy sí, y el número es único para todos (SOL-AAAA-NNNN).
14. «Repetir pedido» añade la cantidad tramitada, no la solicitada, con el precio vigente. ¿Es lo que quieren?
15. Escáner: ¿basta leer por código o referencia y sumar 1 formato por lectura? ¿Qué debe pasar si un código casa con artículos de dos proveedores (hoy se pide elegir)? ¿Se necesita cámara y EAN en la tarifa? Hoy la tarifa no trae EAN y el escáner es solo para Brico y Deco.

**Qué queda fuera de esta demo**
16. Ya se enseñan los carritos guardados y los pedidos a proveedores (con estados de demo, no los de WooCommerce). ¿Quieren los mismos estados que usa hoy el portal («Procesando», «Completado»)? ¿Central debe poder cambiar el estado y reenviar un pedido, o solo consultarlo, como dice hoy el texto del listado? En la pantalla de «Catálogos», la línea «Fuera de esta demo» lista lo que sigue solo en el portal actual (el importador con «Sustituir catálogo completo» y «Actualizar únicamente precios», la edición de artículo, las altas de usuario…). ¿Cuál de ello tiene que entrar primero en la implantación?

**Campañas, disponibles y cuadro de mando**
17. Las propuestas de campaña con «Importe a confirmar» no suman al total. ¿Cómo se confirma ese importe: lo fija Central al tramitar el pedido, lo da el proveedor o va por una lista de precios aparte? ¿Se avisa al socio?
18. El plazo de vigencia de un disponible es de 7 días y «Vence pronto» avisa a 2 días o menos. ¿Es el mismo plazo para todos los viveros? ¿Quién recibe el recordatorio semanal de los atrasados: el vivero, Central o los dos?
19. En el cuadro de mando, «Importe» es la mercancía neta sin porte, igual que en «Pedidos a proveedores». ¿Qué definición quieren ver: neta, con porte o con IVA? ¿El importe de campañas debe sumarse al de proveedores o mostrarse aparte, como ahora?
20. Las fotos que faltan: ¿quién las completa, Central o el proveedor, y desde dónde se leen (la web del vivero, el PDF…)? ¿Un artículo sin foto debe poder pedirse?
