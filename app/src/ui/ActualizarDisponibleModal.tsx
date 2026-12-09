import { CheckCircle2, Globe } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { DisponibleVivero } from '../data/disponibles-vivero';
import { formatFechaHora } from '../domain/fechas';
import { crearArchivo, procesarArchivos } from '../domain/lote-simulado';
import { AvisoSimulado } from './AvisoSimulado';
import { Boton } from './Boton';
import { Cajetin, type ArchivoPendiente } from './Cajetin';
import { Modal } from './Modal';
import { ProgresoArchivo } from './ProgresoArchivo';
import { useAhora } from './useAhora';

/** Duración del progreso simulado. */
const DURACION_MS = 1800;

interface Props {
  origen: DisponibleVivero;
  /** Fecha de la última actualización, para enseñar la nueva al terminar. */
  actualizadoEl: string;
  onActualizar: () => void;
  onCerrar: () => void;
}

/** Formato de origen que se lee de la web del vivero: no pide archivo. */
const FORMATO_SIN_ARCHIVO = 'Web';

/** «Actualizar disponible»: cajetín simulado (solo se leen nombre y tamaño) o lectura de la web, progreso breve y confirmación con la fecha nueva. */
export function ActualizarDisponibleModal({ origen, actualizadoEl, onActualizar, onCerrar }: Props) {
  const [archivos, setArchivos] = useState<ArchivoPendiente[]>([]);
  const [fase, setFase] = useState<'preparar' | 'procesando' | 'hecho'>('preparar');
  const [inicio, setInicio] = useState('');
  const ahora = useAhora(fase === 'procesando', 100);
  const pideArchivo = origen.formato !== FORMATO_SIN_ARCHIVO;
  const contador = useRef(0);
  const validos = archivos.filter((a) => a.tamano > 0 && crearArchivo(a.id, a.nombre, a.tamano, '').estado !== 'error');
  const filas = useMemo(
    () => procesarArchivos(validos.map((a) => ({ ...crearArchivo(a.id, a.nombre, a.tamano, inicio), duracionMs: DURACION_MS })), ahora),
    // `validos` se recalcula en cada render a partir de `archivos`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [archivos, inicio, ahora],
  );

  useEffect(() => {
    if (fase !== 'procesando') return;
    const id = window.setTimeout(() => {
      onActualizar();
      setFase('hecho');
    }, DURACION_MS + 150);
    return () => window.clearTimeout(id);
    // Solo depende de la fase: `onActualizar` se llama una vez al terminar el progreso.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase]);

  const anadir = (nuevos: { nombre: string; tamano: number }[]) =>
    setArchivos((a) => [...a, ...nuevos.map((n) => ({ id: `${origen.id}-${++contador.current}`, ...n }))].slice(0, 3));

  return (
    <Modal
      titulo={`Actualizar disponible de ${origen.nombre}`}
      descripcion={origen.actualizacion}
      onCerrar={onCerrar}
      pie={
        fase === 'hecho' ? (
          <Boton onClick={onCerrar}>Cerrar</Boton>
        ) : (
          <>
            <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
            <Boton
              disabled={(pideArchivo && validos.length === 0) || fase === 'procesando'}
              onClick={() => {
                setInicio(new Date().toISOString());
                setFase('procesando');
              }}
            >
              {pideArchivo ? 'Procesar y actualizar' : 'Leer y actualizar'}
            </Boton>
          </>
        )
      }
    >
      <div className="space-y-4">
        <AvisoSimulado />
        {!pideArchivo && fase !== 'hecho' && (
          <p role={fase === 'procesando' ? 'status' : undefined} data-testid="lectura-web" className="flex items-start gap-3 rounded-xl border border-borde bg-fondo px-4 py-3 text-sm text-texto">
            <Globe size={18} aria-hidden="true" className={`mt-0.5 shrink-0 text-central ${fase === 'procesando' ? 'animate-pulse' : ''}`} />
            <span>{fase === 'procesando' ? `Leyendo el disponible publicado en la web de ${origen.nombre}…` : `Este vivero no envía archivo: el portal lee el disponible publicado en su web. Pulsa «Leer y actualizar».`}</span>
          </p>
        )}
        {pideArchivo && fase === 'preparar' && (
          <Cajetin archivos={archivos} maximo={3} onAnadir={anadir} onRetirar={(id) => setArchivos((a) => a.filter((x) => x.id !== id))} />
        )}
        {pideArchivo && fase === 'procesando' && (
          <ul aria-label="Procesando el disponible" className="space-y-3">
            {filas.map((a) => (
              <ProgresoArchivo key={a.id} archivo={a} ahora={ahora} />
            ))}
          </ul>
        )}
        {fase === 'hecho' && (
          <div role="status" data-testid="disponible-actualizado" className="flex items-start gap-3 rounded-xl bg-exito-soft px-4 py-3 text-sm text-exito-texto">
            <CheckCircle2 size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
            <p>
              <strong className="font-semibold">Disponible actualizado.</strong> Última actualización de {origen.nombre}:{' '}
              <span className="cifras font-semibold">{formatFechaHora(actualizadoEl)}</span>.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
