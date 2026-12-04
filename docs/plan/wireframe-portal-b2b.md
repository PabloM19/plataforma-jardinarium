# Wireframe navegable del portal B2B de Jardinarium

Plan por fases · 04/12/2026 · Reunión de contraste: 10/12/2026, 14:00.
Fuente de verdad de la feature. Marca cada fase `[x]` al cerrarla y anota aquí las desviaciones.

## Dudas y supuestos

- ✓ **Confirmado:** el alcance es el hilo completo conectado (socio + Central + carga de tarifas simulada). Quedan fuera campañas, acceso de proveedor, configuración y gestión de socios.
- ✓ **Confirmado:** los datos son reales de centrojardineria.eu. Los extrae el orquestador con la sesión del usuario (Fase 1) y no incluyen datos personales de contacto de terceros.
- ✓ **Confirmado:** React Router actual es la **v8** (paquete `react-router`; `react-router-dom` ya no existe). Usamos el **modo datos** (`createBrowserRouter` + `RouterProvider`) sin el plugin de framework. Así no hay SSR ni el requisito de Node ≥ 22.22 del plugin.
- ✓ **Confirmado:** Tailwind v4 se configura con `@tailwindcss/vite`, y los tokens van en `@theme` dentro del CSS, sin `tailwind.config.js`.
- ✓ **Confirmado:** `Intl.NumberFormat('es-ES')` **no agrupa los miles con 4 cifras** (da `1240,50 €`). Hay que usar `useGrouping: 'always'` para obtener `1.240,50 €`. Lo cubre un test.
- ⚠️ **Precios:** todos los importes son **sin IVA** y el precio neto es **por unidad**. El precio de un formato es precio unitario × unidades del formato. La extracción guarda el texto literal del precio (`precioOrigenTexto`) para poder auditar la normalización. Si el portal da el precio por caja, el normalizador lo divide y lo marca.
- ⚠️ **Disponible de planta:** es una foto fechada del vivero. **No se descuenta** con las solicitudes enviadas, igual que en la realidad: el vivero no se entera hasta la siguiente actualización. Limita lo que cabe en el carrito de cada garden y avisa con «Disponible según vivero a DD/MM/AAAA. Central confirma al tramitar». Ver la pregunta abierta 2.
- ⚠️ **Pedido mínimo:** si no se llega, se muestra un aviso con lo que falta, pero no impide enviar. Central decide. Va rotulado «a validar».
- ⚠️ **Porte:** puede ser *conocido* (importe fijo y, opcionalmente, gratis desde X €) o *pendiente* («lo confirma Central»). El total de la solicitud suma solo los portes conocidos y rotula los pendientes.
- ⚠️ **Numeración:** un número único por solicitud (`SOL-2026-0001`) con bloques por proveedor (modelo V1). Rotulado «a validar el 10/12».
- ⚠️ **Publicación parcial:** está permitida. Las filas pendientes o excluidas conservan su versión anterior. Las bajas no se generan ni se tratan (decisión pendiente con Jardinarium). Se rotula.
- ⚠️ **Lote simulado:** en vez de un único JSON escrito a mano, se genera con un **generador determinista** a partir del catálogo vigente del proveedor elegido y de artículos reales reservados para «alta». Cumple la decisión 5 («resultado predefinido y coherente con la semilla») y además funciona con cualquier proveedor en modo libre. El guion usa un proveedor fijo.
- ⚠️ **Alcance de la extracción:** son 2 proveedores Brico/Deco y 2 viveros con artículos (unos 25–35 por proveedor, más 3 reservados para altas). Los demás proveedores del directorio aparecen sin artículos y muestran «Sin catálogo vigente en la demo», que es el estado vacío del dossier. El orquestador puede ajustar el número.
- ⚠️ **Imágenes:** se supone que las fotos de producto son URL públicas (`wp-content/uploads`) que el script descarga. Si exigen sesión, las guarda el orquestador en `datos/crudo/img/`.
- ⚠️ **Login simulado:** cualquier contraseña vale y no hay seguridad real. Los precios reales viajan en el bundle. La URL pública se protege en Vercel (ver Riesgos y la pregunta abierta 1).
- ⚠️ **Fechas:** los eventos nuevos usan el reloj real. Las solicitudes históricas del escenario llevan fechas fijas de noviembre de 2026. En dominio, el reloj se inyecta como parámetro para poder testearlo.

### Decisiones del usuario (04/12, tras revisar el plan)
- Plan aprobado. Autonomía para avanzar fase a fase; avisar al cerrar cada fase con URL y qué probar.
- **Vercel Hobby** (gratuito). Proteger con Vercel Authentication y `noindex`.
- **Disponible de planta:** no se descuenta con las solicitudes enviadas (lo propuesto). Limita el carrito.
- **Desviación de la Fase 1, el catálogo completo:** la API pública de WooCommerce (`/wp-json/wc/store/v1/products`) da los 4.759 artículos sin sesión. Por eso se meten los **7 proveedores con su catálogo completo**, con estas reglas:
  - las fotos de los artículos se cargan desde la URL del portal (con *lazy loading*);
  - unos 150 artículos del guion y de los destacados se guardan en local como webp;
  - el catálogo va en un chunk JSON aparte, cargado bajo demanda;
  - el proveedor se asigna por marca (Deroma → fansa, Coplant → coplant, Fiskars/Gerber → fiskars-gerber, Poleplants → poleplants) y por listado de tienda para los que no tienen marca (hortalia, catral-nortene, sidipal).
- **Ruta del crudo:** `datos/extraccion/` en la raíz del repositorio (ignorada en git), en lugar de `app/datos/crudo/`.
- **Hallazgo para la reunión:** la Store API pública expone los precios netos de socio sin iniciar sesión.

- **Rediseño (04/12, noche):** el usuario considera «horrible» el diseño de Stitch. La interfaz es un diseño propio, tipo SaaS B2B de compras: moderno, limpio, con las fotos de producto como protagonistas, sobre la marca Jardinarium. Stitch solo sirve para saber qué información lleva cada pantalla. A partir de la Fase 3 se aplica a cada pantalla nueva, y el shell de la Fase 0 se ajusta al mismo nivel.
- **Autonomía (04/12, noche):** las fases se encadenan sin esperar el «sigue» del usuario. Un dato que baila no bloquea una fase.

### Hechos de la extracción (04/12) y sus consecuencias
- **Datos en crudo:**
  - `datos/extraccion/raw/products-*.json`: 4.759 artículos de la Store API;
  - `datos/extraccion/proveedores.json`: los 7 proveedores con vertical, fecha (o `null`), logo, total del portal y regla de asignación.
- **Asignación de proveedor** (verificada contra los totales de cada tienda; COPLANT da 967 por la API y la tienda mostraba 965, y se toma la API como fuente):
  - por marca;
  - excepción: los 202 artículos Deroma que no están en el rango de ids de FANSA (`9204-9395,9597,9601-10397`) son de COPLANT.
- **Precio:**
  - `prices.price` es el neto socio en céntimos y `regular_price` el PVP; en planta coinciden;
  - es el precio **por unidad de venta**;
  - el múltiplo de compra sale de `add_to_cart.multiple_of`/`minimum`: hay 2.389 artículos con múltiplo 1 y el resto entre 2 y 50 (con un caso de 300).
- **Equivalencias de planta** (en `description`):
  - Poleplants: «Cajas por piso / Pisos por carro»;
  - Coplant: «Plantas por piso / Plantas por carry».
- **Datos que el portal no tiene, y cómo se resuelven:**
  - Stock: no hay cifras. El disponible numérico de planta se **genera de forma determinista** y se marca como simulado (`disponible.origen = 'simulado'`).
  - EAN: no hay. La referencia es el `sku`.
  - Pedido mínimo y portes: no están publicados. Se definen en `escenario-demo.ts` como condiciones de demo y se rotulan.
- **Persistencia (crítico para la Fase 2):** el catálogo (unos 4.759 artículos) **no se persiste** en `localStorage`, porque se pasaría de cuota. Solo se persiste el estado mutable:
  - carritos, solicitudes, lotes y eventos;
  - por proveedor, las versiones de catálogo como *overrides* (precios cambiados, altas publicadas).
  
  El catálogo base se construye en tiempo de ejecución a partir de la semilla, que se carga como chunk aparte con `import()` dinámico y una pantalla de carga.

## Objetivo

Tener para el 10/12 un wireframe navegable sin backend en el que se pueda seguir **una referencia real** de punta a punta. Central carga una tarifa (simulada), revisa y publica. El socio ve el nuevo precio, la pide en su formato correcto y envía la solicitud. Central la tramita y el socio sigue su estado. Todo con cifras que cuadran y con aislamiento entre gardens.

## Métrica de éxito

1. El e2e `hilo-completo.spec.ts` (Playwright) recorre los 4 pasos del guion sin intervención y comprueba que:
   - el precio publicado aparece en el catálogo del socio con el badge «Nuevo precio»;
   - la solicitud aparece en la bandeja de Central y el contador sube en 1;
   - el estado «Tramitada» se ve en «Mis solicitudes» de Garden A;
   - Garden B no ve esa solicitud.
