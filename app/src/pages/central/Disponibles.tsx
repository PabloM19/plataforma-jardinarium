import { Camera, CalendarClock, FileSpreadsheet, FileText, Globe, History, Leaf, RefreshCw, type LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { DISPONIBLES_VIVERO, ROTULO_DATO_PORTAL, type DisponibleVivero, type FormatoOrigen } from '../../data/disponibles-vivero';
import { recuentoPorProveedor } from '../../domain/catalogo-vista';
import { formatFecha, formatNumero } from '../../domain/fechas';
import { estadoVigencia, PLAZO_VIGENCIA_DIAS } from '../../domain/vigencia';
import { useDemo } from '../../store/demo';
import { useProductos, useProveedores } from '../../store/hooks';
import { ActualizarDisponibleModal } from '../../ui/ActualizarDisponibleModal';
import { AccionDemo } from '../../ui/AccionDemo';
import { BadgeVigencia } from '../../ui/BadgeVigencia';
import { Boton } from '../../ui/Boton';
import { Cabecera } from '../../ui/Cabecera';
import { NotaDemo } from '../../ui/NotaDemo';
import { Tarjeta } from '../../ui/Tarjeta';
import { useHoy } from '../../ui/useAhora';

const ICONO: Record<FormatoOrigen, LucideIcon> = { Web: Globe, JSON: Leaf, XLS: FileSpreadsheet, PDF: FileText };

function TarjetaDisponible({ origen, articulos, actualizadoEl, ahora, onActualizar }: {
  origen: DisponibleVivero;
  articulos: number | null;
  actualizadoEl: string;
  ahora: string;
  onActualizar: () => void;
}) {
  const Icono = ICONO[origen.formato];
  return (
    <Tarjeta data-testid="tarjeta-disponible" data-origen={origen.id} className="flex flex-col overflow-hidden !p-0">
      <div className="flex min-h-[5.5rem] items-start gap-3 bg-gradient-to-br from-marca-oscuro to-marca px-5 py-4 text-white">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15 text-lima">
          <Icono size={22} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold leading-tight text-white">{origen.nombre}</h2>
          <p className="mt-0.5 text-xs text-white/75">{origen.actualizacion}</p>
        </div>
        <span className="shrink-0 rounded-full bg-lima px-2.5 py-0.5 text-xs font-bold text-marca-oscuro">{origen.formato}</span>
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm text-texto-suave">
            <CalendarClock size={16} aria-hidden="true" className="shrink-0" />
            <span>Última actualización <strong data-testid="fecha-disponible" className="cifras font-semibold text-texto">{formatFecha(actualizadoEl)}</strong></span>
          </div>
          <BadgeVigencia estado={estadoVigencia(actualizadoEl, ahora)} />
        </div>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          {articulos !== null && (
            <div className="rounded-xl bg-fondo px-3 py-2.5">
              <dt className="text-xs text-texto-suave">Artículos</dt>
              <dd className="cifras text-xl font-bold text-marca-oscuro">{formatNumero(articulos)}</dd>
            </div>
          )}
          <div className="rounded-xl bg-fondo px-3 py-2.5">
            <dt className="flex items-center gap-1 text-xs text-texto-suave"><Camera size={12} aria-hidden="true" /> Fotos pendientes</dt>
            <dd className="cifras text-xl font-bold text-marca-oscuro">{formatNumero(origen.fotosPendientes)}</dd>
            {origen.fotosPendientes > 0 && <Link to="/central/fotografias" className="mt-0.5 inline-block text-xs font-semibold text-marca hover:underline">Ver fotografías</Link>}
          </div>
        </dl>
        <div className="mt-auto flex flex-wrap items-start gap-2 pt-1">
          <Boton onClick={onActualizar} aria-label={`Actualizar disponible de ${origen.nombre}`}>
            <RefreshCw size={16} aria-hidden="true" /> Actualizar disponible
          </Boton>
          <AccionDemo variante="fantasma" implantacion="Se restauraría la copia anterior del disponible de este vivero.">
            <History size={16} aria-hidden="true" /> Recuperar copia anterior
          </AccionDemo>
        </div>
      </div>
    </Tarjeta>
  );
}

/** Disponibles de vivero: los seis orígenes del portal, con su formato, vigencia y la acción simulada de actualizar. */
export function Disponibles() {
  const fechas = useDemo((s) => s.estado.disponiblesActualizadosEl);
  const actualizar = useDemo((s) => s.actualizarDisponible);
  const proveedores = useProveedores();
  const productos = useProductos();
  const recuento = useMemo(() => recuentoPorProveedor(productos), [productos]);
  const ahora = useHoy();
  const [abierto, setAbierto] = useState<string | null>(null);
  const origen = DISPONIBLES_VIVERO.find((d) => d.id === abierto);
  const fechaDe = (d: DisponibleVivero) => fechas[d.id] ?? d.actualizadoEl;

  return (
    <div className="space-y-6">
      <Cabecera
        titulo="Disponibles de vivero"
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Disponibles' }]}
        descripcion={`Los ${DISPONIBLES_VIVERO.length} orígenes de disponible de Planta Viva. Cada uno se actualiza a su manera y es vigente ${PLAZO_VIGENCIA_DIAS} días.`}
        acciones={<Link to="/central/vigencia" className="text-sm font-semibold text-marca hover:underline">Ver el control de vigencia</Link>}
      />
      <NotaDemo>
        Fotos pendientes y fechas de partida: {ROTULO_DATO_PORTAL}. La actualización es simulada: no se lee el contenido de los archivos.
      </NotaDemo>
      <section aria-label="Orígenes de disponible" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DISPONIBLES_VIVERO.map((d) => (
          <TarjetaDisponible
            key={d.id}
            origen={d}
            articulos={proveedores[d.id] ? (recuento[d.id] ?? 0) : null}
            actualizadoEl={fechaDe(d)}
            ahora={ahora}
            onActualizar={() => setAbierto(d.id)}
          />
        ))}
      </section>
      {origen && (
        <ActualizarDisponibleModal origen={origen} actualizadoEl={fechaDe(origen)} onActualizar={() => actualizar(origen.id)} onCerrar={() => setAbierto(null)} />
      )}
    </div>
  );
}
