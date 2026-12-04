import { CheckCheck, ChevronLeft, ChevronRight, Rocket, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { formatNumero } from '../../domain/fechas';
import { versionVigente, resumenPublicacion } from '../../domain/catalogo';
import { explicacionIncidencia, recuentosLote } from '../../domain/lote-simulado';
import type { DecisionFila, FilaLote, Lote, Producto } from '../../domain/tipos';
import { useDemo } from '../../store/demo';
import { useProductos } from '../../store/hooks';
import { Aviso } from '../../ui/Aviso';
import { AvisoSimulado } from '../../ui/AvisoSimulado';
import { Boton } from '../../ui/Boton';
import { CorreccionFilaModal } from '../../ui/CorreccionFilaModal';
import { Modal } from '../../ui/Modal';
import { PanelOriginal } from '../../ui/PanelOriginal';
import { ResumenPublicacion } from '../../ui/ResumenPublicacion';
import { TablaRevision } from '../../ui/TablaRevision';
import { useEscritorio } from '../../ui/useEscritorio';
import { CabeceraLote } from './CabeceraLote';

type Pestana = 'todas' | 'altas' | 'cambios' | 'incidencias';
const POR_PAGINA = 20;

const filtros: Record<Pestana, (f: FilaLote) => boolean> = {
  todas: () => true,
  altas: (f) => f.tipo === 'alta',
  cambios: (f) => f.tipo === 'cambio',
  incidencias: (f) => f.incidencia !== null,
};

function mensaje(e: unknown, defecto: string) {
  return e instanceof Error ? e.message : defecto;
}

/** Revisión: recuentos, pestañas, decisión por fila con el panel «Original» y publicación. */
export function LoteRevision({ lote, proveedorNombre }: { lote: Lote; proveedorNombre: string }) {
  const productos = useProductos();
  const decidirFila = useDemo((s) => s.decidirFila);
  const aceptarSin = useDemo((s) => s.aceptarSinIncidencia);
  const publicar = useDemo((s) => s.publicarLote);
  const descartar = useDemo((s) => s.descartarLote);
  const versionActual = useDemo((s) => versionVigente(s.estado.catalogos, lote.proveedorId)?.numero ?? 1);
  const escritorio = useEscritorio();
  const navigate = useNavigate();

  const [pestana, setPestana] = useState<Pestana>('todas');
  const [pagina, setPagina] = useState(0);
  const [seleccionada, setSeleccionada] = useState<string | null>(() => (lote.filas.find((f) => f.incidencia) ?? lote.filas[0])?.id ?? null);
  const [corrigiendo, setCorrigiendo] = useState<FilaLote | null>(null);
  const [publicando, setPublicando] = useState(false);
  const [descartando, setDescartando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorPublicar, setErrorPublicar] = useState<string | null>(null);

  const recuentos = recuentosLote(lote.filas);
  const resumen = resumenPublicacion(lote.filas);
  const sinIncidenciaPendientes = lote.filas.filter((f) => f.incidencia === null && f.decision === 'pendiente').length;
  const visibles = useMemo(() => lote.filas.filter(filtros[pestana]), [lote.filas, pestana]);
  const paginas = Math.max(1, Math.ceil(visibles.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, paginas - 1);
  const pagVisibles = visibles.slice(paginaActual * POR_PAGINA, (paginaActual + 1) * POR_PAGINA);
  const decididas = lote.filas.length - resumen.pendientes;
  const seleccion = lote.filas.find((f) => f.id === seleccionada) ?? null;

  const cuentas: Record<Pestana, number> = {
    todas: lote.filas.length,
    altas: recuentos.altas,
    cambios: recuentos.cambios,
    incidencias: recuentos.incidencias,
  };

  const decidir = (fila: FilaLote, decision: DecisionFila) => {
    try {
      decidirFila(lote.id, fila.id, decision, null);
      setError(null);
    } catch (e) {
      setError(mensaje(e, 'No se ha podido guardar la decisión'));
    }
  };
  const guardarCorreccion = (fila: FilaLote) => (c: Partial<Producto>) => {
    try {
      decidirFila(lote.id, fila.id, 'corregida', c);
      setCorrigiendo(null);
      setError(null);
      return null;
    } catch (e) {
      return mensaje(e, 'La corrección no se ha podido guardar');
    }
  };
  const aceptarTodas = () => {
    try {
      aceptarSin(lote.id);
      setError(null);
    } catch (e) {
      setError(mensaje(e, 'No se han podido aceptar las filas'));
    }
  };
  const confirmarPublicar = () => {
    try {
      publicar(lote.id);
    } catch (e) {
      setErrorPublicar(mensaje(e, 'No se ha podido publicar'));
    }
  };

  const panel = (f: FilaLote) => {
    const p = productos[f.productoId];
    if (!p) return null;
    const texto = explicacionIncidencia(f, productos);
    return (
      <div className="space-y-4">
        {texto && <Aviso tono="aviso">{texto}</Aviso>}
        <PanelOriginal fila={f} producto={p} archivo={lote.archivos.find((a) => a.id === f.origen.archivoId)} proveedorNombre={proveedorNombre} />
      </div>
    );
  };

  const tarjetas = [
    ['Altas', recuentos.altas, 'recuento-altas', 'bg-lima text-marca-oscuro'],
    ['Cambios', recuentos.cambios, 'recuento-cambios', 'bg-info-soft text-info-texto'],
    ['Incidencias', recuentos.incidencias, 'recuento-incidencias', 'bg-aviso-soft text-aviso-texto'],
  ] as const;
  const etiquetaPestana: Record<Pestana, string> = { todas: 'Todas', altas: 'Altas', cambios: 'Cambios', incidencias: 'Incidencias' };

  return (
    <div className="space-y-6 pb-16">
      <CabeceraLote
        lote={lote}
        proveedorNombre={proveedorNombre}
        ahora={lote.creadoEl}
        acciones={
          <Boton variante="fantasma" onClick={() => setDescartando(true)} className="text-texto-suave hover:bg-error-soft hover:text-error">
            <Trash2 size={15} aria-hidden="true" /> Descartar carga
          </Boton>
        }
      />
      <AvisoSimulado />

      <section aria-label="Resumen de la revisión" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tarjetas.map(([t, n, id, tono]) => (
          <div key={t} className={`rounded-2xl px-5 py-3 ${tono}`}>
            <div className="text-xs font-bold uppercase tracking-wide">{t}</div>
            <div data-testid={id} className="cifras text-3xl font-bold leading-tight">{n}</div>
          </div>
        ))}
        <div className="rounded-2xl border border-borde bg-superficie px-5 py-3 shadow-ambiental">
          <div className="text-xs font-bold uppercase tracking-wide text-texto-suave">Decididas</div>
          <div className="cifras text-3xl font-bold leading-tight text-marca-oscuro" data-testid="recuento-decididas">
            {formatNumero(decididas)}<span className="text-lg font-semibold text-texto-suave"> / {formatNumero(lote.filas.length)}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-fondo">
            <div style={{ width: `${lote.filas.length ? Math.round((decididas / lote.filas.length) * 100) : 0}%` }} className="h-full rounded-full bg-marca transition-[width]" />
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Filtrar filas" className="inline-flex flex-wrap rounded-xl border border-borde bg-superficie p-1 shadow-ambiental">
          {(Object.keys(filtros) as Pestana[]).map((p) => {
            const activa = pestana === p;
            return (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={activa}
                onClick={() => {
                  setPestana(p);
                  setPagina(0);
                }}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${activa ? 'bg-central-oscuro text-white' : 'text-texto-suave hover:bg-fondo'}`}
              >
                {etiquetaPestana[p]}
                <span className={`cifras rounded-full px-2 text-xs ${activa ? 'bg-white/20' : 'bg-fondo'}`}>{cuentas[p]}</span>
              </button>
            );
          })}
        </div>
        <Boton variante="secundario" onClick={aceptarTodas} disabled={sinIncidenciaPendientes === 0}>
          <CheckCheck size={16} aria-hidden="true" /> Aceptar todas las filas sin incidencia
          <span className="cifras rounded-full bg-fondo px-2 text-xs">{sinIncidenciaPendientes}</span>
        </Boton>
      </div>

      {error && <Aviso tono="error">{error}</Aviso>}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0">
          {pagVisibles.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-borde-fuerte bg-superficie px-6 py-10 text-center text-sm text-texto-suave">No hay filas en esta pestaña.</p>
          ) : (
            <TablaRevision
              filas={pagVisibles}
              productos={productos}
              seleccionada={seleccionada}
              onSeleccionar={(id) => setSeleccionada((a) => (a === id && !escritorio ? null : id))}
              onDecidir={decidir}
              onCorregir={setCorrigiendo}
              detalle={escritorio ? undefined : panel}
            />
          )}
          {paginas > 1 && (
            <nav aria-label="Paginación de filas" className="mt-3 flex items-center justify-between text-sm text-texto-suave">
              <span className="cifras">
                {paginaActual * POR_PAGINA + 1}–{Math.min(visibles.length, (paginaActual + 1) * POR_PAGINA)} de {formatNumero(visibles.length)}
              </span>
              <span className="flex gap-2">
                <Boton variante="secundario" onClick={() => setPagina(paginaActual - 1)} disabled={paginaActual === 0} aria-label="Página anterior">
                  <ChevronLeft size={16} aria-hidden="true" />
                </Boton>
                <Boton variante="secundario" onClick={() => setPagina(paginaActual + 1)} disabled={paginaActual >= paginas - 1} aria-label="Página siguiente">
                  <ChevronRight size={16} aria-hidden="true" />
                </Boton>
              </span>
            </nav>
          )}
        </div>
        {escritorio && (
          <aside aria-label="Detalle de la fila" className="sticky top-[calc(var(--alto-barra)+4.75rem)] max-h-[calc(100vh-8rem)] overflow-y-auto rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
            {seleccion ? panel(seleccion) : <p className="text-sm text-texto-suave">Selecciona una fila para ver de dónde se ha leído.</p>}
          </aside>
        )}
      </div>

      {/* En móvil la barra es de una sola línea (cifras cortas y botón compacto) para no tapar los filtros ni las filas. */}
      <div className="sticky bottom-2 z-10 flex items-center justify-between gap-2 rounded-2xl border border-borde bg-superficie/95 px-3 py-2 shadow-[0_8px_30px_rgba(20,41,31,0.18)] backdrop-blur sm:bottom-3 sm:gap-3 sm:px-5 sm:py-3">
        <p data-testid="barra-decision" className="cifras min-w-0 text-xs text-texto-suave sm:text-sm">
          <strong className="text-texto">{resumen.altas + resumen.cambios}</strong> aceptadas<span className="hidden sm:inline"> · </span>
          <span className="sm:hidden"> · </span>
          <strong className="text-texto">{resumen.pendientes}</strong> pendientes<span className="hidden sm:inline"> · </span>
          <span className="sm:hidden"> · </span>
          <strong className="text-texto">{resumen.excluidas}</strong><span className="hidden sm:inline"> excluidas</span><span className="sm:hidden"> excl.</span>
        </p>
        <Boton onClick={() => { setErrorPublicar(null); setPublicando(true); }} disabled={resumen.altas + resumen.cambios === 0} className="shrink-0 bg-central-oscuro px-4 py-2 hover:bg-marca-oscuro sm:px-5 sm:py-2.5">
          <Rocket size={16} aria-hidden="true" /> Publicar
        </Boton>
      </div>

      {corrigiendo && productos[corrigiendo.productoId] && (
        <CorreccionFilaModal
          fila={corrigiendo}
          producto={productos[corrigiendo.productoId]!}
          productos={productos}
          onGuardar={guardarCorreccion(corrigiendo)}
          onCerrar={() => setCorrigiendo(null)}
        />
      )}
      {publicando && (
        <ResumenPublicacion
          filas={lote.filas}
          proveedorNombre={proveedorNombre}
          versionResultante={versionActual + 1}
          error={errorPublicar}
          onConfirmar={confirmarPublicar}
          onCerrar={() => setPublicando(false)}
        />
      )}
      {descartando && (
        <Modal
          titulo="¿Descartar esta carga?"
          descripcion={`Tarifa de ${proveedorNombre}`}
          onCerrar={() => setDescartando(false)}
          pie={
            <>
              <Boton variante="secundario" onClick={() => setDescartando(false)}>Cancelar</Boton>
              <Boton
                onClick={() => {
                  descartar(lote.id);
                  navigate('/central/catalogos');
                }}
                className="bg-error hover:bg-error-texto"
              >
                Descartar carga
              </Boton>
            </>
          }
        >
          <p className="text-sm text-texto-suave">Se perderán las decisiones tomadas y el proveedor quedará libre para una carga nueva. El catálogo vigente no cambia.</p>
        </Modal>
      )}
    </div>
  );
}