2. `npm test` pasa con **≥ 40 tests de dominio**: múltiplos, totales, transiciones, publicación, congelado de precio, aislamiento, búsqueda, formato y semilla.
3. `validarSemilla()` devuelve 0 errores con la semilla real.
4. Ninguna cifra de la UI está escrita a mano. `grep` de importes literales (`[0-9]+,[0-9]{2} €`) en `src/pages` y `src/ui` devuelve 0 resultados.

## Fuera de alcance

- Campañas, acceso autónomo de proveedor, configuración y gestión de socios. Como mucho, un listado de socios P1 si sobra tiempo en la Fase 7.
- Backend, autenticación real, procesamiento real de archivos (OCR o lectura de XLSX) y envío de correos.
- Bajas de referencias, reversión de versiones, edición de una solicitud por el socio tras enviarla y pagos o checkout.
- Diseño móvil completo. Solo se garantiza que no se rompa a 390 px: barra lateral plegable, tablas con desplazamiento interno y ningún CTA tapado.

## Arquitectura

### Stack (con versión mayor fijada en `package.json`)

| Pieza | Elección | Motivo |
|---|---|---|
| UI | React 19 + Vite 7 + TypeScript `strict` | Stack habitual del estudio (HerbaQuiz) |
| Estilos | Tailwind v4 (`@tailwindcss/vite`), tokens en `@theme` | Tokens Stitch + marca en un solo CSS |
| Rutas | `react-router` v8, modo datos | Rutas anidadas por rol y guardas con `loader`/componentes |
| Estado | `zustand` v5 + `persist` (localStorage) | Simple; `version` + `migrate` = reset |
| Fuentes | `@fontsource-variable/inter`, `@fontsource/quicksand` (500/600/700) | Autoalojadas, sin CDN |
| Iconos | `lucide-react` | Locales, con *tree-shaking* |
| Tests | Vitest + Testing Library (jsdom) + Playwright (solo chromium) para e2e | Criterios comprobables ejecutando algo |
| Lint | ESLint 9 flat config + `typescript-eslint` + `eslint-plugin-react-hooks` | |
| Scripts de datos | `tsx` + `sharp` (solo devDependencies) | Normalizar la semilla y convertir fotos a webp |

### Módulos

```
app/
  index.html · package.json · vite.config.ts · tsconfig*.json · eslint.config.js
  vercel.json · playwright.config.ts
  datos/crudo/                 # captura del orquestador (FUERA de git): proveedores.json,
                               #   articulos-<slugOrigen>.json, img/
  scripts/construir-semilla.ts # crudo → src/data/semilla-portal.json + public/img/productos
  public/
    img/marca/emblema-jardinarium.png
    img/productos/<proveedorId>/<referencia-saneada>.webp   # ≤ 600 px, q≈75
    img/proveedores/<proveedorId>.webp                       # logo si existe
  src/
    main.tsx · router.tsx · estilos.css (@import "tailwindcss"; @theme {...})
    data/
      esquema-semilla.ts       # tipos de la semilla (abajo)
      semilla-portal.json      # datos reales normalizados (Fase 1)
      semilla-minima.json      # fixture pequeño y coherente para tests y para arrancar sin Fase 1
      escenario-demo.ts        # gardens, usuarios demo, plantillas de solicitudes históricas, guion
      validar-semilla.ts       # invariantes; usado por test y por el script
    domain/                    # TS puro, sin React. Todo testeado.
      tipos.ts · dinero.ts · fechas.ts · cantidades.ts · carrito.ts · solicitudes.ts
      catalogo.ts (versiones/publicación) · lote-simulado.ts · busqueda.ts · selectores.ts
      estado-inicial.ts        # semilla + escenario → EstadoDemo
      *.test.ts
    store/demo.ts              # zustand: estado + acciones que delegan en domain/
    ui/                        # Boton, Badge, Tarjeta, Tabla, CampoCantidad, Precio, Importe,
                               # Fecha, Aviso, EstadoVacio, Pestañas, LineaTiempo, Paso, Modal
    layout/                    # Shell (sidebar 260/72 + topbar 64), BarraDemo, GuardaRol,
                               # MenuSocio, MenuCentral, BuscadorGlobal, IndicadorPedido
    pages/acceso/ · pages/socio/ · pages/central/ · pages/NoEncontrado.tsx
  e2e/*.spec.ts
docs/despliegue.md
```

**Regla de capas:** `pages`/`ui` → `store` → `domain`. `domain` no importa nada de React ni del store. Ningún componente calcula totales: los pide a `domain` (`totalLinea`, `subtotalBloque`, `totalSolicitud`).

### Esquema de la semilla (`src/data/esquema-semilla.ts`)

Es lo que produce la Fase 1. Va separado del escenario de demo (gardens, usuarios e histórico), que no sale del portal.

```ts
export type Vertical = 'brico' | 'planta';
export type FechaISO = string; // 'AAAA-MM-DD'

export interface SemillaPortal {
  esquema: 1;
  fuente: 'centrojardineria.eu';
  extraidoEl: FechaISO;
  proveedores: SemillaProveedor[];
  articulos: SemillaArticulo[];
}

export interface SemillaProveedor {
  id: string;                     // slug estable propio: 'fansa-deroma'
  nombre: string;                 // nombre comercial tal como aparece
  vertical: Vertical;
  slugOrigen: string;             // '/b2b/<slugOrigen>/'
  urlOrigen: string;
  fechaActualizacion: FechaISO | null;   // null = «Fecha de actualización no registrada»
  logo: string | null;            // 'img/proveedores/<id>.webp'
  familias: string[];             // categorías visibles en su catálogo
  totalArticulosOrigen: number | null;   // recuento del portal (p. ej. 990)
  condiciones: {
    pedidoMinimo: number | null;  // € sin IVA; null = no informado
    porte: { tipo: 'conocido'; importe: number; gratisDesde: number | null }
         | { tipo: 'pendiente' };
    textoOrigen: string | null;   // literal de condiciones si existe
  };
  conArticulos: boolean;          // false = directorio sin catálogo en la demo
  // PROHIBIDO: email, teléfono, persona de contacto, dirección.
}

export interface SemillaArticulo {
  id: string;                     // `${proveedorId}:${referencia}`
  proveedorId: string;
  referencia: string;             // SKU tal cual
  ean: string | null;             // 8 o 13 dígitos; null si no consta
  nombre: string;
  nombreBotanico: string | null;  // planta
  familia: string;
  descripcion: string | null;
  atributos: Record<string, string>;     // 'Diámetro': '14 cm', 'Altura': '25-30 cm', 'Color'...
  imagenes: string[];             // rutas bajo public/: 'img/productos/<prov>/<ref>.webp'
  precioNeto: number;             // € por unidad, sin IVA (hasta 4 decimales)
  pvp: number | null;             // € por unidad, orientativo
  precioOrigenTexto: string;      // literal leído: '1,25 €' / '30,00 € caja'
  formato: {
    tipo: 'unidad' | 'pack' | 'caja' | 'bandeja';
    unidades: number;             // múltiplo de compra (caja de 24 → 24; unidad → 1)
    etiqueta: string;             // 'Caja 24 ud'
  };
  equivalencias: { cajasPorPiso: number | null; pisosPorCarry: number | null } | null;
  disponible: { cantidad: number; unidad: 'unidades' | 'cajas'; fecha: FechaISO } | null;
  urlOrigen: string;              // trazabilidad
  reservadoParaAlta: boolean;     // true = no está en v1; el lote simulado lo trae como «alta»
}
```

**Invariantes de `validarSemilla()`** (test y script):
- ids únicos;
- `proveedorId` existente;
- referencia única por proveedor;
- EAN con 8 o 13 dígitos y único en toda la semilla;
- `precioNeto > 0` y `pvp`, si existe, ≥ `precioNeto`;
- `formato.unidades` entero ≥ 1;
- `equivalencias` solo en planta;
- `disponible.cantidad` entero ≥ 0 y fecha válida ≤ `extraidoEl`;
- cada imagen existe en `public/`;
- cada proveedor con `conArticulos` tiene ≥ 5 artículos publicables y ≥ 2 reservados;
- ningún campo de texto contiene `@` ni teléfonos (`/\+?\d[\d\s]{8,}/`);
- hay al menos 1 artículo de planta en caja con equivalencias completas y 1 con `fechaActualizacion: null` a nivel de proveedor.

**`escenario-demo.ts`** (escrito a mano, sin cifras de importe):
- gardens: `berroa` (Berroa Garden) y `cornella` (Jardinarium Garden Cornellà);
- usuarios demo con nombres ficticios: 1 por garden y 1 de Central;
- `proveedorGuion`, el proveedor de la tarifa del guion;
- `solicitudesHistoricas`: plantillas `{gardenId, fecha, estadoFinal, lineas: [{articuloId, formatos}], nota}`. Precios y totales se calculan al construir el estado con el precio de la v1. Mínimo: 1 tramitada (Berroa, para «Repetir pedido»), 1 en revisión (Berroa) y 1 recibida (Cornellà).

