import { ArrowRight, Leaf, Megaphone, Package, ScanBarcode, Sofa, Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { CAMPANAS } from '../../data/campanas';
import { AREAS } from '../../domain/areas';
import { destacados, tarifasActualizadas } from '../../domain/catalogo-vista';
import { formatFecha } from '../../domain/fechas';
import { solicitudesDeGarden } from '../../domain/selectores';
import { BuscadorCatalogo } from '../../layout/BuscadorCatalogo';
import { useDemo } from '../../store/demo';
import { useGarden, useProductos, useProveedores, useResumenCarrito } from '../../store/hooks';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoYPorte } from '../../ui/EstadoYPorte';
import { ImagenProducto } from '../../ui/ImagenProducto';
import { Importe } from '../../ui/Importe';
import { Precio } from '../../ui/Precio';
import { rutaProducto } from '../../ui/TarjetaProducto';
import { clasesBoton } from '../../ui/Boton';

const ICONOS = { brico: Package, deco: Sofa, planta: Leaf } as const;
const SOLICITUDES_VISIBLES = 3;
const TARIFAS_VISIBLES = 4;

/** Inicio del socio: un solo buscador, las áreas, el pedido en curso (solo con líneas) y sus últimas solicitudes. */
export function Inicio() {
  const garden = useGarden();
  const productos = useProductos();
  const proveedores = useProveedores();
  const estado = useDemo((s) => s.estado);
  const { lineas, subtotal } = useResumenCarrito();
  const destacadosVista = useMemo(() => destacados(productos, 8), [productos]);
  const tarifas = useMemo(() => tarifasActualizadas(proveedores, estado.catalogos, TARIFAS_VISIBLES), [proveedores, estado.catalogos]);
  const solicitudes = garden ? solicitudesDeGarden(estado, garden.id) : [];

  return (
    <div className="space-y-8">
      <Cabecera titulo="Catálogo de compras" descripcion={garden?.nombre} />
      <BuscadorCatalogo variante="pagina" />

      <section aria-label="Áreas del catálogo">
        <ul className="divide-y divide-borde overflow-hidden rounded-2xl border border-borde bg-superficie">
          {AREAS.map((a) => {
            const Icono = ICONOS[a.id];
            return (
              <li key={a.id}>
                <Link to={a.ruta} className="group flex min-h-14 items-center gap-4 px-4 py-3 hover:bg-planta-soft md:px-5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-planta-soft text-marca">
                    <Icono size={20} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 truncate font-marca text-base font-bold text-marca-oscuro">{a.nombre}</span>
                  <span className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-marca">
                    {a.verbo}
                    <ArrowRight size={16} aria-hidden="true" className="transition group-hover:translate-x-1" />
                  </span>
                </Link>
              </li>
            );
          })}
          <li>
            <Link to="/socio/escaner" className="group flex min-h-14 items-center gap-4 px-4 py-3 hover:bg-planta-soft md:px-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-planta-soft text-marca">
                <ScanBarcode size={20} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 truncate font-marca text-base font-bold text-marca-oscuro">Pedido por escáner</span>
              <span className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-marca">
                Brico y Deco
                <ArrowRight size={16} aria-hidden="true" className="transition group-hover:translate-x-1" />
              </span>
            </Link>
          </li>
        </ul>
      </section>

      <section aria-label="Campañas y novedades" className="grid gap-4 sm:grid-cols-2">
        <Link
          to="/socio/campanas"
          data-testid="acceso-campanas"
          className="group relative flex items-center gap-4 overflow-hidden rounded-2xl bg-marca-oscuro p-5 text-white shadow-ambiental transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-marca/20"
        >
          <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-lima/20" />
          <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lima text-marca-oscuro">
            <Megaphone size={24} aria-hidden="true" />
          </span>
          <span className="relative min-w-0 flex-1">
            <span className="block font-marca text-lg font-bold">Campañas</span>
            <span className="block text-sm text-white/80">{CAMPANAS.length} campañas abiertas: elige formato y pide a la Central.</span>
          </span>
          <ArrowRight size={18} aria-hidden="true" className="relative shrink-0 transition group-hover:translate-x-1" />
        </Link>
        <Link
          to="/socio/novedades"
          data-testid="acceso-novedades"
          className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-marca/10"
        >
          <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-lima/25" />
          <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-planta-soft text-marca">
            <Sparkles size={24} aria-hidden="true" />
          </span>
          <span className="relative min-w-0 flex-1">
            <span className="block font-marca text-lg font-bold text-marca-oscuro">Novedades</span>
            <span className="block text-sm text-texto-suave">Altas y cambios de precio de las últimas tarifas.</span>
          </span>
          <ArrowRight size={18} aria-hidden="true" className="relative shrink-0 text-marca transition group-hover:translate-x-1" />
        </Link>
      </section>

      {tarifas.length > 0 && (
        <section aria-labelledby="t-tarifas" className="rounded-2xl border border-borde bg-superficie p-4 md:p-5">
          <h2 id="t-tarifas" className="mb-3 text-lg text-marca-oscuro">Tarifas actualizadas</h2>
          <ul className="divide-y divide-borde" data-testid="tarifas-actualizadas">
            {tarifas.map((t) => (
              <li key={t.proveedor.id}>
                <Link
                  to={`/socio/proveedor/${encodeURIComponent(t.proveedor.id)}${t.conNovedades ? '?novedades=1' : ''}`}
                  className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 hover:bg-fondo/70 sm:px-2"
                >
                  <span className="min-w-0 truncate font-semibold text-texto">{t.proveedor.nombre}</span>
                  <span className="cifras text-sm text-texto-suave">{t.area.nombre} · tarifa v{t.version.numero} · {formatFecha(t.publicadaEl)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {lineas > 0 && (
        <section aria-labelledby="t-pedido" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-borde bg-superficie p-4 md:p-5">
          <div className="min-w-0">
            <h2 id="t-pedido" className="text-lg text-marca-oscuro">Pedido en curso</h2>
            <p className="cifras text-sm text-texto-suave" data-testid="resumen-pedido-en-curso">
              {lineas} {lineas === 1 ? 'línea' : 'líneas'} · <Importe cent={subtotal} /> de mercancía, sin IVA ni portes
            </p>
          </div>
          <Link to="/socio/pedido" className={clasesBoton('primario', 'min-h-11')}>
            Retomar pedido
          </Link>
        </section>
      )}

      <section aria-labelledby="t-solicitudes" className="rounded-2xl border border-borde bg-superficie p-4 md:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="t-solicitudes" className="text-lg text-marca-oscuro">Mis solicitudes</h2>
          {solicitudes.length > 0 && (
            <Link to="/socio/solicitudes" className="text-sm font-semibold text-marca hover:underline">
              Ver todas
            </Link>
          )}
        </div>
        {solicitudes.length === 0 ? (
          <p className="rounded-xl bg-fondo px-4 py-5 text-center text-sm text-texto-suave">Tus solicitudes aparecerán aquí al enviarlas.</p>
        ) : (
          <ul className="divide-y divide-borde">
            {solicitudes.slice(0, SOLICITUDES_VISIBLES).map((s) => (
              <li key={s.id}>
                <Link to={`/socio/solicitudes/${s.id}`} className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 hover:bg-fondo/70 sm:px-2">
                  <span className="cifras whitespace-nowrap font-semibold text-texto">{s.numero}</span>
                  <EstadoYPorte solicitud={s} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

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
