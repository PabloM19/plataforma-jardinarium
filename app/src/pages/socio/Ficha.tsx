import { ArrowLeft, Check, Info, ShoppingCart, Truck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { avisoRecorte, cantidadInicial, equivalenciaCompleta, nombreFormato, puedeAnadir, referenciaLogistica, restoAnadible, textoAnadir, textoDisponible, unidadesDisponibles } from '../../domain/cantidades';
import { areaDeProveedor } from '../../domain/areas';
import { etiquetaVersion } from '../../domain/catalogo-vista';
import { formatEuros, textoPrecioFormato, totalLinea } from '../../domain/dinero';
import { formatUnidades } from '../../domain/fechas';
import { useDemo } from '../../store/demo';
import { useFormatosEnPedido, useGarden, useProductos, useProveedores, useVersion } from '../../store/hooks';
import { useVistaPrevia } from '../../store/vista-previa';
import { Aviso } from '../../ui/Aviso';
import { BadgesProducto } from '../../ui/BadgesProducto';
import { Cabecera } from '../../ui/Cabecera';
import { CampoCantidad } from '../../ui/CampoCantidad';
import { clasesBoton } from '../../ui/Boton';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { ImagenProducto } from '../../ui/ImagenProducto';
import { Precio } from '../../ui/Precio';

export function Ficha() {
  const { productoId = '' } = useParams();
  const producto = useProductos()[productoId];
  if (!producto || !producto.publicado) {
    return (
      <EstadoVacio
        titulo="Artículo no encontrado"
        descripcion="Este artículo no está en el catálogo vigente."
        accion={<Link to="/socio" className="font-semibold text-marca underline">Volver al inicio</Link>}
      />
    );
  }
  return <FichaProducto key={producto.id} productoId={productoId} />;
}

function FichaProducto({ productoId }: { productoId: string }) {
  const p = useProductos()[productoId]!;
  const proveedor = useProveedores()[p.proveedorId];
  const version = useVersion(p.proveedorId);
  const enPedido = useFormatosEnPedido()[p.id] ?? 0;
  const anadir = useDemo((s) => s.anadirAlCarrito);
  const navigate = useNavigate();
  const { key } = useLocation();
  const vistaPrevia = useVistaPrevia();
  const garden = useGarden();
  const [formatosBrutos, setFormatos] = useState(() => cantidadInicial(p, enPedido));
  // Nunca se muestra más de lo que queda por añadir (el pedido puede cambiar desde otra pantalla).
  const formatos = Math.min(formatosBrutos, restoAnadible(p, enPedido));
  const [foto, setFoto] = useState(0);
  const [hecho, setHecho] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const temporizador = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(temporizador.current), []);

  const disp = unidadesDisponibles(p);
  const subtotal = totalLinea(p.precioNeto, p.formato.unidades, formatos);
  const ruta = `/socio/proveedor/${p.proveedorId}`;
  // «Antes», «ahora» y PVP se comparan en la misma base que el precio principal: por formato de compra.
  const textoPorFormato = (euros: number) => textoPrecioFormato(euros, p.formato);
  const atributos = Object.entries(p.atributos);
  const ficha = [
    ['Referencia', p.referencia],
    ...(p.ean ? [['EAN', p.ean]] : []),
    ['Familia', p.familia],
    ['Formato de compra', p.formato.etiqueta],
  ];

  const enviar = () => {
    if (!puedeAnadir(formatos, p, enPedido)) return;
    const r = anadir(p.id, formatos);
    setAviso(avisoRecorte(formatos, r.anadidos, p, r.aviso));
    setFormatos(cantidadInicial(p, enPedido + r.anadidos));
    setHecho(r.anadidos > 0);
    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(() => setHecho(false), 1800);
  };
  const volver = () => (key !== 'default' ? navigate(-1) : navigate(ruta));

  return (
    <div>
      {vistaPrevia && (
        <div data-testid="vista-previa" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-borde bg-info-soft px-4 py-3 text-sm text-info-texto">
          <span className="font-semibold">Vista del socio{garden ? ` · ${garden.nombre}` : ''}</span>
          <button type="button" onClick={vistaPrevia.volver} className={clasesBoton('secundario', 'px-3 py-1.5 text-xs')}>
            <ArrowLeft size={14} aria-hidden="true" /> Volver a la publicación
          </button>
        </div>
      )}
      <Cabecera
        titulo={p.nombre}
        migas={[
          { etiqueta: 'Inicio', to: '/socio' },
          ...(proveedor ? [{ etiqueta: areaDeProveedor(proveedor).nombre, to: areaDeProveedor(proveedor).ruta }] : []),
          { etiqueta: proveedor?.nombre ?? '', to: ruta },
          { etiqueta: p.nombre },
        ]}
        descripcion={p.nombreBotanico && !p.nombre.toLowerCase().includes(p.nombreBotanico.toLowerCase()) ? <em>{p.nombreBotanico}</em> : undefined}
        acciones={
          <button type="button" onClick={volver} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-marca hover:bg-planta-soft">
            <ArrowLeft size={16} aria-hidden="true" /> Volver
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="relative overflow-hidden rounded-3xl border border-borde bg-white shadow-ambiental">
            <ImagenProducto ruta={p.imagenes[foto]} alt={p.nombre} prioritaria className="aspect-square w-full p-6 md:p-10" />
            <div className="absolute left-4 top-4">
              <BadgesProducto producto={p} version={version} />
            </div>
          </div>
          {p.imagenes.length > 1 && (
            <ul className="mt-3 flex gap-2 overflow-x-auto" aria-label="Fotos del artículo">
              {p.imagenes.map((img, i) => (
                <li key={img}>
                  <button
                    type="button"
                    onClick={() => setFoto(i)}
                    aria-label={`Foto ${i + 1}`}
                    aria-pressed={foto === i}
                    className={`block rounded-xl border-2 ${foto === i ? 'border-marca' : 'border-borde'}`}
                  >
                    <ImagenProducto ruta={img} alt="" className="h-16 w-16 rounded-lg" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Por debajo de 1.024 px la compra va antes que la foto: el botón queda en la primera pantalla. */}
        <div className="space-y-5 max-lg:order-first">
          <section className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental md:p-6">
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-marca">
              {proveedor?.nombre}
              <span className="font-normal normal-case tracking-normal text-texto-suave">· {etiquetaVersion(version)}</span>
            </div>
            <Precio producto={p} />
            <div className="cifras mt-1 text-xs text-texto-suave">
              Precio neto de socio, sin IVA
              {p.pvp ? ` · PVP orientativo ${textoPorFormato(p.pvp)}` : ''}
              {p.precioAnterior !== null ? ` · antes ${textoPorFormato(p.precioAnterior)}` : ''}
            </div>
            {version && version.numero > 1 && <div className="mt-1 text-[11px] text-texto-suave">Tarifa cargada en la demo · datos simulados</div>}

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-fondo p-3 text-sm sm:p-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-texto-suave">Formato de compra</div>
                <div className="font-semibold">{p.formato.etiqueta}</div>
                <div className="cifras text-xs text-texto-suave">Se pide en múltiplos de {formatUnidades(p.formato.unidades)}</div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-texto-suave">Disponible</div>
                <div className="cifras font-semibold">{Number.isFinite(disp) ? formatUnidades(disp) : 'A confirmar'}</div>
                {p.disponible?.origen === 'simulado' && <div className="text-xs text-texto-suave">Cifra simulada para la demo</div>}
              </div>
            </div>
            {textoDisponible(p) && (
              <p className="mt-2 flex items-start gap-1.5 text-xs text-texto-suave">
                <Info size={13} aria-hidden="true" className="mt-0.5 shrink-0" /> {textoDisponible(p)}
              </p>
            )}

            <div className="mt-4 border-t border-borde pt-4 sm:mt-5 sm:pt-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-texto-suave">Cantidad</div>
                  <CampoCantidad producto={p} valor={formatos} onChange={setFormatos} enPedido={enPedido} />
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold uppercase tracking-wide text-texto-suave">Subtotal</div>
                  <div data-testid="subtotal" className="cifras text-2xl font-bold text-marca-oscuro">
                    {formatEuros(subtotal)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={!puedeAnadir(formatos, p, enPedido)}
                onClick={enviar}
                className={`mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  hecho ? 'bg-lima text-marca-oscuro' : 'bg-marca text-white hover:bg-marca-oscuro'
                }`}
              >
                {hecho ? <Check size={18} aria-hidden="true" /> : <ShoppingCart size={18} aria-hidden="true" />}
                {hecho ? 'Añadido al pedido' : textoAnadir(formatos, p, enPedido)}
              </button>
              {aviso && <div className="mt-3"><Aviso tono="aviso">{aviso}</Aviso></div>}
              {enPedido > 0 && (
                <p className="cifras mt-3 text-center text-sm text-texto-suave">
                  Ya tienes {enPedido} {nombreFormato(p, enPedido)} en el pedido ·{' '}
                  <Link to="/socio/pedido" className="font-semibold text-marca hover:underline">Ver pedido</Link>
                </p>
              )}
            </div>
          </section>

          {referenciaLogistica(p) && (
            <section className="flex items-start gap-3 rounded-2xl border border-borde bg-superficie p-4 shadow-ambiental">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-planta-soft text-planta">
                <Truck size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-sans text-sm font-semibold">Equivalencias de transporte</h2>
                <p className="cifras text-sm font-medium text-texto">{referenciaLogistica(p)}</p>
                {formatos > 0 && <p className="cifras text-sm text-texto-suave">Tu pedido: {equivalenciaCompleta(formatos, p)}</p>}
                <p className="text-xs text-texto-suave">Piso y carry son solo una referencia logística: se compra en {p.formato.etiqueta.toLowerCase()}.</p>
              </div>
            </section>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
          <h2 className="mb-3 text-lg text-marca-oscuro">Datos del artículo</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {[...ficha, ...atributos].map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-texto-suave">{k}</dt>
                <dd className="cifras font-medium text-texto">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        {p.descripcion && (
          <section className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
            <h2 className="mb-3 text-lg text-marca-oscuro">Descripción</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-texto-suave">{p.descripcion}</p>
          </section>
        )}
      </div>
      <p className="mt-6 text-center text-xs text-texto-suave">
        <Link to={ruta} className={clasesBoton('fantasma')}>Ver más de {proveedor?.nombre}</Link>
      </p>
    </div>
  );
}