### Modelo de dominio (`src/domain/tipos.ts`, resumen)

```ts
type Cent = number;                         // importes SIEMPRE en céntimos enteros
type EstadoSolicitud = 'recibida' | 'en_revision' | 'tramitada';
type Rol = 'socio' | 'central';

interface Producto extends Omit<SemillaArticulo, 'reservadoParaAlta'> {
  publicado: boolean;                       // false = reservado, todavía no en catálogo
  altaEnVersion: number | null;             // → badge «Novedad» si = versión vigente > 1
  cambioPrecioEnVersion: number | null;     // → badge «Nuevo precio» si = versión vigente
  precioAnterior: number | null;
}
interface VersionCatalogo { numero: number; publicadaEl: string | null; publicadaPor: string;
  loteId: string | null; resumen: { altas: number; cambios: number; pendientes: number; excluidas: number } }
interface CatalogoProveedor { proveedorId: string; versiones: VersionCatalogo[] } // vigente = última

interface LineaCarrito { productoId: string; formatos: number; precioAlAnadir: number }
// Carritos: Record<gardenId, LineaCarrito[]> → cada garden tiene el suyo

interface LineaSolicitud {                  // FOTO CONGELADA al enviar
  productoId: string; referencia: string; ean: string | null; nombre: string; imagen: string | null;
  formatoEtiqueta: string; unidadesPorFormato: number; precioNetoUnidad: number;
  pvp: number | null; versionTarifa: number;
  formatosSolicitados: number;              // lo que pidió el socio
  formatosActuales: number;                 // = solicitados salvo ajuste de Central
  ajuste: { motivo: string; por: string; el: string } | null;
}
interface BloqueSolicitud { proveedorId: string; proveedorNombre: string; lineas: LineaSolicitud[];
  pedidoMinimo: Cent | null; porte: { tipo: 'conocido'; importe: Cent } | { tipo: 'pendiente' } }
interface EventoSolicitud { tipo: 'creada' | 'estado' | 'ajuste' | 'nota'; el: string; por: string;
  estado?: EstadoSolicitud; texto?: string }
interface Solicitud { id: string; numero: string; gardenId: string; creadaEl: string;
  estado: EstadoSolicitud; bloques: BloqueSolicitud[]; notaSocio: string | null; eventos: EventoSolicitud[] }

type EstadoArchivo = 'en_cola' | 'analizando' | 'procesado' | 'error';
interface ArchivoLote { id: string; nombre: string; tamano: number; tipo: 'hoja' | 'pdf' | 'imagen' | 'no_admitido';
  estado: EstadoArchivo; inicioEl: string | null; duracionMs: number; error: string | null }
type TipoFila = 'alta' | 'cambio';
type Incidencia = 'identificador_duplicado' | 'formato_incompleto' | 'variacion_precio';
interface FilaLote { id: string; tipo: TipoFila; productoId: string; incidencia: Incidencia | null;
  anterior: Partial<Producto> | null; propuesto: Partial<Producto>;
  origen: { archivoId: string; ubicacion: string; valorLeido: string };
  decision: 'pendiente' | 'aceptada' | 'excluida' | 'corregida'; correccion: Partial<Producto> | null }
interface Lote { id: string; proveedorId: string; creadoEl: string; creadoPor: string;
  estado: 'borrador' | 'procesando' | 'en_revision' | 'publicado' | 'descartado';
  archivos: ArchivoLote[]; filas: FilaLote[]; versionResultante: number | null }

interface EstadoDemo { esquemaVersion: number; semillaHash: string; modo: 'guiado' | 'libre';
  sesion: { usuarioId: string } | null; productos: Record<string, Producto>;
  catalogos: Record<string, CatalogoProveedor>; carritos: Record<string, LineaCarrito[]>;
  vistaCarrito: 'producto' | 'proveedor'; solicitudes: Solicitud[]; contadorSolicitudes: number;
  lotes: Lote[] }
```

**Reglas de dominio** (funciones puras, cada una con su test):
- `cantidades.ts`:
  - `normalizarFormatos(n)` → entero ≥ 0;
  - `maxFormatos(producto)` → `floor(disponibleEnUnidades / unidades)`, o `Infinity` si no hay dato;
  - `ajustarAPermitido(n, producto)` → `{ formatos, aviso }`;
  - `unidades(formatos, producto)`;
  - `equivalencia(formatos, producto)` → «2 cajas = 48 ud · 0,5 pisos».
  - Piso y carry nunca son formatos comprables: solo se muestran como equivalencia.
- `dinero.ts`:
  - `totalLinea = round(precioNetoUnidad × unidades × 100)` en céntimos, calculado una vez;
  - los subtotales y totales suman céntimos;
  - `formatEuros(cent)` con `useGrouping: 'always'`.
- `carrito.ts`:
  - añadir suma formatos y vuelve a validar el máximo;
  - si el precio vigente ≠ `precioAlAnadir`, se marca «Precio actualizado»;
  - agrupar por proveedor da subtotal, aviso de mínimo y porte;
  - el total del carrito es la suma de los bloques más los portes conocidos.
- `solicitudes.ts`:
  - `crearSolicitud(carrito, productos, proveedores, garden, nota, el, contador)` congela las líneas y vacía el carrito del garden;
  - transiciones solo hacia delante (`recibida → en_revision → tramitada`): cualquier otra lanza un error;
  - `ajustarLinea` solo en `en_revision`, exige motivo, respeta múltiplos y disponible, y no deja la cantidad en negativo;
  - `anadirNota` en cualquier estado salvo tramitada;
  - `repetirPedido(solicitud, productos)` devuelve las líneas para el carrito con precio vigente, ajustadas al disponible, más la lista de avisos.
- `catalogo.ts`:
  - `publicarLote(estado, loteId, usuario, el)` aplica solo las filas `aceptada`/`corregida`;
  - crea la versión n+1 con su resumen y marca `cambioPrecioEnVersion`/`altaEnVersion`;
  - no toca `solicitudes`;
  - una fila con incidencia `pendiente` no se puede aceptar sin decisión explícita.
- `lote-simulado.ts`:
  - `procesarArchivos(archivos, ahora)` deriva el estado de cada archivo del tiempo transcurrido, así sobrevive a una recarga;
  - una extensión no admitida o un tamaño 0 dan `error`, con «Retirar» y «Sustituir»;
  - `generarFilas(proveedorId, productos, archivos)` es determinista (orden por referencia):
    - **altas:** todos los reservados del proveedor;
    - **cambios:** 1 de cada 4 publicados con ciclo +3 %, +5 %, −2 %;
    - **variación > 20 %:** el primer cambio pasa a +24 %, con incidencia `variacion_precio`;
    - **identificador duplicado:** la última alta repite el EAN de un publicado o, si el proveedor no tiene EAN, su referencia;
    - **formato incompleto:** una alta sin `pisosPorCarry` (planta) o sin `unidades` (Brico);
    - **origen:** se reparte por tipo de archivo (hoja → «Hoja Tarifa, fila N, col D»; pdf → «Pág. N, región»; imagen → «Foto, zona N»).
- `busqueda.ts`:
  - busca por nombre, nombre botánico, referencia y EAN;
  - ignora mayúsculas y tildes (NFD);
  - permite ámbito `todas | brico | planta` y filtro por proveedor;
  - solo incluye productos publicados.
- `selectores.ts`:
  - `solicitudesDeGarden(estado, gardenId)`;
  - `contadoresCentral(estado)` → `{ solicitudesPendientes, recibidas, lotesPorRevisar }`;
  - `versionVigente(proveedorId)`;
  - `badgesProducto(producto, catalogo)`;
  - `pasoGuion(estado)`, que deriva qué pasos del guion están hechos.

### Store (`src/store/demo.ts`)

- Un único store con `persist`:
  - `name: 'jardinarium-demo'`;
  - `version: ESQUEMA_ESTADO`;
  - `migrate: () => estadoInicial()`, es decir, cualquier cambio de esquema reinicia;
  - en `onRehydrateStorage`, si `semillaHash` ≠ hash de la semilla actual → `reiniciar()`.
- Las acciones son finas: leen el estado, llaman a `domain/` y guardan. Reciben `el = new Date().toISOString()` desde el store, nunca desde `domain`.
- `reiniciar()` vuelve a `estadoInicial()` y conserva `modo`.
- `estadoInicial()` construye:
  - los productos (los publicados en v1 y los reservados como no publicados);
  - el catálogo v1 por proveedor, con `publicadaEl = fechaActualizacion`;
  - los carritos vacíos;
  - las solicitudes históricas, creadas con `crearSolicitud` más las transiciones, con fechas fijas;
  - `contadorSolicitudes` coherente con lo anterior.

### Rutas por rol

