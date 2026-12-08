import { ArrowRight, Leaf, Package, Search, ShoppingCart } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { destacados, recuentoPorProveedor, totalPublicados } from '../../domain/catalogo-vista';
import { formatFecha, formatNumero } from '../../domain/fechas';
import { solicitudesAbiertas, solicitudesDeGarden } from '../../domain/selectores';
import { useDemo } from '../../store/demo';
import { useGarden, useProductos, useProveedores, useResumenCarrito, useUsuario } from '../../store/hooks';
import { EstadoYPorte } from '../../ui/EstadoYPorte';
import { ImagenProducto } from '../../ui/ImagenProducto';
import { Importe } from '../../ui/Importe';
import { ImporteSolicitud } from '../../ui/ImporteSolicitud';
import { Precio } from '../../ui/Precio';
import { rutaProducto } from '../../ui/TarjetaProducto';
import { clasesBoton } from '../../ui/Boton';

type Ambito = 'todas' | 'brico' | 'planta';
const AMBITOS: { id: Ambito; etiqueta: string }[] = [
  { id: 'todas', etiqueta: 'Todo el catálogo' },
  { id: 'brico', etiqueta: 'Brico/Deco' },
  { id: 'planta', etiqueta: 'Planta Viva' },
];

export function Inicio() {
  const navigate = useNavigate();
  const usuario = useUsuario();
  const garden = useGarden();
  const productos = useProductos();
  const proveedores = useProveedores();
  const estado = useDemo((s) => s.estado);
  const { lineas, subtotal } = useResumenCarrito();
  const [q, setQ] = useState('');
  const [ambito, setAmbito] = useState<Ambito>('todas');

  const recuento = useMemo(() => recuentoPorProveedor(productos), [productos]);
  const resumen = useMemo(() => {
    const porVertical = (v: 'brico' | 'planta') => {
      const provs = Object.values(proveedores).filter((p) => p.vertical === v);
      return { proveedores: provs.length, articulos: provs.reduce((a, p) => a + (recuento[p.id] ?? 0), 0) };
    };
    return { brico: porVertical('brico'), planta: porVertical('planta') };
  }, [proveedores, recuento]);
  const destacadosVista = useMemo(() => destacados(productos, 8), [productos]);
  const solicitudes = garden ? solicitudesDeGarden(estado, garden.id) : [];
  const abiertas = solicitudesAbiertas(solicitudes).length;
  const conCatalogo = Object.values(proveedores).filter((p) => (recuento[p.id] ?? 0) > 0).length;

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (ambito !== 'todas') p.set('ambito', ambito);
    navigate(`/socio/buscar?${p.toString()}`);
  };
  const nombre = usuario?.nombre.split(' ')[0] ?? '';

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-marca-oscuro via-marca-oscuro to-marca p-6 text-white shadow-ambiental md:p-10">
        <div aria-hidden="true" className="absolute -right-16 -top-20 h-72 w-72 rounded-full bg-lima/15 blur-2xl" />
        <div aria-hidden="true" className="absolute -bottom-24 right-24 h-64 w-64 rounded-full border-[28px] border-white/5" />
        <div className="relative max-w-2xl">
          <p className="text-sm font-medium text-lima">{garden?.nombre}</p>
          <h1 className="mt-1 text-3xl text-white md:text-4xl">Hola, {nombre}. ¿Qué necesitas hoy?</h1>
          <p className="mt-2 text-sm text-white/75">
            Busca entre {formatNumero(totalPublicados(productos))} artículos de {conCatalogo} proveedores, con tu tarifa neta de socio.
          </p>
          <form onSubmit={buscar} role="search" aria-label="Buscar en el catálogo" className="mt-6">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search size={18} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-texto-suave" />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  aria-label="Buscar en el catálogo"
                  placeholder="Nombre, referencia o EAN…"
                  className="h-12 w-full rounded-xl border-0 bg-white pl-11 pr-4 text-sm text-texto outline-none ring-lima/60 placeholder:text-texto-suave focus:ring-4 [&::-webkit-search-cancel-button]:hidden"
                />
              </div>
              <button type="submit" className="h-12 rounded-xl bg-lima px-6 text-sm font-bold text-marca-oscuro transition hover:brightness-95">
                Buscar
              </button>
            </div>
            <div role="radiogroup" aria-label="Ámbito de búsqueda" className="mt-3 flex flex-wrap gap-2">
              {AMBITOS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={ambito === a.id}
                  onClick={() => setAmbito(a.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    ambito === a.id ? 'bg-white text-marca-oscuro' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {a.etiqueta}
                </button>
              ))}
            </div>
          </form>
        </div>
      </section>

      <section aria-label="Accesos por vertical" className="grid gap-4 md:grid-cols-2">
        {(
          [
            { to: '/socio/brico', titulo: 'Brico/Deco', icono: Package, datos: resumen.brico, tinte: 'bg-brico-soft text-brico', texto: 'Macetas, herramienta, decoración y accesorios de jardín.' },
            { to: '/socio/planta', titulo: 'Planta Viva', icono: Leaf, datos: resumen.planta, tinte: 'bg-planta-soft text-planta', texto: 'Planta de vivero con disponible y equivalencias de transporte.' },
          ] as const
        ).map((v) => (
          <Link
            key={v.to}
            to={v.to}
            className="group flex items-center gap-5 rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental transition hover:-translate-y-0.5 hover:border-borde-fuerte hover:shadow-lg hover:shadow-marca/10"
          >
            <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${v.tinte}`}>
              <v.icono size={26} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-marca text-lg font-bold text-marca-oscuro">{v.titulo}</span>
              <span className="block text-sm text-texto-suave">{v.texto}</span>
              <span className="cifras mt-1 block text-xs font-semibold text-texto">
                {v.datos.proveedores} proveedores · {formatNumero(v.datos.articulos)} artículos
              </span>
            </span>
            <ArrowRight size={20} aria-hidden="true" className="shrink-0 text-texto-suave transition group-hover:translate-x-1 group-hover:text-marca" />
          </Link>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="t-solicitudes" className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 id="t-solicitudes" className="text-lg text-marca-oscuro">Mis solicitudes</h2>
              <p className="cifras text-xs text-texto-suave">
                {solicitudes.length === 0 ? 'Todavía no has enviado ninguna.' : `${abiertas} ${abiertas === 1 ? 'abierta' : 'abiertas'} · ${solicitudes.length - abiertas} ${solicitudes.length - abiertas === 1 ? 'tramitada' : 'tramitadas'}`}
              </p>
            </div>
            <Link to="/socio/solicitudes" className="text-sm font-semibold text-marca hover:underline">
              Ver todas
            </Link>
          </div>
          {solicitudes.length === 0 ? (
            <p className="rounded-xl bg-fondo px-4 py-6 text-center text-sm text-texto-suave">Cuando envíes un pedido a Central, lo seguirás desde aquí.</p>
          ) : (
            <ul className="divide-y divide-borde">
              {solicitudes.slice(0, 3).map((s) => (
                <li key={s.id}>
                  <Link to={`/socio/solicitudes/${s.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-fondo/70 sm:px-2">
                    <span className="cifras w-40 whitespace-nowrap font-semibold text-texto">{s.numero}</span>
                    <span className="cifras text-sm text-texto-suave">{formatFecha(s.creadaEl)}</span>
                    <span className="ml-auto flex items-center gap-3">
                      <ImporteSolicitud solicitud={s} className="text-sm font-semibold" />
                      <EstadoYPorte solicitud={s} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="t-pedido" className="flex flex-col rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
          <h2 id="t-pedido" className="text-lg text-marca-oscuro">Pedido actual</h2>
          {lineas === 0 ? (
            <div className="my-auto flex flex-col items-center gap-2 py-6 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-fondo text-texto-suave">
                <ShoppingCart size={22} aria-hidden="true" />
              </span>
              <p className="text-sm text-texto-suave">Tu pedido está vacío. Añade artículos desde el catálogo.</p>
            </div>
          ) : (
            <div className="my-auto py-4">
              <div className="cifras text-3xl font-bold text-marca-oscuro">
                <Importe cent={subtotal} />
              </div>
              <p className="cifras text-sm text-texto-suave">
                {lineas} {lineas === 1 ? 'línea' : 'líneas'} · sin IVA, sin portes
              </p>
            </div>
          )}
          <Link to="/socio/pedido" className={clasesBoton(lineas === 0 ? 'secundario' : 'primario', 'mt-2 w-full')}>
            {lineas === 0 ? 'Ir al pedido' : 'Revisar el pedido'}
          </Link>
        </section>
      </div>

      {destacadosVista.length > 0 && (
        <section aria-labelledby="t-destacados">
          <h2 id="t-destacados" className="mb-3 text-lg text-marca-oscuro">Destacados de la tarifa</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {destacadosVista.map((p) => (
              <li key={p.id}>
                <Link
                  to={rutaProducto(p.id)}
                  className="group block overflow-hidden rounded-2xl border border-borde bg-superficie shadow-ambiental transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-marca/10"
                >
                  <ImagenProducto ruta={p.imagenes[0]} alt={p.nombre} className="aspect-square w-full border-b border-borde p-3" />
                  <div className="space-y-1 p-3">
                    <div className="truncate text-[11px] font-semibold uppercase tracking-wider text-marca">{proveedores[p.proveedorId]?.nombre}</div>
                    <div className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug group-hover:text-marca">{p.nombre}</div>
                    <Precio producto={p} compacto />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
