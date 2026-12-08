import { ChevronRight, Search } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useLocation } from 'react-router';
import { gardenPorId, gardens } from '../../data/escenario-demo';
import { formatFecha } from '../../domain/fechas';
import { contadoresCentral, recuentoPorEstado, solicitudesCentral } from '../../domain/selectores';
import { lineasAjustadas } from '../../domain/solicitudes';
import { MAX_CONSULTA } from '../../domain/busqueda';
import type { FiltroCentral } from '../../domain/selectores';
import { useDemo } from '../../store/demo';
import { useParamsUrl } from '../../ui/useParamsUrl';
import { Badge } from '../../ui/Badge';
import { EstadoYPorte } from '../../ui/EstadoYPorte';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { ImporteSolicitud } from '../../ui/ImporteSolicitud';

type FiltroEstado = NonNullable<FiltroCentral['estado']>;
const ESTADOS: { id: FiltroEstado; etiqueta: string }[] = [
  { id: 'todas', etiqueta: 'Todas' },
  { id: 'pendientes', etiqueta: 'Por tramitar' },
  { id: 'recibida', etiqueta: 'Recibidas' },
  { id: 'en_revision', etiqueta: 'En revisión' },
  { id: 'tramitada', etiqueta: 'Tramitadas' },
];
const COLUMNAS = 'md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.5fr)_64px_130px_120px_20px] md:items-center md:gap-4';

/** Bandeja de solicitudes de compra de Central, con filtros por estado y garden (en la URL). */
export function SolicitudesCentral() {
  const [params, cambiarParams] = useParamsUrl(['todas', 'todos']);
  const estadoParam = params.get('estado');
  const filtroEstado: FiltroEstado = ESTADOS.some((e) => e.id === estadoParam) ? (estadoParam as FiltroEstado) : 'todas';
  const gardenParam = params.get('garden');
  const filtroGarden = gardens.some((g) => g.id === gardenParam) ? (gardenParam as string) : 'todos';
  const texto = (params.get('q') ?? '').slice(0, MAX_CONSULTA);
  const estado = useDemo((s) => s.estado);
  const { search } = useLocation();

  const lista = useMemo(
    () => solicitudesCentral({ solicitudes: estado.solicitudes }, { estado: filtroEstado, gardenId: filtroGarden, texto }),
    [estado.solicitudes, filtroEstado, filtroGarden, texto],
  );
  const recuento = recuentoPorEstado(estado);
  const total = estado.solicitudes.length;
  const porEstado = (id: FiltroEstado) => (id === 'todas' ? total : id === 'pendientes' ? contadoresCentral(estado).solicitudesPendientes : recuento[id]);
  const cambiar = (clave: 'estado' | 'garden' | 'q', valor: string) => cambiarParams({ [clave]: valor });

  return (
    <div>
      <Cabecera
        titulo="Solicitudes de compra"
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Solicitudes de compra' }]}
        descripcion="Lo que envían los gardens a Jardinarium, de la más reciente a la más antigua. Importes sin IVA."
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div role="search" className="relative w-full sm:max-w-sm">
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-texto-suave" />
          <input
            type="search"
            value={texto}
            maxLength={MAX_CONSULTA}
            onChange={(e) => cambiar('q', e.target.value)}
            aria-label="Buscar por número, garden o proveedor"
            placeholder="Buscar por número, garden o proveedor"
            className="h-10 w-full rounded-xl border border-borde bg-superficie pl-9 pr-3 text-sm shadow-ambiental outline-none placeholder:text-texto-suave focus:border-marca focus:ring-4 focus:ring-marca/10"
          />
        </div>
        <div role="group" aria-label="Filtrar por estado" className="inline-flex flex-wrap rounded-xl border border-borde bg-superficie p-1 shadow-ambiental">
          {ESTADOS.map((e) => {
            const n = porEstado(e.id);
            const activo = filtroEstado === e.id;
            return (
              <button
                key={e.id}
                type="button"
                aria-pressed={activo}
                onClick={() => cambiar('estado', e.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${activo ? 'bg-marca text-white' : 'text-texto-suave hover:bg-fondo'}`}
              >
                {e.etiqueta}
                <span className={`cifras rounded-full px-2 text-xs ${activo ? 'bg-white/20' : 'bg-fondo'}`}>{n}</span>
              </button>
            );
          })}
        </div>
        <label className="inline-flex items-center gap-2 text-sm text-texto-suave">
          Garden
          <select
            value={filtroGarden}
            onChange={(e) => cambiar('garden', e.target.value)}
            className="h-10 rounded-xl border border-borde bg-superficie px-3 text-sm font-medium text-texto shadow-ambiental outline-none focus:border-marca focus:ring-4 focus:ring-marca/10"
          >
            <option value="todos">Todos los gardens</option>
            {gardens.map((g) => (
              <option key={g.id} value={g.id}>
                {g.nombre}
              </option>
            ))}
          </select>
        </label>
      </div>

      {lista.length === 0 ? (
        <EstadoVacio
          titulo="No hay solicitudes con estos filtros"
          descripcion="Prueba con otro estado, garden o texto."
          accion={
            <Link to="/central/solicitudes" className="font-semibold text-marca underline">
              Quitar filtros
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-borde bg-superficie shadow-ambiental">
          <div aria-hidden="true" className={`hidden border-b border-borde bg-fondo px-5 py-3 text-xs font-semibold uppercase tracking-wide text-texto-suave ${COLUMNAS}`}>
            <span>Solicitud</span>
            <span>Garden</span>
            <span>Proveedores</span>
            <span className="text-right">Líneas</span>
            <span className="text-right">Total sin IVA</span>
            <span>Estado</span>
            <span />
          </div>
          <ul aria-label="Solicitudes de compra" className="divide-y divide-borde">
            {lista.map((s) => {
              const lineas = s.bloques.reduce((a, b) => a + b.lineas.length, 0);
              const ajustes = lineasAjustadas(s);
              return (
                <li key={s.id} data-testid="solicitud-central" data-estado={s.estado}>
                  <Link to={`/central/solicitudes/${s.id}`} state={{ desde: search }} className={`group block px-4 py-4 transition-colors hover:bg-fondo/70 md:px-5 ${COLUMNAS}`}>
                    <span className="flex items-baseline justify-between gap-3 md:block">
                      <span className="cifras block font-semibold text-marca-oscuro group-hover:underline">{s.numero}</span>
                      <span className="cifras block text-xs text-texto-suave">{formatFecha(s.creadaEl)}</span>
                    </span>
                    <span className="mt-1 block line-clamp-2 text-sm font-medium text-texto md:mt-0">{gardenPorId(s.gardenId)?.nombre}</span>
                    <span className="mt-0.5 line-clamp-2 text-sm text-texto-suave md:mt-0">{s.bloques.map((b) => b.proveedorNombre).join(' · ')}</span>
                    <span className="cifras hidden text-right text-sm text-texto md:block">{lineas}</span>
                    <span className="mt-2 flex items-center justify-between gap-3 md:mt-0 md:block md:text-right">
                      <ImporteSolicitud solicitud={s} className="text-base font-bold text-marca-oscuro" />
                    </span>
                    <span className="mt-2 flex flex-wrap items-center gap-1.5 md:mt-0">
                      <EstadoYPorte solicitud={s} />
                      {ajustes > 0 && <Badge tono="aviso">Ajustada</Badge>}
                    </span>
                    <ChevronRight size={16} aria-hidden="true" className="hidden text-texto-suave group-hover:text-marca md:block" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