| Ruta | Rol | Pantalla (base Stitch) |
|---|---|---|
| `/` | — | Redirige: sin sesión → `/acceso`; socio → `/socio`; central → `/central` |
| `/acceso` | — | Login simulado con usuarios de prueba (01–02) |
| `/socio` | socio | Inicio: buscador, accesos Brico/Deco y Planta Viva, resumen de mis solicitudes (03) |
| `/socio/brico`, `/socio/planta` | socio | Directorio de proveedores / viveros con fecha de actualización (06, 12) |
| `/socio/proveedor/:proveedorId?vista=cuadricula\|tabla&q=&familia=` | socio | Catálogo con dos vistas que conservan filtros y cantidades (07, 08, 13) |
| `/socio/buscar?q=&ambito=&proveedor=` | socio | Búsqueda global (09, 15) |
| `/socio/producto/:productoId` | socio | Ficha: formato, equivalencias y subtotal (10, 14) |
| `/socio/pedido?vista=producto\|proveedor` | socio | Carrito con dos vistas (nueva) |
| `/socio/pedido/revision` | socio | Revisión y envío (nueva) |
| `/socio/solicitudes?pestana=abiertas\|historico` | socio | Mis solicitudes (nueva) |
| `/socio/solicitudes/:id` (`?acuse=1`) | socio | Detalle con línea de tiempo; el acuse es un estado de esta vista y sobrevive a la recarga (nueva) |
| `/central` | central | Inicio con dos bandejas y contadores (05) |
| `/central/solicitudes`, `/central/solicitudes/:id` | central | Tramitación (25, 29) |
| `/central/catalogos` | central | Catálogos por proveedor: versión vigente, lotes en curso, «Nueva carga» (21, 28) |
| `/central/catalogos/nueva-carga?proveedor=` | central | Cajetín (nueva) |
| `/central/lotes/:loteId` | central | Procesamiento → revisión → publicación según `lote.estado` (24) |
| `/central/catalogos/:proveedorId` | central | Tabla vigente (precio socio + condiciones internas simuladas) e historial de versiones (28) |
| `*` | — | No encontrado |

- `GuardaRol` envuelve `/socio/*` y `/central/*`. Si el rol no coincide, muestra «Esta sección es de otro perfil» con un enlace a su inicio.
- Una solicitud de otro garden responde igual que una inexistente («Solicitud no encontrada»), así no se filtra su existencia.

### Cómo se conectan los lados

| Acción | Efecto observable |
|---|---|
| Central publica el lote | `catalogos[p].versiones` +1 y cambian los `productos` → el catálogo, la ficha y la búsqueda del socio muestran el precio nuevo, el badge «Nuevo precio»/«Novedad» y «Tarifa vN · vigente desde DD/MM/AAAA». El carrito marca «Precio actualizado» |
| El socio envía | Nueva `Solicitud` → la bandeja de Central y el contador +1. El carrito del garden queda vacío |
| Central cambia el estado, ajusta o anota | Nuevo evento → la línea de tiempo y el estado en «Mis solicitudes» del socio |
| Publicación posterior | Las solicitudes no cambian (líneas congeladas) |
| Cambio de rol a Garden B | Carrito y solicitudes propios; no ve los de A |

### Identidad visual (tokens en `estilos.css`)

- Marca:
  - `--color-marca: #006341`, `--color-marca-oscuro: #073c2d` y `--color-lima: #c6d400`;
  - la lima solo como acento puntual (badge «Nuevo», punto de la barra de demo), siempre con texto `#073c2d`;
  - el emblema va en la cabecera del sidebar.
- Stitch:
  - fondos `#F6F8F5` / `#FFFFFF`, bordes `#DFE5DF`/`#C5CDC5` y texto `#202924`/`#5C6960`;
  - acentos `brico #465970`, `planta #245F40` y `central #80683F`, con sus `-soft`;
  - estados success, warning, error e info de Stitch;
  - radios de 8, 10, 12 y 16;
  - la sombra ambiental de Stitch;
  - shell de 260/72 px con barra superior de 64 px.
- Tipografía: Quicksand 600/700 para la marca y los `h1`/`h2`; Inter para el resto. `tabular-nums` en importes, cantidades, referencias y EAN.
- Formatos: `formatEuros`, `formatFecha` (`DD/MM/AAAA`) y `formatUnidades` en `domain/`. La UI no usa `toFixed`.

### Modos de demo (`layout/BarraDemo.tsx`)

- Es una franja fija de 36 px sobre la barra superior, plegable con persistencia, con fondo `#073c2d`. Muestra «Demo · datos de centrojardineria.eu a DD/MM/AAAA · tarifas y solicitudes simuladas», el conmutador **Guiado / Libre**, el **selector de rol** (Berroa Garden / Cornellà / Central; solo en modo guiado) y **Reiniciar demo** con confirmación.
- **Modo guiado:** un panel lateral con 4 pasos (cargar tarifa → publicar una referencia → pedirla → seguir su tramitación). El estado de cada paso se **deriva de los datos** (`pasoGuion`), nunca de clics. El botón «Ir» de cada paso cambia de rol y navega al punto de partida.
- **Modo libre:** sin selector ni guion. Para cambiar de perfil hay que salir y volver a entrar por `/acceso`.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| **Plazo** (6 días) | El orden prioriza el hilo socio → tramitación (Fase 5 lista el 07/12). La carga de tarifas va después y el pulido al final. La Fase 1 corre en paralelo. Cada fase deja la app desplegable |
| **La extracción se retrasa o da datos irregulares** (precio por caja frente a unidad, sin EAN, sin fechas) | `semilla-minima.json` permite avanzar con las Fases 2–4. `precioOrigenTexto` y `validarSemilla()` detectan las rarezas. El normalizador marca y no inventa |
| **Precios reales en una URL pública** | Vercel Authentication con alcance «All Deployments» (gratis en todos los planes según el changelog de Vercel; comprobarlo en Settings). `noindex` en meta y en la cabecera `X-Robots-Tag`. Confirmación del usuario antes de la primera URL (regla del proyecto) |
| **Términos de Vercel Hobby** (uso no comercial) en un proyecto de cliente | Pregunta abierta 1 |
| **Derechos de fotos de proveedores** | Uso interno para la demo y la reunión, sin indexar. Nombrar la fuente en la barra de demo |
| **Peso del bundle o de las imágenes** | Fotos webp ≤ 600 px (≈ 40 KB). Criterio: `dist/` ≤ 12 MB y JS ≤ 400 KB gzip |
| **Desincronización entre persistencia y semilla** al cambiar código | `esquemaVersion` + `semillaHash` → reset automático. «Reiniciar demo» siempre visible |
| **Incoherencias por cálculo en la UI** | Céntimos enteros, totales solo desde `domain/` y un `grep` de literales en el criterio de cada fase de UI |
| **El temporizador del procesamiento se pierde al recargar** | El estado se deriva de `inicioEl` + `duracionMs`, no de `setTimeout` |
| **Playwright añade tiempo de instalación** | Solo chromium; si falla la descarga, los e2e se marcan como pendientes y `aceptacion` usa los tests de componentes. Se anota como desviación |

## Costes

- Desarrollo y tests: **ninguno**. No hay APIs de pago y no hay IA en bucle.
- Vercel: **0 €** en Hobby, pero sus términos limitan el uso comercial. Pro cuesta **20 $/mes** por miembro. Password Protection no existe en Hobby y es un extra de pago en Pro, así que no se usa: basta con Vercel Authentication. **No se contrata nada sin aprobación** (pregunta abierta 1).
- GitHub: 0 € (repositorio privado gratuito).

## Fases

Calendario orientativo:
- **04/12:** Fase 0 (y Fase 1 en paralelo);
- **05/12:** Fases 2 y 3;
- **06/12:** Fase 4;
- **07/12:** Fase 5 → **hilo socio ↔ Central demostrable**;
- **08/12:** Fase 6;
- **09/12:** Fase 7 y ensayo;
- **10/12 por la mañana:** margen.

**Puerta común a todas las fases:** `npm run lint`, `npm test` y `npm run build` en verde dentro de `app/`. Además, un commit `feat(<ámbito>): ...`.

### Fase 0 — Andamiaje, tokens, shell y despliegue  [x]
- Tareas:
  - Crear `app/` con Vite + React 19 + TS estricto (`strict`, `noUncheckedIndexedAccess`).
  - Instalar Tailwind v4, react-router v8, zustand, lucide-react y las fuentes con `@fontsource`.
  - Configurar Vitest + Testing Library + jsdom, Playwright (chromium) y ESLint.
  - Crear `estilos.css` con los tokens de marca y de Stitch en `@theme`. Copiar el emblema a `public/img/marca/`.
  - Montar el shell: sidebar 260/72 plegable, barra superior de 64 px con buscador (inactivo) e indicador de pedido (vacío). Esqueletos de `MenuSocio`/`MenuCentral` y router con rutas placeholder para cada ruta de la tabla. `GuardaRol` con una sesión fija temporal.
  - Componentes `ui/` base: Boton, Badge, Tarjeta, Tabla, Aviso, EstadoVacio.
  - Escribir los tipos de `src/data/esquema-semilla.ts` (tal como están en este plan) y `semilla-minima.json` (2 proveedores Brico, 1 vivero, unos 12 artículos y 2 reservados; marcado como fixture). Así la Fase 1 trabaja contra un contrato cerrado.
  - Crear `vercel.json` con la reescritura SPA `{"source":"/(.*)","destination":"/index.html"}` y las cabeceras `X-Robots-Tag: noindex` y `X-Content-Type-Options: nosniff`. Añadir `<meta name="robots" content="noindex">`.
  - Redactar `docs/despliegue.md`, sin ejecutar nada: instalar `gh` y `vercel`, crear el repositorio privado, importarlo en Vercel con raíz `app/`, build `npm run build` y salida `dist`, activar Vercel Authentication con «All Deployments» y confirmar con el usuario antes de compartir la URL.
  - Añadir `app/datos/crudo/` y `app/test-results/`/`playwright-report/` a `.gitignore`.
  - Actualizar los comandos en `CLAUDE.md`.
