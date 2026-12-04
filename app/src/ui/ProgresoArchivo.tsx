import { AlertTriangle, CheckCircle2, Clock, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { useRef } from 'react';
import { formatNumero, formatTamano } from '../domain/fechas';
import { progresoArchivo } from '../domain/lote-simulado';
import type { ArchivoLote } from '../domain/tipos';
import { ETIQUETA_TIPO, IconoArchivo } from './Cajetin';

const FASES = ['Leyendo la estructura del documento…', 'Reconociendo columnas y artículos…', 'Cotejando con el catálogo vigente…'];

interface Props {
  /** Archivo con el estado ya derivado del tiempo (`procesarArchivos`). */
  archivo: ArchivoLote;
  ahora: string;
  onRetirar?: () => void;
  onSustituir?: (archivo: { nombre: string; tamano: number }) => void;
}

/** Una fila del procesamiento: progreso animado y, si falla, «Retirar» y «Sustituir y reintentar». */
export function ProgresoArchivo({ archivo: a, ahora, onRetirar, onSustituir }: Props) {
  const entrada = useRef<HTMLInputElement>(null);
  const p = progresoArchivo(a, ahora);
  const pct = Math.round(p * 100);
  const fase = FASES[Math.min(FASES.length - 1, Math.floor(p * FASES.length))];
  const error = a.estado === 'error';
  const listo = a.estado === 'procesado';

  return (
    <li
      data-testid="archivo-lote"
      data-estado={a.estado}
      className={`aparecer rounded-2xl border bg-superficie p-4 shadow-ambiental md:p-5 ${error ? 'border-error/40' : listo ? 'border-exito/30' : 'border-borde'}`}
    >
      <div className="flex items-start gap-4">
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${error ? 'bg-error-soft text-error' : listo ? 'bg-exito-soft text-exito' : 'bg-central-soft text-central'}`}>
          <IconoArchivo tipo={a.tipo} size={24} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <h3 className="min-w-0 truncate font-sans text-sm font-semibold text-texto">{a.nombre}</h3>
            <span
              data-testid="estado-archivo"
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                error ? 'bg-error-soft text-error-texto' : listo ? 'bg-exito-soft text-exito-texto' : a.estado === 'en_cola' ? 'bg-fondo text-texto-suave' : 'bg-oro/30 text-central-oscuro'
              }`}
            >
              {error ? <AlertTriangle size={12} aria-hidden="true" /> : listo ? <CheckCircle2 size={12} aria-hidden="true" /> : a.estado === 'en_cola' ? <Clock size={12} aria-hidden="true" /> : <Loader2 size={12} aria-hidden="true" className="motion-safe:animate-spin" />}
              {error ? 'Error' : listo ? 'Procesado' : a.estado === 'en_cola' ? 'En cola' : 'Analizando…'}
            </span>
          </div>
          <div className="cifras text-xs text-texto-suave">
            {ETIQUETA_TIPO[a.tipo]} · {formatTamano(a.tamano)}
          </div>

          {error ? (
            <p role="alert" className="mt-3 text-sm text-error-texto">
              {a.error ?? 'No se ha podido procesar el archivo'}. Retíralo o sustitúyelo por otro.
            </p>
          ) : (
            <div className="mt-3">
              <div
                role="progressbar"
                aria-label={`Progreso de ${a.nombre}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
                className="relative h-2 overflow-hidden rounded-full bg-fondo"
              >
                <div
                  style={{ width: `${pct}%` }}
                  className={`relative h-full overflow-hidden rounded-full transition-[width] duration-300 ${listo ? 'bg-exito' : 'bg-gradient-to-r from-marca to-oro'}`}
                >
                  {!listo && <span aria-hidden="true" className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent motion-safe:animate-[brillo_1.4s_ease-in-out_infinite]" />}
                </div>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-3 text-xs text-texto-suave">
                <span>{listo ? `Procesado en ${formatNumero(Math.round(a.duracionMs / 100) / 10)} s` : a.estado === 'en_cola' ? 'Esperando turno' : fase}</span>
                <span className="cifras font-semibold text-texto">{pct} %</span>
              </div>
            </div>
          )}

          {(onRetirar || (error && onSustituir)) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {error && onSustituir && (
                <>
                  <input
                    ref={entrada}
                    type="file"
                    aria-label={`Archivo nuevo para sustituir ${a.nombre}`}
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onSustituir({ nombre: f.name, tamano: f.size });
                      e.target.value = '';
                    }}
                  />
                  <button type="button" onClick={() => entrada.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg border border-borde-fuerte bg-superficie px-3 py-1.5 text-xs font-semibold text-texto hover:bg-fondo">
                    <RefreshCw size={14} aria-hidden="true" /> Sustituir y reintentar
                  </button>
                </>
              )}
              {onRetirar && (
                <button type="button" onClick={onRetirar} aria-label={`Retirar ${a.nombre}`} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-texto-suave hover:bg-fondo hover:text-error">
                  <Trash2 size={14} aria-hidden="true" /> Retirar
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
