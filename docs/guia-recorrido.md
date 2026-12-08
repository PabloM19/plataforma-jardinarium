# Guía de recorrido de la demo · Portal B2B Jardinarium

Qué puede hacer cada usuario y dónde hay que pinchar, paso a paso. Los rótulos entre «comillas» son los que se ven en pantalla.

## Dudas y supuestos

- Los pasos están comprobados a mano el 08/12/2026 sobre la versión local, partiendo de «Reiniciar demo».
- El ejemplo usa al proveedor FANSA - DEROMA y el artículo «Bol Arrozal 32 cm.», pero vale cualquier otro.
- Los precios, el pedido mínimo y los portes del ejemplo son los de la demo; pueden cambiar si se regenera el catálogo.

## Antes de empezar

- **Ten a mano un archivo cualquiera** (un PDF, un Excel o una foto). La carga de tarifas necesita un archivo, pero no lee su contenido: solo el nombre, el tamaño y el tipo.
- **Barra oscura de arriba (barra de demo).** Tiene tres cosas:
  - «Guiado» / «Libre»: el modo de la demo.
  - «Perfil»: un desplegable para saltar de un usuario a otro sin pasar por el login. Solo sale en modo guiado.
  - «Reiniciar demo»: lo deja todo como al principio. Úsalo antes de cada ensayo.
- **Modo guiado.** Debajo del buscador aparece la franja «Guion de la demo» con 4 pasos y un botón «Ir» que te lleva a la pantalla del paso que toca. Los pasos se marcan solos cuando haces la acción.
- **Modo libre.** No hay guion ni desplegable de perfil. Para cambiar de usuario hay que pulsar «Cerrar sesión» (abajo a la izquierda) y volver a entrar.

## Los tres usuarios

| Usuario | Correo | Qué es | Qué ve |
|---|---|---|---|
| Compras y tramitación | `central@jardinarium.example` | Central de compras de Jardinarium | Solicitudes de todos los gardens y las tarifas de los proveedores |
| Responsable de compras | `compras@berroagarden.example` | Socio: Berroa Garden | El catálogo y solo las solicitudes de Berroa |
| Jefe de sección de planta | `planta@gardencornella.example` | Socio: Jardinarium Garden Cornellà | El catálogo y solo las solicitudes de Cornellà |

La contraseña es `demo`, o cualquier otra. En el login, el botón «Rellenar» de cada usuario escribe el correo y la contraseña; después se pulsa «Entrar».

## Recorrido completo (unos 5 minutos)

La historia es una sola: **Central publica una tarifa nueva → el socio ve los precios nuevos y pide → Central tramita → el socio ve el estado.**

### Parte 1 · Central carga y publica una tarifa

1. En el login, pulsa «Rellenar» en **Compras y tramitación** y luego «Entrar». Llegas al inicio de Central.
2. En el menú de la izquierda, pulsa «Catálogos». Ves los 7 proveedores, todos con «Tarifa v1».
3. En la fila de FANSA - DEROMA, pulsa «Nueva carga». (En modo guiado, el botón «Ir» del guion te lleva aquí directamente.)
4. Arrastra tu archivo al recuadro «Arrastra aquí las tarifas del proveedor», o pulsa «Seleccionar archivos».
5. Pulsa «Procesar archivos». Espera unos 3 segundos a que la barra llegue al 100 %.
6. Pulsa «Revisar». Ves 250 filas: 3 altas, 247 cambios de precio y 3 incidencias.
7. Pulsa «Aceptar todas las filas sin incidencia». Quedan aceptadas 247 y pendientes las 3 con incidencia.
8. Pulsa «Publicar» (abajo a la derecha) y después «Confirmar publicación».
9. Ves «Versión v2 publicada» y la lista «Lo que ven ahora los socios», con el precio antiguo y el nuevo de cada artículo.

Qué enseñar aquí: Central no teclea nada, solo revisa lo dudoso. Las 3 filas con incidencia no se publican y conservan su versión anterior.

### Parte 2 · El socio ve el precio nuevo y pide

1. Cambia al socio de Berroa:
   - en modo guiado, elige «Berroa Garden» en el desplegable «Perfil» de la barra de arriba;
   - en modo libre, pulsa «Cerrar sesión» y entra como **Responsable de compras**.
2. En el menú, pulsa «Brico/Deco» y después el proveedor FANSA - DEROMA. (En modo guiado, «Ir» te lleva aquí con el filtro ya puesto.)
3. Arriba pone «Tarifa v2 · vigente desde» la fecha de hoy. Pulsa el botón «Nuevo precio y novedades» para ver solo lo que ha cambiado: 247 artículos con la etiqueta «Nuevo precio».
4. Pulsa en un artículo, por ejemplo «Bol Arrozal 32 cm.». En la ficha ves el precio nuevo (181,10 € la caja de 10) y el anterior (175,80 €).
5. Pon la cantidad con el botón «+»: 2 cajas. La cantidad va siempre en cajas completas.
6. Pulsa «Añadir al pedido».
7. Arriba a la derecha, pulsa el indicador del pedido (antes ponía «Pedido vacío»). Llegas a «Mi pedido».
8. Aquí puedes cambiar cantidades, quitar líneas y alternar entre «Por producto» y «Agrupar por proveedor». El pedido mínimo y el porte salen por proveedor.
9. Pulsa «Revisar y enviar». Si quieres, escribe una «Nota para Central».
10. Pulsa «Enviar solicitud a Jardinarium». Ves el acuse con el número (SOL-2026-0006) y el estado «Recibida».

