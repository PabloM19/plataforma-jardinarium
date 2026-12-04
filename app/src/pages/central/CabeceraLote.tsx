import { Cabecera } from '../../ui/Cabecera';
import { EtiquetaLote } from '../../ui/EtiquetaLote';
import { PasosCarga } from '../../ui/PasosCarga';
import { formatFecha, formatFechaHora } from '../../domain/fechas';
import type { Lote } from '../../domain/tipos';

const PASO: Record<Lote['estado'], number> = { borrador: 0, procesando: 1, en_revision: 2, publicado: 4, descartado: 1 };

interface Props {
  lote: Lote;
  proveedorNombre: string;
  ahora: string;
  acciones?: React.ReactNode;
}

/** Cabecera común de las tres fases de una carga: migas, título, estado y recorrido. */
export function CabeceraLote({ lote, proveedorNombre, ahora, acciones }: Props) {
  const titulo = lote.tipoCarga === 'tarifa' ? 'Actualización de tarifa' : 'Carga de disponible';
  return (
    <div>
      <Cabecera
        titulo={`${titulo} · ${proveedorNombre}`}
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Catálogos', to: '/central/catalogos' }, { etiqueta: proveedorNombre }]}
        acciones={acciones}
      />
      <section className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-central-oscuro via-central-oscuro to-marca-oscuro p-5 text-white shadow-ambiental md:p-7">
        <div aria-hidden="true" className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-oro/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <PasosCarga actual={PASO[lote.estado]} />
          <div className="flex flex-wrap items-center gap-3 text-xs text-white/75">
            <span className="cifras">
              {formatFechaHora(lote.creadoEl)} · {lote.creadoPor}
            </span>
            {lote.fechaDocumento && <span className="cifras">Documento del {formatFecha(lote.fechaDocumento)}</span>}
            <EtiquetaLote lote={lote} ahora={ahora} />
          </div>
        </div>
      </section>
    </div>
  );
}
