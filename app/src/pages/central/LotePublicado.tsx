import { CheckCircle2, Eye, History, Library, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { formatEuros, precioPorFormato } from '../../domain/dinero';
import { desglosePublicacion, valoresEfectivos } from '../../domain/catalogo';
import { textosPublicacion } from '../../domain/catalogo-vista';
import { formatFechaHora } from '../../domain/fechas';
import type { Lote } from '../../domain/tipos';
import { gardenGuion, gardenPorId } from '../../data/escenario-demo';
import { useDemo } from '../../store/demo';
import { usuarioVistaPrevia } from '../../store/vista-previa';
import { useProductos } from '../../store/hooks';
import { Aviso } from '../../ui/Aviso';
import { AvisoSimulado } from '../../ui/AvisoSimulado';
import { Badge } from '../../ui/Badge';
import { Boton, clasesBoton } from '../../ui/Boton';
import { ImagenProducto } from '../../ui/ImagenProducto';
import { CabeceraLote } from './CabeceraLote';

const MAX_FILAS = 12;

/** Ficha de la versión publicada: quién y cuándo, qué cambió y cómo verlo como socio. */
export function LotePublicado({ lote, proveedorNombre }: { lote: Lote; proveedorNombre: string }) {
  const productos = useProductos();
  const version = useDemo((s) => s.estado.catalogos[lote.proveedorId]?.versiones.find((v) => v.numero === lote.versionResultante) ?? null);
  const modo = useDemo((s) => s.estado.modo);
  const entrar = useDemo((s) => s.entrar);
  const navigate = useNavigate();

  const aplicadas = lote.filas.filter((f) => f.decision === 'aceptada' || f.decision === 'corregida');
  // Primero los cambios de precio y después las altas, para que lo más visible para el socio salga arriba.
  const ordenadas = [...aplicadas].sort((a, b) => Number(a.tipo === 'alta') - Number(b.tipo === 'alta'));
  const primera = ordenadas[0];
  const gardenVista = gardenPorId(gardenGuion)?.nombre ?? 'socio';
  const verComoSocio = (productoId: string) => {
    const usuario = usuarioVistaPrevia();
    if (!usuario) return;
    entrar(usuario.id);
    navigate(`/socio/producto/${encodeURIComponent(productoId)}`, { state: { vistaPrevia: { loteId: lote.id } } });
  };
  const desglose = desglosePublicacion(lote.filas);
  const textos = textosPublicacion(desglose, lote.versionResultante ?? 0);

  const tarjetas = [
    ['Altas', desglose.altas, 'bg-lima text-marca-oscuro'],
    ['Cambios de precio', desglose.cambios, 'bg-info-soft text-info-texto'],
    ['Pendientes', desglose.pendientes, 'bg-fondo text-texto-suave'],
    ['Excluidas', desglose.excluidas, 'bg-error-soft text-error-texto'],
  ] as const;

  return (
    <div className="space-y-6">
      <CabeceraLote lote={lote} proveedorNombre={proveedorNombre} ahora={lote.creadoEl} />

      <section aria-labelledby="t-version" className="overflow-hidden rounded-3xl border border-exito/30 bg-superficie shadow-ambiental">
        <div className="flex flex-wrap items-start gap-4 bg-exito-soft px-6 py-6">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-exito text-white">
            <CheckCircle2 size={28} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="t-version" data-testid="version-publicada" className="text-2xl text-exito-texto">Tarifa v{lote.versionResultante} publicada</h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-exito-texto/85">
              <span className="inline-flex items-center gap-1.5"><UserRound size={14} aria-hidden="true" /> {version?.publicadaPor ?? '—'}</span>
              <span className="cifras">{version?.publicadaEl ? formatFechaHora(version.publicadaEl) : '—'}</span>
              <span>{proveedorNombre}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {primera && modo === 'guiado' && (
              <Boton onClick={() => verComoSocio(primera.productoId)} className="bg-central-oscuro hover:bg-marca-oscuro">
                <Eye size={16} aria-hidden="true" /> Ver como socio ({gardenVista})
              </Boton>
            )}
            <Link to={`/central/catalogos/${lote.proveedorId}`} className={clasesBoton('secundario')}>
              <Library size={16} aria-hidden="true" /> Catálogo vigente
            </Link>
            <Link to={`/central/catalogos/${lote.proveedorId}?pestana=historial`} className={clasesBoton('secundario')}>
              <History size={16} aria-hidden="true" /> Historial
            </Link>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-3 p-6 lg:grid-cols-4">
          {tarjetas.map(([t, n, tono]) => (
            <div key={t} className={`rounded-2xl px-5 py-4 ${tono}`}>
              <dt className="text-xs font-bold uppercase tracking-wide">{t}</dt>
              <dd className="cifras text-3xl font-bold">{n}</dd>
            </div>
          ))}
        </dl>
        <div className="space-y-1 border-t border-borde px-6 py-3 text-sm text-texto-suave" data-testid="desglose-publicado">
          <p>{textos.incluye}</p>
          {textos.pendientes && <p>{textos.pendientes}</p>}
          {textos.desglose.length > 0 && <p>{textos.desglose.join(' · ')}.</p>}
        </div>
      </section>

      {primera && modo === 'libre' && <Aviso tono="info">En modo libre no se puede cambiar de perfil desde aquí: cierra sesión y entra como socio para ver la referencia publicada.</Aviso>}

      <section aria-labelledby="t-publicado" className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
        <h2 id="t-publicado" className="mb-3 text-lg text-marca-oscuro">Lo que ven los socios</h2>
        <ul className="divide-y divide-borde">
          {ordenadas.slice(0, MAX_FILAS).map((f) => {
            const p = productos[f.productoId];
            if (!p) return null;
            const ef = valoresEfectivos(f);
            return (
              <li key={f.id} data-testid="fila-publicada" className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <ImagenProducto ruta={p.imagenes[0]} alt="" className="h-12 w-12 shrink-0 rounded-lg border border-borde" />
                <div className="min-w-0 flex-1 basis-56">
                  <div className="truncate text-sm font-semibold text-texto">{p.nombre}</div>
                  <div className="cifras text-xs text-texto-suave">{p.referencia}</div>
                </div>
                {f.tipo === 'alta' ? <Badge tono="lima">Novedad</Badge> : <Badge tono="info">Nuevo precio</Badge>}
                <div className="cifras text-right text-sm leading-tight">
                  {f.anterior?.precioNeto !== undefined && <span className="mr-1.5 text-xs text-texto-suave line-through">{formatEuros(precioPorFormato(f.anterior.precioNeto, p.formato.unidades))}</span>}
                  <span className="font-bold text-texto">{formatEuros(precioPorFormato(ef.precioNeto ?? p.precioNeto, p.formato.unidades))}</span>
                  <div className="text-[11px] text-texto-suave">{p.formato.unidades > 1 ? `por ${p.formato.etiqueta.toLowerCase()}` : 'por unidad'}</div>
                </div>
                {modo === 'guiado' && (
                  <button type="button" onClick={() => verComoSocio(f.productoId)} aria-label={`Ver «${p.nombre}» como socio (${gardenVista})`} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-marca hover:bg-planta-soft">
                    Ver como socio
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {ordenadas.length > MAX_FILAS && <p className="mt-3 text-sm text-texto-suave">… y {ordenadas.length - MAX_FILAS} más.</p>}
      </section>
      <AvisoSimulado />
    </div>
  );
}