Qué enseñar aquí: lo que publicó Central es lo que ve el socio, y la solicitud guarda el precio que se vio al pedir.

### Parte 3 · Central tramita la solicitud

1. Vuelve a Central (desplegable «Perfil» → «Central», o «Cerrar sesión» y entrar como **Compras y tramitación**).
2. En el menú, «Solicitudes» tiene un contador con una pendiente más. Púlsalo.
3. Pulsa la solicitud nueva, la primera de la lista (SOL-2026-0006, de Berroa Garden, «Recibida»).
4. Pulsa «Pasar a En revisión».
5. Opcional, para enseñar un ajuste: pulsa «Ajustar» en una línea, cambia la cantidad, escribe el motivo (es obligatorio) y pulsa «Guardar ajuste».
6. Opcional: escribe una «Nota para el socio» y pulsa «Enviar nota».
7. Pulsa «Marcar como Tramitada». La solicitud queda cerrada y el «Seguimiento» muestra los tres pasos con fecha y autor.

### Parte 4 · El socio ve el resultado

1. Vuelve al socio de Berroa.
2. En el menú, pulsa «Mis solicitudes» y la pestaña «Histórico». La solicitud aparece como «Tramitada».
3. Ábrela: ves el seguimiento completo, los ajustes y las notas de Central, y el botón «Repetir pedido».
4. Para enseñar que cada garden solo ve lo suyo: entra como **Jefe de sección de planta** (Cornellà) y abre «Mis solicitudes». La solicitud de Berroa no está.

## Qué puede hacer cada perfil

### Central de compras («Compras y tramitación»)

Menú de la izquierda: «Inicio», «Solicitudes» y «Catálogos».

- **Inicio.** Resumen: solicitudes pendientes de tramitar, cargas de tarifa en curso y las últimas solicitudes. Botones «Abrir la bandeja», «Nueva carga» y «Abrir catálogos».
- **Solicitudes.** La bandeja con las solicitudes de todos los gardens.
  - Filtrar por estado («Todas», «Recibidas», «En revisión», «Tramitadas») y por garden.
  - Abrir una solicitud y moverla: «Pasar a En revisión» → «Marcar como Tramitada».
  - Con la solicitud «En revisión»: «Ajustar» la cantidad de una línea, con motivo obligatorio.
  - Enviar una «Nota para el socio».
- **Catálogos.** Las tarifas por proveedor.
  - Ver la tarifa vigente de cada proveedor, su versión y si tiene una carga en curso.
  - «Nueva carga»: subir archivos → procesar → revisar → publicar.
  - En la revisión, por cada fila: «Aceptar», «Corregir», «Excluir» o «Validar precio» (cuando el precio varía más de un 20 %). Las pestañas «Altas», «Cambios» e «Incidencias» filtran las filas.
  - «Descartar carga» si no se quiere publicar nada.
  - Pulsando el nombre de un proveedor: «Catálogo vigente» e «Historial de versiones».
- **Buscador de arriba.** Busca una solicitud, un proveedor o una carga.

### Socio (Berroa Garden y Garden Cornellà)

Los dos socios pueden hacer lo mismo; solo cambian su pedido y sus solicitudes. Menú de la izquierda: «Inicio», «Brico/Deco», «Planta Viva» y «Mis solicitudes».

- **Inicio.** Buscador grande, accesos a «Brico/Deco» y «Planta Viva», sus últimas solicitudes, el pedido actual y artículos destacados.
- **Brico/Deco y Planta Viva.** La lista de proveedores de cada bloque. Al pulsar uno se abre su catálogo.
- **Catálogo de un proveedor.**
  - Filtrar por nombre, por familia o con «Nuevo precio y novedades».
  - Ver en «Cuadrícula» (con fotos) o en «Tabla» (para pedir muchas referencias seguidas).
  - Añadir al pedido desde la lista o entrando en la ficha.
- **Buscador de arriba.** Busca por nombre, referencia, EAN o proveedor en todo el catálogo.
- **Ficha del artículo.** Precio por caja y por unidad, formato de compra, disponible, datos del artículo y «Añadir al pedido».
- **Mi pedido** (indicador de arriba a la derecha).
  - Cambiar cantidades, quitar líneas o «Vaciar pedido».
  - Ver «Por producto» o «Agrupar por proveedor», con el pedido mínimo y el porte de cada proveedor.
  - «Revisar y enviar» → «Enviar solicitud a Jardinarium».
- **Mis solicitudes.** Pestañas «Abiertas» e «Histórico». En cada solicitud: estado, líneas, importes, seguimiento y «Repetir pedido».

## Si algo no sale como esperas

- **No aparece el desplegable «Perfil» ni el guion:** estás en modo «Libre». Pulsa «Guiado» en la barra de arriba.
- **«Nueva carga» no deja procesar:** falta añadir al menos un archivo.
- **El socio no ve «Nuevo precio»:** todavía no se ha publicado la tarifa (parte 1, pasos 8 y 9).
- **Quieres empezar de cero:** «Reiniciar demo» → «Sí, reiniciar».