- Archivos previstos:
  - `app/{package.json,vite.config.ts,tsconfig.json,tsconfig.app.json,tsconfig.node.json,eslint.config.js,playwright.config.ts,vercel.json,index.html}`
  - `app/src/{main.tsx,router.tsx,estilos.css}`
  - `app/src/layout/*`, `app/src/ui/*`
  - `app/src/data/{esquema-semilla.ts,semilla-minima.json}`
  - `app/src/pages/**` (placeholders)
  - `app/public/img/marca/emblema-jardinarium.png`
  - `app/e2e/humo.spec.ts`
  - `docs/despliegue.md`, `.gitignore`, `CLAUDE.md`
- Criterios de aceptación:
  - `cd app && npm run lint && npm test && npm run build` termina con código 0.
  - `npm run e2e -- humo.spec.ts` pasa: `/socio` y `/central` renderizan el shell con el emblema y el menú de su rol, y `/socio/inexistente` muestra «No encontrado».
  - `grep -rE "fonts.googleapis|fonts.gstatic|cdn\." app/dist` no devuelve nada.
  - `app/dist/index.html` contiene `noindex`, y `vercel.json` es JSON válido (`node -e "JSON.parse(require('fs').readFileSync('vercel.json'))"`).
  - Un test unitario comprueba que el token `--color-marca` vale `#006341` en el CSS compilado (`grep -- "--color-marca: #006341" dist/assets/*.css`).
  - `npx tsc --noEmit` pasa con `semilla-minima.json` tipado como `SemillaPortal`.
- Revisiones: revisor + seguridad (dependencias nuevas, cabeceras) + qa-visual.

- **Cerrada el 04/12.** Desviaciones:
  - la semilla mínima es `semilla-minima.ts` con `satisfies SemillaPortal`, no un `.json`;
  - `@theme static`;
  - el test de tokens lee el CSS fuente y el CSS compilado se comprueba con grep (el minificador quita el espacio);
  - `SemillaArticulo.destacado` y las URL absolutas en `imagenes`;
  - shell con cajón móvil por debajo de `md` y su e2e `movil.spec.ts`;
  - cabeceras `Referrer-Policy` y `frame-ancestors 'none'`;
  - react-router 8 pide Node ≥ 22.22 (aviso de `engines` en local).

  Pendiente para la Fase 7: llevar el foco dentro del cajón móvil (o `inert` en el fondo) y acortar el placeholder del buscador en móvil.

### Fase 1 — Extracción de datos reales (en paralelo con las Fases 0, 2 y 3)  [x]
- Tareas:
  - **1a. Orquestador:** navegar centrojardineria.eu con la sesión del usuario.
    - Directorio Brico/Deco: todos los proveedores visibles, con nombre, fecha y recuento.
    - Directorio de Planta Viva: todos los viveros.
    - Para 2 proveedores Brico/Deco (uno con macetas en caja de 24) y 2 viveros (uno con «fecha no registrada» si se da): unos 25–35 artículos, más 3 extra por proveedor para «alta».
    - Por artículo: referencia, EAN, nombre, familia, atributos, precio(s) literales, múltiplo/caja, equivalencias, disponible y fecha, URL de imagen y URL de origen.
    - Guardarlo en `app/datos/crudo/` (proveedores.json, `articulos-<slugOrigen>.json`, `img/` si hace falta).
    - **No copiar** emails, teléfonos ni personas.
    - Ritmo prudente: navegación normal, sin scraping masivo.
  - **1b. Implementador:** `scripts/construir-semilla.ts` (tsx).
    - Lee el crudo y normaliza: slugs, precios a número por unidad, formatos, fechas ISO y referencias saneadas para el nombre de archivo.
    - Descarga o convierte las imágenes a webp ≤ 600 px con sharp en `public/img/productos/<proveedorId>/`.
    - Marca `reservadoParaAlta`.
    - Escribe `src/data/semilla-portal.json`.
    - Ejecuta `validarSemilla()` y termina con código ≠ 0 si hay errores.
  - `validar-semilla.ts` con todas las invariantes del esquema, más un test que lo aplica a la semilla real y a la mínima.
- Archivos previstos:
  - `app/datos/crudo/**` (no va a git)
  - `app/scripts/construir-semilla.ts`
  - `app/src/data/{validar-semilla.ts,validar-semilla.test.ts,semilla-portal.json}`
  - `app/public/img/productos/**`, `app/public/img/proveedores/**`
  - `app/package.json` (script `semilla`, devDeps `tsx`, `sharp`)
- Criterios de aceptación:
  - `npm run semilla` termina con código 0 e imprime «0 errores» y el recuento por proveedor.
  - `npm test -- validar-semilla` pasa con la semilla real y con la mínima, incluido el test de que no hay emails ni teléfonos.
  - Recuentos: ≥ 4 proveedores con `conArticulos`, ≥ 100 artículos publicables, ≥ 8 reservados y ≥ 1 artículo de planta con caja y equivalencias completas.
  - `du -sh app/public/img/productos` ≤ 8 MB, y todas las rutas de `imagenes` existen (lo comprueba `validarSemilla`).
  - `git status --porcelain app/datos/crudo` no lista nada (ignorado).
- Revisiones: revisor + seguridad (datos de terceros, entradas externas, dependencia `sharp`).

- **Cerrada el 04/12** (aceptación PASA; revisor en FALLA tras 3 vueltas por detalles de datos que el usuario acepta como «datos que bailan» en una demo). Desviaciones:
  - el crudo sale de la Store API pública (`datos/extraccion/`, ignorado) en lugar de navegar con sesión: 7 proveedores con el catálogo completo (4.759 artículos, 4.738 publicables y 21 reservados);
  - normalización pura en `scripts/normalizar.ts`, con tests y las tablas `PERFILES` y `PARSERS_NOMBRE`;
  - esquema ampliado: `outlet`, `destacado`, `disponible.origen` (`simulado`|`portal`), `equivalencias.plantasPorPiso`/`plantasPorCarry`; semilla en formato compacto que hidrata `cargar-semilla.ts` como chunk aparte con `import()`;
  - el disponible de planta se simula de forma determinista y la fecha es la del proveedor o `extraidoEl`;
  - el validador exige `https://centrojardineria.eu/`, rechaza HTML y teléfonos y comprueba `familia ∈ proveedor.familias`;
  - 62 de los 150 destacados tienen una foto de origen menor de 300 px, porque no hay mejores en el portal;
  - el respaldo de `sips` para el logo .bmp solo funciona en macOS (`docs/semilla.md`);
  - `app/.gitignore` creado por `vercel link`.

  **Fallos de datos conocidos** (no bloquean, se arreglan si sobra tiempo):
  - los 60 artículos solo-OUTLET reciben la familia principal del proveedor; mejor sería una familia «Outlet»;
  - en Coplant, un N/N precedido de «Ø» se toma como altura (p. ej. «Olea europaea 150L … Ø40/60»);
  - unas 105 descripciones de Fiskars tienen la cabecera partida en dos líneas (la cabecera suele repetir el nombre);
  - algunas claves de atributo de Fiskars son frases de marketing.

### Fase 2 — Dominio y store (lógica pura con tests)  [x]
- Tareas:
  - Implementar `domain/` completo según «Reglas de dominio»: tipos, dinero, fechas, cantidades, carrito, solicitudes, catálogo/publicación, lote simulado, búsqueda, selectores y estado inicial.
  - `escenario-demo.ts` con los gardens, usuarios, histórico y proveedor del guion.
  - `store/demo.ts` con persist, `migrate` = reset, comprobación de `semillaHash` y `reiniciar()`.
  - La app usa `semilla-portal.json` si existe; si no, `semilla-minima.json`. La elección se hace con un import explícito en `estado-inicial.ts`, sin magia.
  - Tests unitarios de cada regla.
