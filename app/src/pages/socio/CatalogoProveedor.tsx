import { AlertTriangle, Check, LayoutGrid, Rows3, Search, ShoppingCart, Sparkles, X } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { areaDeProveedor } from '../../domain/areas';
import { buscar } from '../../domain/busqueda';
import { cantidadInicial } from '../../domain/cantidades';
import { avisoTarifaAntigua, etiquetaVersion, filtrarNovedades, familiasDeProveedor, importeSeleccion, textoCondiciones } from '../../domain/catalogo-vista';
import { formatEuros } from '../../domain/dinero';
import { PARAM_NOVEDADES } from '../../domain/guion';
import { formatNumero } from '../../domain/fechas';
import type { Producto } from '../../domain/tipos';
import { useDemo } from '../../store/demo';
import { useFormatosEnPedido, useProductos, useProveedores, useVersion } from '../../store/hooks';
import { Aviso } from '../../ui/Aviso';
import { Boton } from '../../ui/Boton';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { useHoy } from '../../ui/useAhora';
import { useParamsUrl } from '../../ui/useParamsUrl';
import { TablaPedidoRapido } from '../../ui/TablaPedidoRapido';
import { TarjetaProducto } from '../../ui/TarjetaProducto';
import { useCantidades } from '../../ui/useCantidades';

const PAGINA_CUADRICULA = 24;
const PAGINA_TABLA = 40;

export function CatalogoProveedor() {
  const { proveedorId = '' } = useParams();
  const proveedores = useProveedores();
  const proveedor = proveedores[proveedorId];
  if (!proveedor || !proveedor.conArticulos) {
    return (
      <div>
        <Cabecera titulo="Catálogo no disponible" migas={[{ etiqueta: 'Inicio', to: '/socio' }]} />
        <EstadoVacio
          titulo={proveedor ? 'Sin catálogo vigente en la demo' : 'Proveedor no encontrado'}
          descripcion="Elige otro proveedor del directorio."
          accion={<Link to="/socio/brico" className="font-semibold text-marca underline">Ir al directorio</Link>}
        />
      </div>
    );
  }
  return <Catalogo proveedorId={proveedorId} />;
}

