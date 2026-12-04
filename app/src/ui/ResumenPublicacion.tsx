import { CheckCircle2, Info, PackagePlus, PencilLine, PauseCircle, XCircle } from 'lucide-react';
import { resumenPublicacion } from '../domain/catalogo';
import type { FilaLote } from '../domain/tipos';
import { Aviso } from './Aviso';
import { AvisoSimulado } from './AvisoSimulado';
import { Boton } from './Boton';
import { Modal } from './Modal';

interface Props {
  filas: FilaLote[];
  proveedorNombre: string;
  versionResultante: number;
  error: string | null;
  onConfirmar: () => void;
  onCerrar: () => void;
}

export const textoPendientes = (n: number) =>
  n === 0 ? 'No queda ninguna fila pendiente' : n === 1 ? '1 pendiente conserva su versión anterior' : `${n} pendientes conservan su versión anterior`;

/** Resumen previo a publicar: lo que entra, lo que conserva su versión anterior y la versión resultante. */
export function ResumenPublicacion({ filas, proveedorNombre, versionResultante, error, onConfirmar, onCerrar }: Props) {
  const r = resumenPublicacion(filas);
  const parcial = r.pendientes + r.excluidas > 0;
  const lineas = [
    { icono: PackagePlus, texto: 'Altas', n: r.altas, tono: 'bg-lima text-marca-oscuro', id: 'resumen-altas' },
    { icono: PencilLine, texto: 'Cambios de precio', n: r.cambios, tono: 'bg-info-soft text-info-texto', id: 'resumen-cambios' },
    { icono: PauseCircle, texto: 'Pendientes', n: r.pendientes, tono: 'bg-fondo text-texto-suave', id: 'resumen-pendientes' },
    { icono: XCircle, texto: 'Excluidas', n: r.excluidas, tono: 'bg-error-soft text-error-texto', id: 'resumen-excluidas' },
  ];
  return (
    <Modal
      titulo={`Publicar la versión v${versionResultante}`}
      descripcion={`Tarifa de ${proveedorNombre}`}
      onCerrar={onCerrar}
      pie={
        <>
          <Boton variante="secundario" onClick={onCerrar}>Seguir revisando</Boton>
          <Boton onClick={onConfirmar}>
            <CheckCircle2 size={16} aria-hidden="true" /> Confirmar publicación
          </Boton>
        </>
      }
    >
      <div className="space-y-4" data-testid="resumen-publicacion">
        <dl className="grid grid-cols-2 gap-3">
          {lineas.map((l) => (
            <div key={l.id} className={`rounded-xl px-4 py-3 ${l.tono}`}>
              <dt className="flex items-center gap-1.5 text-xs font-semibold">
                <l.icono size={14} aria-hidden="true" /> {l.texto}
              </dt>
              <dd data-testid={l.id} className="cifras text-3xl font-bold leading-tight">{l.n}</dd>
            </div>
          ))}
        </dl>
        <p data-testid="resumen-pendientes-texto" className="text-sm font-medium text-texto">{textoPendientes(r.pendientes)}.</p>
        {parcial && (
          <Aviso tono="aviso">
            <strong>Publicación parcial.</strong> Las filas pendientes o excluidas conservan su versión anterior. Podrás cargar otra tarifa para resolverlas.
          </Aviso>
        )}
        <p className="flex items-start gap-2 text-xs text-texto-suave">
          <Info size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
          Las bajas de referencias no se generan ni se tratan en esta carga: decisión a validar con Jardinarium.
        </p>
        <p className="text-xs text-texto-suave">Las solicitudes ya enviadas conservan los precios que vieron los socios.</p>
        <AvisoSimulado />
        {error && <Aviso tono="error">{error}</Aviso>}
      </div>
    </Modal>
  );
}