- Archivos previstos: `app/src/domain/*.ts`, `app/src/domain/*.test.ts`, `app/src/data/escenario-demo.ts`, `app/src/store/demo.ts`, `app/src/store/demo.test.ts`.
- Criterios de aceptación (cada uno es un test con nombre reconocible y `npm test` pasa entero; total ≥ 40 tests):
  - `formatEuros(124050)` === `'1.240,50 €'` y `formatFecha('2026-12-10')` === `'10/12/2026'`.
  - Caja de 12 con disponible de 30 unidades: `maxFormatos` = 2. Pedir 3 da 2 con aviso. Pedir −1 da 0.
  - `equivalencia` de 28 cajas (4 cajas/piso, 7 pisos/carry) indica «1 carry».
  - El total del carrito es igual a la suma de los subtotales de bloque más los portes conocidos, con 3 casos que incluyen precios con 3 decimales. No hay error de redondeo en la suma.
  - `crearSolicitud` congela el precio: después de `publicarLote` con +5 %, el total de la solicitud no cambia y el producto sí.
  - Transiciones: recibida → en_revision → tramitada válidas. tramitada → recibida y recibida → tramitada lanzan un error.
  - `ajustarLinea` en `recibida` lanza un error. Sin motivo lanza un error. En `en_revision` recalcula el total y añade un evento.
  - `publicarLote` aplica solo las aceptadas o corregidas, deja `pendientes` en la versión anterior y crea la versión n+1 con un resumen que cuadra con las filas.
  - `generarFilas` es determinista (2 ejecuciones dan el mismo resultado) y produce ≥ 1 alta, ≥ 1 cambio y exactamente 1 incidencia de cada tipo, tanto para el proveedor del guion como para otros 2 proveedores (regla sin parches).
  - El estado del archivo derivado del tiempo es `analizando` a mitad de duración y `procesado` al final. `.exe` da `error`.
  - `buscar('ciclamen')` encuentra «Cyclamen»/«Ciclamen» y se salta las tildes. Busca por EAN exacto y por referencia parcial. Los reservados no aparecen.
  - `solicitudesDeGarden(estado, 'cornella')` no contiene ninguna solicitud de `berroa`.
  - `contadoresCentral(estadoInicial())` coincide con un recuento hecho a mano a partir del escenario.
  - Store: persistir, cambiar `ESQUEMA_ESTADO` y rehidratar devuelve el estado inicial. `reiniciar()` restaura las solicitudes del escenario.
- Revisiones: revisor.

- **Cerrada el 04/12** (revisor opus PASA en la vuelta 2; aceptación PASA; 141 tests). Desviaciones:
  - `EstadoDemo` no guarda `productos`: guarda `overrides` (precio, alta, badges) y los productos vigentes se derivan de la semilla más los overrides, memoizados;
  - no hay respaldo a `semilla-minima` en la app: el store carga siempre la real con `cargarSemilla()`; la mínima solo la usan los tests (`domain/fixtures.ts`);
  - `semillaHash` se comprueba en `iniciar()` e incluye el escenario (`condicionesDemo`, `solicitudesHistoricas`);
  - el escenario tiene 4 solicitudes históricas (SOL-2026-0001 a 0004) con líneas reales elegidas de forma determinista;
  - las condiciones de demo (mínimo y porte) viven en `escenario-demo.ts` y la UI debe rotularlas como «condiciones de demo»;
  - `reiniciar()` cierra la sesión (la Fase 5 lleva a `/acceso` con el selector de rol);
  - EAN: solo en la semilla mínima; la real no lo trae;
  - la búsqueda normaliza `y→i` además de las tildes;
  - firmas ampliadas: `crearSolicitud` con objeto de parámetros, `enviarCarrito`, `generarFilas(…, vertical)`, `decidirFila(…, productos)`, `porteEfectivo` con `gratisDesde`, `Lote.tipoCarga`/`fechaDocumento`;
  - un solo lote en curso por proveedor; las filas «cambio» solo corrigen precio y pvp;
  - la sesión sigue en `layout/sesion-temporal.ts` hasta la Fase 5.

  Pendiente para la Fase 6: `descartarLote` (un lote vacío bloquea al proveedor hasta reiniciar), unicidad de referencia/EAN entre filas del mismo lote y `pvp ≥ precioNeto` en las correcciones. Para la Fase 7: aviso con el nombre del formato («35 cajas» en vez de «35 formatos»).

### Fase 3 — Socio: descubrir y añadir al pedido  [x]
- Tareas:
  - Inicio del socio: buscador con ámbito, accesos a Brico/Deco y Planta Viva, «Mis solicitudes» con recuento real, y el pedido actual.
  - Directorios: tarjeta con fecha o «Fecha de actualización no registrada», «Sin catálogo vigente en la demo» y la versión de tarifa.
  - Catálogo de proveedor:
    - cabecera con pedido mínimo, porte y «Tarifa vN · vigente desde»;
    - vista **cuadrícula** y vista **tabla de pedido rápido** (selección múltiple, `CampoCantidad` en formatos con las unidades y la equivalencia en vivo, «Añadir selección (importe)»);
    - filtros por familia y texto, que se conservan al alternar de vista y al volver de la ficha (en la URL).
  - Búsqueda global por nombre, referencia o EAN con filtro de proveedor, y estado sin resultados que conserva el término y ofrece «Quitar filtros».
  - Ficha: foto o estado neutro, atributos, precio neto y PVP orientativo, formato, equivalencias caja/piso/carry, disponible con fecha y selector en formatos con subtotal.
  - Badges «Nuevo precio» y «Novedad» (dependen del selector; con v1 no aparecen).
  - El indicador de pedido de la barra superior muestra el número de líneas y el total, y apunta a `/socio/pedido` sea cual sea la vertical.
- Archivos previstos: `app/src/pages/socio/{Inicio,Directorio,CatalogoProveedor,Busqueda,Ficha}.tsx`, `app/src/ui/{CampoCantidad,Precio,Importe,TarjetaProducto,TablaPedidoRapido,BadgesProducto}.tsx`, `app/src/layout/{BuscadorGlobal,IndicadorPedido}.tsx`, tests de componentes y `app/e2e/socio-descubrir.spec.ts`.
- Criterios de aceptación:
  - e2e `socio-descubrir.spec.ts`:
    - buscar una referencia real de la semilla y abrir la ficha;
    - fijar 2 cajas → el subtotal mostrado es igual a `formatEuros(totalLinea)` calculado en el test a partir de la semilla;
    - añadir → el indicador muestra «1 línea · <mismo importe>».
  - e2e: en la tabla de pedido rápido, escribir 5 en un artículo de caja 24 con disponible de 72 ud → el campo queda en 3 cajas y se ve un aviso. Cambiar a cuadrícula y volver conserva el filtro de familia (`?familia=` en la URL).
  - e2e: buscar `zzzz-sin-resultados` muestra el estado vacío con el término y el botón «Quitar filtros».
  - Test de componente: `CampoCantidad` solo emite múltiplos enteros de formato ≥ 0.
  - `grep -rEn "[0-9]+,[0-9]{2} ?€" app/src/pages app/src/ui` no devuelve nada.
- Revisiones: revisor + qa-visual.

- **Cerrada el 04/12** (revisor PASA en la vuelta 2, qa-visual PASA, aceptación PASA; 157 tests y 17 e2e). Desviaciones:
  - rediseño propio (sidebar verde oscuro con acento lima, hero con degradado, tarjetas con la foto protagonista); también se restilizó el shell de la Fase 0;
  - el e2e del tope usa un artículo real de COPLANT con disponible = 3 cajas, porque no existe «caja 24 con 72 ud»; el caso literal lo cubre el test de `CampoCantidad`;
  - el indicador de pedido muestra el subtotal de mercancía sin portes (`subtotalCarrito`); el total con portes está en el pedido (Fase 4);
  - `layout/Preparacion.tsx` carga la semilla con una pantalla de marca y abre una sesión temporal (`usr-berroa` / `usr-central`) hasta la Fase 5;
  - la fecha del disponible se unifica en `construirBase` con la fecha del proveedor cuando consta;
  - las equivalencias se muestran como referencia fija («1 piso = 5 cajas · 1 carry = 8 pisos») y con pisos o carries completos;
  - los destacados de inicio tienen un tope de 300 € por formato;
  - la tabla de pedido rápido es una lista de tarjetas por debajo de `md`, y la barra de selección es `sticky`;
  - el buscador global solo funciona para el socio.

  Pendiente para la Fase 7: ids únicos en los avisos de `CampoCantidad` (tabla y tarjetas comparten DOM), montar solo la vista activa, combobox ARIA en el buscador y `etiquetaVersionCorta` en el directorio.

### Fase 4 — Socio: carrito, envío y seguimiento  [x]
- Tareas:
  - Carrito con conmutador **Por producto** (lista plana con el proveedor en pequeño) / **Agrupar por proveedor** (bloques con subtotal, aviso de pedido mínimo y porte conocido o pendiente). Editar cantidad, eliminar, «Precio actualizado» y estado vacío.
  - Revisión: garden, destino «Jardinarium · Central de compras», bloques, importes («sin IVA»), nota, aviso «Numeración única por solicitud · a validar el 10/12» y CTA «Enviar solicitud a Jardinarium».
  - Acuse en `/socio/solicitudes/:id?acuse=1`: número, resumen y enlaces. Sobrevive a la recarga porque lee la solicitud persistida.
  - Mis solicitudes con las pestañas Abiertas (recibida, en revisión) / Histórico (tramitada).
  - Detalle con bloques, líneas congeladas (precio y formato que se vieron, versión de tarifa), ajustes de Central (tachado → nuevo, con motivo) y línea de tiempo.
  - «Repetir pedido» desde el detalle o el histórico, con un resumen de los ajustes por disponible y por precio.
  - El aislamiento lo da el selector, y la ruta ajena responde «Solicitud no encontrada».
