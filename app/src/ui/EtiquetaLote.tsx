import { CheckCircle2, CircleSlash, Loader2, SearchCheck } from 'lucide-react';
import { recuentosLote, resumenArchivos } from '../domain/lote-simulado';
import type { Lote } from '../domain/tipos';

/** Estado de un lote en una línea: procesando (con avance), en revisión, publicado o descartado. */
export function EtiquetaLote({ lote, ahora }: { lote: Lote; ahora: string }) {
  const base = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold';
  if (lote.estado === 'procesando') {
    const r = resumenArchivos(lote.archivos, ahora);
    const listo = r.total > 0 && r.procesados === r.total;
    return (
      <span className={`${base} bg-oro/30 text-central-oscuro`}>
        {listo ? <SearchCheck size={13} aria-hidden="true" /> : <Loader2 size={13} aria-hidden="true" className="motion-safe:animate-spin" />}
        {r.total === 0 ? 'Sin archivos' : listo ? 'Lista para revisar' : `Procesando ${r.procesados}/${r.total} archivos`}
      </span>
    );
  }
  if (lote.estado === 'en_revision') {
    const r = recuentosLote(lote.filas);
    const sinResolver = lote.filas.filter((f) => f.decision === 'pendiente').length;
    return (
      <span className={`${base} bg-info-soft text-info-texto`}>
        <SearchCheck size={13} aria-hidden="true" />
        En revisión · {sinResolver} de {lote.filas.length} pendientes{r.incidencias > 0 ? ` · ${r.incidencias} con incidencia` : ''}
      </span>
    );
  }
  if (lote.estado === 'publicado') {
    return (
      <span className={`${base} bg-exito-soft text-exito-texto`}>
        <CheckCircle2 size={13} aria-hidden="true" /> Publicado{lote.versionResultante ? ` · v${lote.versionResultante}` : ''}
      </span>
    );
  }
  return (
    <span className={`${base} bg-fondo text-texto-suave`}>
      <CircleSlash size={13} aria-hidden="true" /> Descartado
    </span>
  );
}