function Catalogo({ proveedorId }: { proveedorId: string }) {
  const proveedor = useProveedores()[proveedorId]!;
  const productos = useProductos();
  const version = useVersion(proveedorId);
  const hoy = useHoy();
  const enPedido = useFormatosEnPedido();
  const anadir = useDemo((s) => s.anadirAlCarrito);
  const [params, cambiarParams] = useParamsUrl();

  const vista = params.get('vista') === 'tabla' ? 'tabla' : 'cuadricula';
  const familia = params.get('familia') ?? '';
  const q = params.get('q') ?? '';
  const [texto, setTexto] = useState(q);
  const qDiferido = useDeferredValue(q);

  const { cantidades, fijar, olvidar, vaciar } = useCantidades();
  const [mensaje, setMensaje] = useState<{ ok: string; entro: boolean; avisos: string[] } | null>(null);
  const [mostrar, setMostrar] = useState({ clave: '', n: 0 });

  const cambiarParam = cambiarParams;

  const familias = useMemo(() => familiasDeProveedor(productos, proveedorId), [productos, proveedorId]);
  const soloNovedades = params.get(PARAM_NOVEDADES) === '1';
  const base = useMemo(
    () => buscar(productos, qDiferido, { [proveedorId]: proveedor }, { proveedorId, familia: familia || null }),
    [productos, qDiferido, proveedor, proveedorId, familia],
  );
  const novedades = useMemo(() => filtrarNovedades(base, version), [base, version]);
  const resultados = soloNovedades ? novedades : base;
  const total = useMemo(() => familias.reduce((a, f) => a + f.total, 0), [familias]);

  const pagina = vista === 'tabla' ? PAGINA_TABLA : PAGINA_CUADRICULA;
  const clave = `${proveedorId}|${qDiferido}|${familia}|${vista}|${soloNovedades}`;
  const visibles = mostrar.clave === clave ? mostrar.n : pagina;
  const slice = resultados.slice(0, visibles);

  /** La tarjeta no guarda su cantidad inicial: así solo cuenta como seleccionada la que se ha tocado. */
  const fijarTarjeta = (p: Producto, n: number) => (n === cantidadInicial(p, enPedido[p.id] ?? 0) ? olvidar(p.id) : fijar(p.id, n));
  const anadirUno = (id: string) => (formatos: number) => anadir(id, formatos);

  const seleccion = Object.entries(cantidades).filter(([, n]) => n > 0);
  const importe = importeSeleccion(cantidades, productos);
  const anadirSeleccion = () => {
    const avisos: string[] = [];
    let lineas = 0;
    for (const [id, n] of seleccion) {
      const r = anadir(id, n);
      if (r.anadidos > 0) lineas += 1;
      if (r.aviso) avisos.push(`«${productos[id]?.nombre}»: ${r.aviso}`);
    }
    setMensaje({
      ok: lineas > 0 ? `${lineas} ${lineas === 1 ? 'línea añadida' : 'líneas añadidas'} al pedido` : 'No se ha añadido ninguna línea al pedido',
      entro: lineas > 0,
      avisos,
    });
    vaciar();
  };

  const cond = textoCondiciones(proveedor);
  const avisoTarifa = avisoTarifaAntigua(version, hoy);
  const hayFiltros = Boolean(q || familia || soloNovedades);

  return (
    <div>
      <Cabecera
        titulo={proveedor.nombre}
        migas={[
          { etiqueta: 'Inicio', to: '/socio' },
          { etiqueta: areaDeProveedor(proveedor).nombre, to: areaDeProveedor(proveedor).ruta },
          { etiqueta: proveedor.nombre },
        ]}
        descripcion={
          <span className="cifras">
            <strong className="font-semibold text-marca">{etiquetaVersion(version)}</strong>
          </span>
        }
        acciones={
          <div className="rounded-xl border border-borde bg-superficie px-3.5 py-2 text-xs text-texto-suave shadow-ambiental">
            <div className="font-semibold uppercase tracking-wide text-texto">Condiciones de demo</div>
            <div className="cifras">{cond.pedidoMinimo} · {cond.porte}</div>
          </div>
        }
      />

      {avisoTarifa && (
        <div className="mb-4" data-testid="aviso-tarifa-antigua">
          <Aviso tono="aviso">{avisoTarifa}</Aviso>
        </div>
      )}

      <div className="z-10 -mx-4 mb-5 flex flex-wrap items-center gap-3 border-b border-borde bg-fondo/90 px-4 py-3 backdrop-blur md:sticky md:top-[calc(var(--alto-barra)+4rem)] md:-mx-8 md:px-8">
        <div className="relative min-w-[200px] flex-1 sm:max-w-sm">
          <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-texto-suave" />
          <input
            type="search"
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              cambiarParam({ q: e.target.value.trim() || null });
            }}
            aria-label={`Filtrar el catálogo de ${proveedor.nombre}`}
            placeholder="Filtrar por nombre o referencia…"
            className="h-10 w-full rounded-xl border border-borde bg-white pl-9 pr-3 text-sm outline-none focus:border-marca focus:ring-4 focus:ring-marca/10"
          />
        </div>
        <select
          aria-label="Familia"
          value={familia}
          onChange={(e) => cambiarParam({ familia: e.target.value || null })}
          className="h-10 max-w-full rounded-xl border border-borde bg-white px-3 text-sm outline-none focus:border-marca focus:ring-4 focus:ring-marca/10"
        >
          <option value="">Todas las familias ({formatNumero(total)})</option>
          {familias.map((f) => (
            <option key={f.familia} value={f.familia}>
              {f.familia} ({formatNumero(f.total)})
            </option>
          ))}
        </select>
        {(novedades.length > 0 || soloNovedades) && (
          <button
            type="button"
            aria-pressed={soloNovedades}
            data-testid="filtro-novedades"
            onClick={() => cambiarParam({ [PARAM_NOVEDADES]: soloNovedades ? null : '1' })}
            className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold transition ${
              soloNovedades ? 'border-marca bg-marca text-white' : 'border-borde-fuerte bg-white text-marca hover:bg-planta-soft'
            }`}
          >
            <Sparkles size={15} aria-hidden="true" /> Nuevo precio y novedades
            <span className={`cifras rounded-full px-2 text-xs ${soloNovedades ? 'bg-white/20' : 'bg-fondo'}`}>{formatNumero(novedades.length)}</span>
          </button>
        )}
        {hayFiltros && (
          <button
            type="button"
            onClick={() => {
              setTexto('');
              cambiarParam({ q: null, familia: null, [PARAM_NOVEDADES]: null });
            }}
            className="inline-flex h-10 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-marca hover:bg-planta-soft"
          >
            <X size={14} aria-hidden="true" /> Quitar filtros
          </button>
        )}
        <div role="group" aria-label="Vista" className="ml-auto inline-flex rounded-xl border border-borde bg-white p-0.5">
          {(
            [
              { id: 'cuadricula', etiqueta: 'Cuadrícula', Icono: LayoutGrid },
              { id: 'tabla', etiqueta: 'Tabla', Icono: Rows3 },
            ] as const
          ).map(({ id, etiqueta, Icono }) => (
            <button
              key={id}
              type="button"
              aria-pressed={vista === id}
              onClick={() => cambiarParam({ vista: id === 'tabla' ? 'tabla' : null }, false)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition ${
                vista === id ? 'bg-marca text-white' : 'text-texto-suave hover:bg-fondo'
              }`}
            >
              <Icono size={15} aria-hidden="true" /> {etiqueta}
            </button>
          ))}
        </div>
      </div>

      {mensaje && (
        <div className="mb-4 space-y-2">
          <Aviso tono={mensaje.entro ? 'exito' : 'aviso'}>
            <span className="inline-flex items-center gap-2 font-semibold" data-testid="mensaje-anadido">
              {mensaje.entro ? <Check size={16} aria-hidden="true" /> : <AlertTriangle size={16} aria-hidden="true" />} {mensaje.ok}.
            </span>{' '}
            <Link to="/socio/pedido" className="font-semibold underline">Ver el pedido</Link>
          </Aviso>
          {mensaje.avisos.map((a) => <Aviso key={a} tono="aviso">{a}</Aviso>)}
        </div>
      )}

      <p className="cifras mb-3 text-sm text-texto-suave" aria-live="polite">
        {formatNumero(resultados.length)} {resultados.length === 1 ? 'artículo' : 'artículos'}
        {hayFiltros ? ` de ${formatNumero(total)}` : ''}
      </p>

      {resultados.length === 0 ? (
        <EstadoVacio
          titulo="Sin resultados"
          descripcion={q ? `Nada coincide con «${q}» en ${proveedor.nombre}.` : 'No hay artículos con estos filtros.'}
          accion={
            <Boton variante="secundario" onClick={() => { setTexto(''); cambiarParam({ q: null, familia: null }); }}>
              Quitar filtros
            </Boton>
          }
        />
      ) : vista === 'tabla' ? (
        <TablaPedidoRapido productos={slice} version={version} cantidades={cantidades} onCantidad={fijar} enPedido={enPedido} />
      ) : (
        <ul className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {slice.map((p) => (
            <li key={p.id} className="aparecer">
              <TarjetaProducto
                producto={p}
                proveedorNombre={proveedor.nombre}
                version={version}
                cantidad={cantidades[p.id] ?? cantidadInicial(p, enPedido[p.id] ?? 0)}
                onCantidad={(n) => fijarTarjeta(p, n)}
                onAnadir={anadirUno(p.id)}
                enPedido={enPedido[p.id] ?? 0}
              />
            </li>
          ))}
        </ul>
      )}

      {resultados.length > visibles && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <p className="cifras text-sm text-texto-suave">Mostrando {formatNumero(visibles)} de {formatNumero(resultados.length)}</p>
          <Boton variante="secundario" onClick={() => setMostrar({ clave, n: visibles + pagina })}>
            Mostrar más
          </Boton>
        </div>
      )}

      {vista === 'tabla' && seleccion.length > 0 && (
        <div className="aparecer sticky bottom-0 z-30 -mx-4 mt-6 border-t border-borde bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(7,60,45,0.08)] backdrop-blur md:-mx-8 md:px-8">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <span className="cifras text-sm text-texto-suave">
              <strong className="text-texto">{seleccion.length}</strong> {seleccion.length === 1 ? 'seleccionado' : 'seleccionados'}
            </span>
            <div className="flex items-center gap-2">
              <Boton variante="fantasma" className="whitespace-nowrap px-3" onClick={() => vaciar()}>Vaciar</Boton>
              <Boton className="whitespace-nowrap" onClick={anadirSeleccion}>
                <ShoppingCart size={16} aria-hidden="true" />
                {`Añadir selección (${formatEuros(importe)})`}
              </Boton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