- Archivos previstos: `app/src/pages/socio/{Pedido,Revision,Solicitudes,DetalleSolicitud}.tsx`, `app/src/ui/{BloqueProveedor,LineaTiempo,EstadoSolicitudBadge,ResumenImportes}.tsx`, `app/e2e/socio-pedido.spec.ts`.
- Criterios de aceptación:
  - e2e: añadir un artículo Brico y uno de planta en caja → la vista agrupada muestra 2 bloques. El total mostrado es igual a la suma de los subtotales más los portes conocidos (calculado en el test desde la semilla). La vista por producto muestra el mismo total.
  - e2e: enviar → la URL contiene `acuse=1` y el número `SOL-2026-\d{4}`. Recargar sigue mostrando el acuse. El carrito queda vacío. La solicitud está en «Abiertas» con el estado «Recibida».
  - e2e: con la sesión de Cornellà (fijada en `localStorage` en el test), abrir la URL de la solicitud de Berroa muestra «Solicitud no encontrada» y la lista de Cornellà no la incluye.
  - e2e: «Repetir pedido» sobre la histórica tramitada del escenario carga sus líneas en el carrito con el precio vigente.
  - El `grep` de importes literales en `src/pages` y `src/ui` sigue sin devolver nada.
- Revisiones: revisor + qa-visual.

- **Cerrada el 04/12** (revisor, qa-visual y aceptación en PASA a la primera; 166 tests y 27 e2e). Desviaciones:
  - se reutiliza `BadgeEstado` en lugar de `EstadoSolicitudBadge`; se añaden `FilaLinea` y, en el dominio, `resumenCarrito`, `resumenSolicitud`, `lineasAjustadas` y `faltaParaMinimoBloque`;
  - el aviso de pedido mínimo no impide enviar («Central decide»);
  - «Repetir pedido» suma al pedido actual y muestra un panel de avisos (tope y cambio de precio) vía `location.state`;
  - `CampoCantidad` con `useId` y prop `minimo`; para quitar una línea está el botón «Quitar»;
  - e2e en el puerto 4180 (configurable con `E2E_PUERTO`): el 4173 lo usa otro proyecto de la máquina.

  Pendiente para la Fase 7:
  - **fotos sin conexión**: las fotos se cargan en directo de centrojardineria.eu; hay que copiar en local las del recorrido de demo y comprobar el estado neutro con `onError`;
  - con un aviso largo, la línea del pedido se comprime;
  - el bloque «Condiciones por proveedor» se repite en la vista por producto.

### Fase 5 — Central: tramitación, acceso y barra de demo (hilo socio ↔ Central completo)  [x]
- Tareas:
  - `/acceso`: login simulado con tarjetas de usuarios de prueba y formulario (aviso «Demo: cualquier contraseña»). Cierre de sesión. `GuardaRol` real con la sesión del store.
  - Inicio de Central con las dos bandejas: «Solicitudes de compra» (contador de pendientes y de recibidas nuevas) y «Catálogos por revisar» (lotes en procesamiento o en revisión; de momento 0 y «Nueva carga» desactivada hasta la Fase 6).
  - Lista de solicitudes con filtros por estado y garden.
  - Detalle: bloques, condiciones (pedido mínimo, porte) y condiciones internas simuladas. Acciones «Pasar a En revisión» y «Marcar como Tramitada» (solo las transiciones válidas), ajustar una línea (en múltiplos, motivo obligatorio), nota al socio y línea de tiempo.
  - `BarraDemo`: modo Guiado/Libre, selector de rol (solo en guiado) y «Reiniciar demo» con confirmación. Rótulo de origen de los datos.
- Archivos previstos: `app/src/pages/acceso/Acceso.tsx`, `app/src/pages/central/{Inicio,Solicitudes,DetalleSolicitudCentral}.tsx`, `app/src/layout/{BarraDemo,GuardaRol}.tsx`, `app/src/ui/{AjusteLineaModal,NotaSocio}.tsx`, `app/e2e/central-tramitacion.spec.ts`.
- Criterios de aceptación:
  - e2e: Berroa envía una solicitud → al cambiar a Central, el contador «Solicitudes de compra» es igual al valor inicial + 1 y la solicitud está arriba como «Recibida».
  - e2e: Central la pasa a En revisión, ajusta una línea de 3 a 2 cajas con motivo y escribe una nota, luego la marca como Tramitada. Con Berroa: estado «Tramitada», línea con 3 tachado → 2 y motivo, total recalculado igual al calculado en el test, y 4 eventos en la línea de tiempo (creada, en revisión, ajuste/nota, tramitada).
  - e2e: Central no muestra el botón «Marcar como Tramitada» en una solicitud «Recibida».
  - e2e: en modo libre no hay selector de rol. Entrar como Central en `/acceso` lleva a `/central`, y `/socio` con sesión de Central muestra «Esta sección es de otro perfil».
  - e2e: «Reiniciar demo» devuelve los contadores al estado inicial del escenario y vacía los carritos.
- Revisiones: revisor + seguridad (roles, guardas, aislamiento) + qa-visual.

- **Cerrada el 04/12** (revisor, seguridad, qa-visual y aceptación en PASA a la primera; 185 tests y 42 e2e). Desviaciones:
  - la línea de tiempo registra **5 eventos** (creada, en revisión, ajuste, nota, tramitada): ajuste y nota son eventos distintos;
  - Central lleva un acento propio dentro de la marca (tokens `--color-oro` y `--color-central-oscuro`) y la etiqueta del menú es «Solicitudes», con contador;
  - escenario v2: SOL-2026-0002 trae un ajuste de 3 a 2 con motivo y una nota de Central; hay una 5.ª histórica tramitada (SOL-2026-0005); los usuarios llevan cargo y correo `.example`;
  - sin sesión, `/socio` y `/central` llevan a `/acceso` en los dos modos; el selector de perfil también funciona en `/acceso` (guiado);
  - Catálogos y «Nueva carga» de Central muestran «Próximamente» hasta la Fase 6;
  - mejoras de la Fase 4 aplicadas: indicador «mercancía sin portes», `aria-label` «Reducir en una caja», aviso de cantidad no válida, placeholder corto en móvil y «Solicitud no encontrada» una sola vez.

  Pendiente para la Fase 7:
  - barra de demo plegable y rótulo de origen visible a 390 px;
  - «Faltan X para el mínimo» en solicitudes ya tramitadas;
  - `ajustarLinea` debe rechazar en el dominio un ajuste a la misma cantidad;
  - ajustar a 0 sin confirmación;
  - «Reiniciar» solo con icono en móvil;
  - marcar más claro el perfil de Central en móvil.

### Fase 6 — Central: carga de tarifas simulada, revisión, publicación y versiones  [x]
- Tareas:
  - `/central/catalogos`: tabla por proveedor (vertical, versión vigente y fecha, lotes en curso con incidencias) con «Nueva carga».
  - Cajetín:
    - selector de proveedor y tipo («Actualización de tarifa» / «Disponible»);
    - fecha del documento opcional;
    - zona de arrastre multiarchivo con `<input type="file" multiple>` accesible, más PDF/XLSX/XLSM/CSV/imagen;
    - lista con nombre, tamaño, tipo detectado y «Retirar»;
    - aviso permanente «Datos simulados: en la implantación real se procesarán tus archivos».
    - No se lee el contenido de los archivos, solo sus metadatos.
  - Procesamiento: progreso por archivo («analizando…» → «procesado» / «error» con «Retirar» o «Sustituir y reintentar») y estado del lote. Si se sale y se vuelve, el progreso continúa.
  - Revisión:
    - recuentos Altas, Cambios e Incidencias que se derivan de las filas;
    - filtros por pestaña;
    - panel «Original» con el valor leído y la ubicación (simulación de celda de hoja o página de PDF con la foto) frente a «Vigente» y «Propuesto»;
    - decisión por fila: aceptar, excluir, corregir (EAN o equivalencia), o «Validar precio» para variaciones > 20 %;
    - aceptar en bloque las filas sin incidencia.
  - Publicación: resumen (altas, cambios, pendientes, excluidas y versión resultante), aviso de publicación parcial y bajas «a validar», confirmación. Después, la ficha de la versión con quién y cuándo, y el enlace «Ver la referencia como socio» (en modo guiado cambia a Berroa).
  - `/central/catalogos/:proveedorId`: tabla vigente e historial de versiones.
  - Se activa el contador «Catálogos por revisar».
