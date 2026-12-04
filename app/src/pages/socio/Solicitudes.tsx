import { ChevronRight, ClipboardList, Repeat } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import { formatFecha } from '../../domain/fechas';
import { esAbierta, solicitudesDeGarden } from '../../domain/selectores';
import { lineasAjustadas, portesPendientesSolicitud, totalSolicitud } from '../../domain/solicitudes';
import type { Solicitud } from '../../domain/tipos';
import { useDemo } from '../../store/demo';
import { useParamsUrl } from '../../ui/useParamsUrl';
import { useGarden } from '../../store/hooks';
import { Badge } from '../../ui/Badge';
import { BadgeEstado } from '../../ui/BadgeEstado';
import { Boton, clasesBoton } from '../../ui/Boton';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { Importe } from '../../ui/Importe';

type Pestana = 'abiertas' | 'historico';

export function Solicitudes() {
  const [params, cambiarParams] = useParamsUrl();
  const pestana: Pestana = params.get('pestana') === 'historico' ? 'historico' : 'abiertas';
  const garden = useGarden();
  const solicitudes = useDemo((s) => s.estado.solicitudes);
  const repetir = useDemo((s) => s.repetirPedido);
  const navigate = useNavigate();

  const propias = useMemo(() => (garden ? solicitudesDeGarden({ solicitudes }, garden.id) : []), [solicitudes, garden]);
  const abiertas = propias.filter(esAbierta);
  const historico = propias.filter((s) => !esAbierta(s));
  const lista = pestana === 'abiertas' ? abiertas : historico;

  const repetirPedido = (s: Solicitud) => {
    const r = repetir(s.id);
    navigate('/socio/pedido', { state: { repetido: { numero: s.numero, avisos: r.avisos } } });
  };

  return (
    <div>
      <Cabecera
        titulo="Mis solicitudes"
        migas={[{ etiqueta: 'Inicio', to: '/socio' }, { etiqueta: 'Mis solicitudes' }]}
        descripcion={garden ? `Solicitudes de compra de ${garden.nombre} a Jardinarium. Importes sin IVA.` : undefined}
        acciones={<Link to="/socio/pedido" className={clasesBoton('primario')}>Ir a mi pedido</Link>}
      />

      <div role="tablist" aria-label="Estado de las solicitudes" className="mb-5 inline-flex rounded-xl border border-borde bg-superficie p-1 shadow-ambiental">
        {([
          ['abiertas', 'Abiertas', abiertas.length],
          ['historico', 'Histórico', historico.length],
        ] as const).map(([id, etiqueta, n]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={pestana === id}
            onClick={() => cambiarParams({ pestana: id })}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              pestana === id ? 'bg-marca text-white' : 'text-texto-suave hover:bg-fondo'
            }`}
          >
            {etiqueta}
            <span className={`cifras rounded-full px-2 text-xs ${pestana === id ? 'bg-white/20' : 'bg-fondo'}`}>{n}</span>
          </button>
        ))}
      </div>

      {lista.length === 0 ? (
        <EstadoVacio
          titulo={pestana === 'abiertas' ? 'No tienes solicitudes abiertas' : 'Todavía no hay solicitudes tramitadas'}
          descripcion={
            pestana === 'abiertas'
              ? 'Cuando envíes un pedido a Jardinarium lo verás aquí hasta que Central lo tramite.'
              : 'Las solicitudes que Central tramita pasan aquí, y desde aquí puedes repetirlas.'
          }
          accion={
            <Link to={pestana === 'abiertas' ? '/socio/pedido' : '/socio/solicitudes'} className={clasesBoton('secundario')}>
              {pestana === 'abiertas' ? 'Ir a mi pedido' : 'Ver abiertas'}
            </Link>
          }
        />
      ) : (
        <ul aria-label={pestana === 'abiertas' ? 'Solicitudes abiertas' : 'Histórico de solicitudes'} className="space-y-3">
          {lista.map((s) => {
            const lineas = s.bloques.reduce((a, b) => a + b.lineas.length, 0);
            const pend = portesPendientesSolicitud(s);
            const ajustes = lineasAjustadas(s);
            return (
              <li key={s.id} data-testid="solicitud" className="flex flex-col items-stretch overflow-hidden sm:flex-row rounded-2xl border border-borde bg-superficie shadow-ambiental transition hover:border-borde-fuerte hover:shadow-md">
                <Link to={`/socio/solicitudes/${s.id}`} className="group flex min-w-0 flex-1 items-center gap-4 p-4 md:px-5">
                  <span className="hidden h-11 w-11 shrink-0 place-items-center rounded-xl bg-planta-soft text-planta sm:grid">
                    <ClipboardList size={20} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="cifras whitespace-nowrap font-semibold text-marca-oscuro group-hover:underline">{s.numero}</span>
                      <BadgeEstado estado={s.estado} />
                      {ajustes > 0 && <Badge tono="aviso">{ajustes === 1 ? '1 línea ajustada' : `${ajustes} líneas ajustadas`}</Badge>}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-sm text-texto-suave">{s.bloques.map((b) => b.proveedorNombre).join(' · ')}</div>
                    <div className="cifras text-xs text-texto-suave">
                      {formatFecha(s.creadaEl)} · {lineas} {lineas === 1 ? 'línea' : 'líneas'}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <Importe cent={totalSolicitud(s)} className="text-lg font-bold text-marca-oscuro" />
                    <div className="text-[11px] text-texto-suave">sin IVA{pend > 0 ? ' · portes por confirmar' : ''}</div>
                  </div>
                  <ChevronRight size={18} className="hidden shrink-0 sm:block text-texto-suave group-hover:text-marca" aria-hidden="true" />
                </Link>
                {pestana === 'historico' && (
                  <div className="flex items-center border-t border-borde px-4 py-2 sm:border-l sm:border-t-0">
                    <Boton variante="secundario" className="!py-1.5" aria-label={`Repetir pedido ${s.numero}`} onClick={() => repetirPedido(s)}>
                      <Repeat size={15} aria-hidden="true" /> Repetir pedido
                    </Boton>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
