import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router';
import { useDemo } from '../../store/demo';
import { useProveedores } from '../../store/hooks';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { AvisoSimulado } from '../../ui/AvisoSimulado';
import { LotePublicado } from './LotePublicado';
import { LoteProcesando } from './LoteProcesando';
import { LoteRevision } from './LoteRevision';

/** Una carga de tarifa: procesamiento → revisión → publicación según su estado (siempre derivado del lote). */
export function PaginaLote() {
  const { loteId = '' } = useParams();
  const lote = useDemo((s) => s.estado.lotes.find((l) => l.id === loteId) ?? null);
  const proveedores = useProveedores();

  // Al pasar de una fase a otra (procesando → revisión → publicado) la pantalla cambia de contenido: se vuelve arriba y se enfoca el título.
  const estado = lote?.estado;
  const anterior = useRef(estado);
  useEffect(() => {
    if (anterior.current === estado) return;
    anterior.current = estado;
    if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
  }, [estado]);

  if (!lote) {
    return (
      <div>
        <Cabecera titulo="Carga no encontrada" migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Catálogos', to: '/central/catalogos' }, { etiqueta: 'Carga' }]} />
        <EstadoVacio titulo="No existe esta carga" descripcion="Puede que se haya reiniciado la demo." accion={<Link to="/central/catalogos" className="font-semibold text-marca underline">Volver a catálogos</Link>} />
      </div>
    );
  }
  const nombre = proveedores[lote.proveedorId]?.nombre ?? lote.proveedorId;
  if (lote.estado === 'procesando' || lote.estado === 'borrador') return <LoteProcesando lote={lote} proveedorNombre={nombre} />;
  if (lote.estado === 'en_revision') return <LoteRevision lote={lote} proveedorNombre={nombre} />;
  if (lote.estado === 'publicado') return <LotePublicado lote={lote} proveedorNombre={nombre} />;
  return (
    <div className="space-y-6">
      <Cabecera titulo={`Carga descartada · ${nombre}`} migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Catálogos', to: '/central/catalogos' }, { etiqueta: nombre }]} />
      <EstadoVacio
        titulo="Esta carga se ha descartado"
        descripcion="No ha cambiado el catálogo vigente. El proveedor está libre para una carga nueva."
        accion={<Link to={`/central/catalogos/nueva-carga?proveedor=${lote.proveedorId}`} className="font-semibold text-marca underline">Empezar una carga nueva</Link>}
      />
      <AvisoSimulado />
    </div>
  );
}