- Archivos previstos: `app/src/pages/central/{Catalogos,NuevaCarga,Lote,CatalogoProveedorCentral}.tsx`, `app/src/ui/{Cajetin,ProgresoArchivo,TablaRevision,PanelOriginal,ResumenPublicacion}.tsx`, `app/e2e/central-tarifas.spec.ts`.
- Criterios de aceptación:
  - e2e (`setInputFiles` con 1 xlsx, 1 pdf y 1 `.exe` de prueba en `e2e/fixtures/`): 2 archivos llegan a «procesado» y el `.exe` a «error». Tras retirar el erróneo, «Revisar» se activa. Recargar a mitad del procesamiento conserva el lote y el progreso.
  - e2e: el contador «Catálogos por revisar» de la bandeja es igual al número de lotes en procesamiento o revisión (1 durante la prueba).
  - e2e: los recuentos de las pestañas son iguales a los que devuelve `generarFilas` para ese proveedor.
  - e2e: «Aceptar todas las filas sin incidencia» deja las 3 filas con incidencia en `pendiente`. La de variación > 20 % solo pasa a aceptada con «Validar precio».
  - e2e: «Publicar» está activo con ≥ 1 fila aceptada, y el resumen de publicación muestra «N pendientes conservan su versión anterior», con N igual a las filas pendientes.
  - e2e: tras publicar con un cambio aceptado, la versión pasa a v2 con la fecha de hoy. Como Berroa, la ficha de ese artículo muestra el precio nuevo, «Nuevo precio» y «Tarifa v2 · vigente desde <hoy>». Una solicitud enviada antes conserva su total anterior.
  - e2e: la misma secuencia con otro proveedor (no el del guion) produce al menos 1 alta y 1 cambio publicables sin errores (sin parches por proveedor).
  - Ninguna petición de red sale de la app durante la carga (Playwright `page.on('request')` solo ve el mismo origen).
- Revisiones: revisor + seguridad (entrada de archivos externos) + qa-visual.

- **Cerrada el 04/12.** Revisor opus en PASA a la 3.ª vuelta; seguridad, qa-visual y aceptación en PASA; 207 tests y 52 e2e.
  Desviaciones:
  - pantallas extra: `LoteProcesando`, `LoteRevision`, `LotePublicado` y `CabeceraLote`; también `AvisoSimulado`, `PasosCarga`, `EtiquetaLote` y `CorreccionFilaModal`;
  - el `.exe` se admite en el cajetín con advertencia y acaba en «error»; máximo 12 archivos, con aviso;
  - «Disponible» como tipo de carga se queda desactivado («pronto»);
  - `generarFilas`/`precioCambiado` trabajan en céntimos por unidad: precio del formato = unidad × unidades, siempre con al menos 1 céntimo de cambio y pvp ≥ neto;
  - regla única `formatPrecio`: 2 decimales, y más solo si saldría «0,00 €»;
  - antes y ahora se comparan por formato (`textoPrecioFormato`) en la ficha y en el pedido;
  - la fecha visible de la tarifa sale de la versión vigente (`textoActualizacion`), no de la semilla;
  - `descartarLote`, unicidad de referencia y EAN entre las filas del lote, pvp ≥ neto y correcciones en céntimos exactos;
  - selector `loteEnCurso` y test `publicacion-real.test.ts` (los 7 proveedores, v2 y v3, con la semilla real);
  - arreglada una carrera en los filtros de la bandeja de Central (`setParams` funcional).

  Pendiente para la Fase 7:
  - mensaje específico cuando un precio corregido tiene más de 2 decimales;
  - `pasoGuion` cuenta un lote descartado como «cargar» hecho;
  - `TablaRevision` repite la política de acciones;
  - panel Original en móvil como bottom-sheet.

### Fase 7 — Modo guiado, estados, pulido y ensayo  [x]
- Tareas:
  - Panel del guion con 4 pasos derivados de `pasoGuion` y botón «Ir» a cada uno (cambia el rol y navega).
  - Estados: carga, vacío (carrito, solicitudes, catálogo sin versión), error de envío recuperable (el envío falla si el carrito cambió de precio desde la revisión: se muestra «Revisa los precios actualizados» y se vuelve a revisar) y tarifa desactualizada (fecha de más de 30 días: aviso).
  - Adaptación a 390 px: sidebar como cajón, tablas con scroll interno, CTA visibles.
  - Accesibilidad básica: foco visible, `aria-label` en los campos de cantidad, contraste AA de la lima con `#073c2d`.
  - Revisar textos (español de España, *sentence case*).
  - P1, solo si sobra tiempo: listado de socios en Central.
  - Ensayo completo con `hilo-completo.spec.ts`.
  - Actualizar `docs/despliegue.md` con la URL una vez la confirme el usuario.
- Archivos previstos: `app/src/layout/{PanelGuion,BarraDemo}.tsx`, ajustes en `app/src/pages/**` y `app/src/ui/**`, `app/e2e/{hilo-completo,movil}.spec.ts`, `docs/despliegue.md`.
- Criterios de aceptación:
  - e2e `hilo-completo.spec.ts` en modo guiado:
    - partiendo de «Reiniciar demo», los 4 pasos pasan de pendiente a hecho, en orden, solo como resultado de las acciones;
    - las comprobaciones de la «Métrica de éxito» pasan.
  - e2e: en modo libre (sin guion), el mismo recorrido funciona entrando y saliendo por `/acceso`.
  - e2e `movil.spec.ts` a 390×844 en `/socio/pedido`, `/socio/proveedor/:id?vista=tabla` y `/central/lotes/:id`: `document.documentElement.scrollWidth <= 390` y el CTA principal está dentro del viewport tras hacer scroll.
  - Un test de contraste (función pura) da ratio ≥ 4.5 para el texto `#073c2d` sobre `#c6d400` y para el texto `#FFFFFF` sobre `#006341`.
  - `du -sh app/dist` ≤ 12 MB y el JS principal ≤ 400 KB gzip (`gzip -c dist/assets/index-*.js | wc -c`).
  - `npm run lint && npm test && npm run build && npm run e2e` pasan enteros.
- Revisiones: revisor + seguridad (configuración de despliegue y cabeceras) + qa-visual.

- **Cerrada el 05/12.**
  - Revisor, seguridad y QA visual: PASA.
  - Aceptación: FALLA por e2e inestables. Se corrigió y el orquestador repitió la puerta: 66/66 e2e, `movil.spec.ts` ×3 27/27, `dist` 8,6 MB y JS principal 179,6 KB gzip.
- Se hizo en tres tandas (7a, 7b y 7c). Desviaciones:
  - **Panel del guion:**
    - va dentro del Shell, en el flujo de la página, y no aparece en `/acceso`;
    - compacto por defecto, con «Explorar sin guion» para pasar a modo libre;
    - el paso 3 lleva al catálogo con `?novedades=1` («Nuevos precios primero») cuando hay una versión mayor que 1;
    - «pedir» cuenta cualquier garden.
  - **Barra de demo:**
    - plegable, con altura `--alto-barra`;
    - a 390 px el rótulo de origen se abre con «Demo ⓘ».
  - **Errores y avisos:**
    - error de envío recuperable cuando un precio cambia entre la revisión y el envío (`PreciosCambiadosError`);
    - aviso de tarifa desactualizada a más de 30 días, con el reloj real.
  - **Fotos sin conexión:**
    - 375 fotos locales en `public/img/demo/` (1,9 MB), generadas con `npm run fotos` y una regla genérica;
    - la descarga endurecida se ha extraído a `scripts/descarga.ts`;
    - estado neutro con el emblema cuando no hay foto.
  - **Coherencia:**
    - no sale «Faltan X para el mínimo» en las tramitadas;
    - no se puede ajustar a la misma cantidad;
    - pide confirmación antes de ajustar a 0;
    - mensaje específico cuando un precio lleva más de 2 decimales;
    - `accionesFila` pasa al dominio.
  - **Interfaz:**
    - hook `useParamsUrl` contra carreras de parámetros;
    - combobox ARIA en el buscador;
    - foco atrapado en el cajón móvil, con el fondo `inert`;
    - «Condiciones por proveedor» plegado en la vista por producto;
    - *sentence case* en el menú.
  - **Cabeceras y despliegue:**
    - CSP completa y `Permissions-Policy` en `vercel.json`, también en `vite preview`, con un e2e `csp.spec.ts`;
    - `.vercelignore`;
    - `docs/despliegue.md` actualizado, sin URLs.
  - **Contraste:** test de contraste AA con 41 parejas de la marca; se subieron los textos translúcidos que no llegaban.
- No hecho:
  - panel Original como bottom-sheet en móvil (se queda en línea);
  - listado de socios en Central (P1).

## Preguntas abiertas

1. **Vercel: plan y visibilidad.** Los términos de Hobby (0 €) limitan el uso comercial, y esto es un proyecto de cliente. Pro cuesta 20 $/mes por miembro. ¿Hobby para la demo o Pro? ¿Confirmas proteger todas las URL con Vercel Authentication («All Deployments»)? Ojo: en Hobby solo admite 1 usuario externo, así que en la reunión la demo se enseñaría desde tu cuenta. Afecta a la Fase 0 (`docs/despliegue.md`) y a cuándo hay URL compartible.
2. **Disponible comprometido.** Por defecto, enviar una solicitud **no** descuenta el disponible del vivero (es una foto fechada; Central confirma). ¿Prefieres que se muestre «X ud comprometidas en solicitudes abiertas» y que el límite del carrito las descuente? Cambia `cantidades.ts`, la ficha y la tabla de la Fase 3.
