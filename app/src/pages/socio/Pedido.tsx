import { ArrowRight, ChevronDown, Layers, ListOrdered, ShoppingCart, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { nombreFormato } from '../../domain/cantidades';
import { lineasVista, resumenCarrito, type LineaCarritoVista } from '../../domain/carrito';
import { agruparPorProveedor } from '../../domain/carrito';
import { textoPrecioFormato } from '../../domain/dinero';
import { useDemo } from '../../store/demo';
import { useCarrito, useProductos, useProveedores } from '../../store/hooks';
import { Aviso } from '../../ui/Aviso';
import { Badge } from '../../ui/Badge';
import { BloqueProveedor, CondicionesBloque } from '../../ui/BloqueProveedor';
import { Boton, clasesBoton } from '../../ui/Boton';
import { Cabecera } from '../../ui/Cabecera';
import { CampoCantidad } from '../../ui/CampoCantidad';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { ImagenProducto } from '../../ui/ImagenProducto';
import { Importe } from '../../ui/Importe';
import { Precio } from '../../ui/Precio';
import { ResumenImportes } from '../../ui/ResumenImportes';
import { rutaProducto } from '../../ui/TarjetaProducto';

type Vista = 'producto' | 'proveedor';

interface EstadoRepetido {
  repetido?: { numero: string; avisos: string[] };
}

export function Pedido() {
  const [params, setParams] = useSearchParams();
  const vistaGuardada = useDemo((s) => s.estado.vistaCarrito);
  const setVistaCarrito = useDemo((s) => s.setVistaCarrito);
  const vista: Vista = params.get('vista') === 'producto' ? 'producto' : params.get('vista') === 'proveedor' ? 'proveedor' : vistaGuardada;
  const carrito = useCarrito();
  const productos = useProductos();
  const proveedores = useProveedores();
  const reconocerPrecios = useDemo((s) => s.reconocerPrecios);
  const vaciar = useDemo((s) => s.vaciarCarrito);
  const location = useLocation();
  const navigate = useNavigate();
  const [aviso, setAviso] = useState<EstadoRepetido['repetido'] | null>(
    () => (location.state as EstadoRepetido | null)?.repetido ?? null,
  );
  const [confirmaVaciar, setConfirmaVaciar] = useState(false);

  const lineas = useMemo(() => lineasVista(carrito, productos), [carrito, productos]);
  const bloques = useMemo(() => agruparPorProveedor(carrito, productos, proveedores), [carrito, productos, proveedores]);
  const resumen = useMemo(() => resumenCarrito(bloques), [bloques]);
  const actualizadas = lineas.filter((l) => l.precioActualizado).length;

  const cambiarVista = (v: Vista) => {
    setVistaCarrito(v);
    setParams((p) => {
      const n = new URLSearchParams(p);
      n.set('vista', v);
      return n;
    }, { replace: true });
  };

  const cabecera = (
    <Cabecera
      titulo="Mi pedido"
      migas={[{ etiqueta: 'Inicio', to: '/socio' }, { etiqueta: 'Mi pedido' }]}
      descripcion="Revisa las cantidades antes de enviar la solicitud a Jardinarium. Importes sin IVA."
    />
  );

  if (lineas.length === 0) {
    return (
      <div>
        {cabecera}
        {aviso && <PanelRepetido datos={aviso} onCerrar={() => setAviso(null)} />}
        <EstadoVacio
          titulo="Tu pedido está vacío"
          descripcion="Añade artículos desde el catálogo de un proveedor o busca por nombre, referencia o EAN."
          accion={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/socio/brico" className={clasesBoton('primario')}>Brico/Deco</Link>
              <Link to="/socio/planta" className={clasesBoton('secundario')}>Planta Viva</Link>
              <Link to="/socio/solicitudes" className={clasesBoton('fantasma')}>Ver mis solicitudes</Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div>
      {cabecera}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Vista del pedido" className="inline-flex rounded-xl border border-borde bg-superficie p-1 shadow-ambiental">
          {([
            ['producto', 'Por producto', ListOrdered],
            ['proveedor', 'Agrupar por proveedor', Layers],
          ] as const).map(([id, etiqueta, Icono]) => (
            <button
              key={id}
              type="button"
              aria-pressed={vista === id}
              onClick={() => cambiarVista(id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                vista === id ? 'bg-marca text-white' : 'text-texto-suave hover:bg-fondo'
              }`}
            >
              <Icono size={16} aria-hidden="true" /> {etiqueta}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-sm">
          {confirmaVaciar ? (
            <>
              <span className="text-texto-suave">¿Vaciar todo el pedido?</span>
              <Boton variante="secundario" className="!py-1.5" onClick={() => { vaciar(); setConfirmaVaciar(false); }}>Sí, vaciar</Boton>
              <Boton variante="fantasma" className="!py-1.5" onClick={() => setConfirmaVaciar(false)}>Cancelar</Boton>
            </>
          ) : (
            <Boton variante="fantasma" className="!text-texto-suave" onClick={() => setConfirmaVaciar(true)}>
              <Trash2 size={15} aria-hidden="true" /> Vaciar pedido
            </Boton>
          )}
        </div>
      </div>

      <div className="space-y-3 mb-4">
        {aviso && <PanelRepetido datos={aviso} onCerrar={() => setAviso(null)} />}
        {actualizadas > 0 && (
          <Aviso tono="aviso">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>
                {actualizadas === 1 ? 'Un precio ha cambiado' : `${actualizadas} precios han cambiado`} desde que lo añadiste. El pedido usa el precio vigente.
              </span>
              <Boton variante="secundario" className="!py-1.5" onClick={reconocerPrecios}>Entendido, aceptar precios</Boton>
            </div>
          </Aviso>
        )}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          {vista === 'proveedor' ? (
            bloques.map((b) => (
              <BloqueProveedor
                key={b.proveedorId}
                proveedorId={b.proveedorId}
                proveedorNombre={b.proveedorNombre}
                detalle={`${b.lineas.length} ${b.lineas.length === 1 ? 'línea' : 'líneas'}`}
                subtotal={b.subtotal}
                pedidoMinimo={b.pedidoMinimo}
                faltaParaMinimo={b.faltaParaMinimo}
                porte={b.porte}
                porteAplicado={b.porteAplicado}
                enlaceCatalogo
              >
                <ul className="divide-y divide-borde">
                  {b.lineas.map((l) => (
                    <FilaPedido key={l.linea.productoId} vista={l} />
                  ))}
                </ul>
              </BloqueProveedor>
            ))
          ) : (
            <>
              <section aria-label="Líneas del pedido" className="overflow-hidden rounded-2xl border border-borde bg-superficie shadow-ambiental">
                <ul className="divide-y divide-borde">
                  {lineas.map((l) => (
                    <FilaPedido key={l.linea.productoId} vista={l} mostrarProveedor nombreProveedor={proveedores[l.producto.proveedorId]?.nombre} />
                  ))}
                </ul>
              </section>
              <details className="group rounded-2xl border border-borde bg-superficie p-4 shadow-ambiental md:p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-base font-semibold text-marca-oscuro [&::-webkit-details-marker]:hidden">
                  <span>Condiciones por proveedor <span className="cifras text-sm font-normal text-texto-suave">({bloques.length})</span>
                    {bloques.some((b) => b.faltaParaMinimo > 0) && (
                      <span className="ml-2 align-middle"><Badge tono="aviso">{bloques.filter((b) => b.faltaParaMinimo > 0).length} bajo el pedido mínimo</Badge></span>
                    )}
                  </span>
                  <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-texto-suave transition-transform group-open:rotate-180" />
                </summary>
                <ul className="mt-3 space-y-4">
                  {bloques.map((b) => (
                    <li key={b.proveedorId} className="text-sm">
                      <div className="mb-1 flex items-baseline justify-between gap-3">
                        <span className="font-semibold text-texto">{b.proveedorNombre}</span>
                        <Importe cent={b.subtotal} className="font-semibold" />
                      </div>
                      <CondicionesBloque pedidoMinimo={b.pedidoMinimo} faltaParaMinimo={b.faltaParaMinimo} porte={b.porte} porteAplicado={b.porteAplicado} />
                    </li>
                  ))}
                </ul>
              </details>
            </>
          )}
        </div>

        <aside className="space-y-3 lg:sticky lg:top-[calc(var(--alto-barra)+4.75rem)]">
          <ResumenImportes
            resumen={resumen}
            detalle={`${lineas.length} ${lineas.length === 1 ? 'línea' : 'líneas'} · ${bloques.length} ${bloques.length === 1 ? 'proveedor' : 'proveedores'}`}
          />
          <Boton className="h-11 w-full rounded-xl" onClick={() => navigate('/socio/pedido/revision')}>
            Revisar y enviar <ArrowRight size={16} aria-hidden="true" />
          </Boton>
          <Link to="/socio" className={clasesBoton('fantasma', 'w-full')}>
            <ShoppingCart size={15} aria-hidden="true" /> Seguir comprando
          </Link>
          <p className="px-1 text-xs text-texto-suave">
            El precio queda congelado al enviar. El pedido mínimo y los portes son condiciones de demo, a validar con Jardinarium.
          </p>
        </aside>
      </div>
    </div>
  );
}

function PanelRepetido({ datos, onCerrar }: { datos: NonNullable<EstadoRepetido['repetido']>; onCerrar: () => void }) {
  return (
    <Aviso tono={datos.avisos.length ? 'aviso' : 'exito'}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="font-semibold">Pedido repetido desde {datos.numero}</div>
          {datos.avisos.length === 0 ? (
            <p className="mt-0.5">Las líneas se han añadido con el precio vigente y sin ajustes de cantidad.</p>
          ) : (
            <>
              <p className="mt-0.5">Se han añadido las líneas con el precio vigente. Ajustes respecto a la solicitud original:</p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
                {datos.avisos.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </>
          )}
        </div>
        <Boton variante="secundario" className="!py-1.5" onClick={onCerrar}>Cerrar</Boton>
      </div>
    </Aviso>
  );
}

function FilaPedido({ vista, mostrarProveedor = false, nombreProveedor }: { vista: LineaCarritoVista; mostrarProveedor?: boolean; nombreProveedor?: string }) {
  const { producto: p, linea, total, precioActualizado } = vista;
  const fijar = useDemo((s) => s.fijarFormatos);
  const quitar = useDemo((s) => s.quitarDelCarrito);
  return (
    <li data-testid="linea-pedido" className="flex flex-wrap items-start gap-x-4 gap-y-3 p-4 md:px-5 lg:flex-nowrap">
      <Link to={rutaProducto(p.id)} aria-label={`Ver ficha de ${p.nombre}`} tabIndex={-1} className="shrink-0 overflow-hidden rounded-xl border border-borde">
        <ImagenProducto ruta={p.imagenes[0]} alt={p.nombre} className="h-[72px] w-[72px] p-1" />
      </Link>
      <div className="min-w-[13rem] flex-1 basis-64">
        {mostrarProveedor && nombreProveedor && (
          <div className="truncate text-[11px] font-semibold uppercase tracking-wider text-marca">{nombreProveedor}</div>
        )}
        <Link to={rutaProducto(p.id)} className="line-clamp-2 text-sm font-semibold leading-snug text-texto hover:text-marca hover:underline">
          {p.nombre}
        </Link>
        <div className="cifras text-xs text-texto-suave">Ref. {p.referencia} · {p.formato.etiqueta}</div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Precio producto={p} compacto />
          {precioActualizado && <Badge tono="aviso">Precio actualizado</Badge>}
        </div>
        {precioActualizado && (
          <div className="cifras mt-1 text-xs text-aviso-texto">
            Antes {textoPrecioFormato(linea.precioAlAnadir, p.formato)} · ahora {textoPrecioFormato(p.precioNeto, p.formato)}
          </div>
        )}
      </div>
      <div className="flex w-full shrink-0 items-start justify-between gap-4 lg:w-auto lg:justify-end">
        <CampoCantidad producto={p} valor={linea.formatos} minimo={1} compacto onChange={(n) => fijar(p.id, n)} />
        <div className="w-28 text-right">
          <Importe cent={total} data-testid="total-linea" className="text-base font-bold text-marca-oscuro" />
          <div className="text-[11px] text-texto-suave">
            {linea.formatos} {nombreFormato(p, linea.formatos)}
          </div>
          <button
            type="button"
            onClick={() => quitar(p.id)}
            aria-label={`Quitar ${p.nombre} del pedido`}
            className="mt-1 inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-texto-suave hover:bg-error-soft hover:text-error"
          >
            <Trash2 size={13} aria-hidden="true" /> Quitar
          </button>
        </div>
      </div>
    </li>
  );
}
