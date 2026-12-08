import { etiquetaTotal, frasesPortePendiente, textoPortesPendientes } from '../domain/carrito';
import { resumenTramitacion } from '../domain/solicitudes';
import type { Solicitud } from '../domain/tipos';
import { Aviso } from './Aviso';
import { Boton } from './Boton';
import { Importe } from './Importe';
import { Modal } from './Modal';

interface Props {
  solicitud: Solicitud;
  onConfirmar: () => void;
  onCerrar: () => void;
}

/** Resumen previo a tramitar: qué se sirve, qué queda sin servir, qué porte falta y con qué importe (parcial o total). */
export function ConfirmarTramitacionModal({ solicitud, onConfirmar, onCerrar }: Props) {
  const r = resumenTramitacion(solicitud);
  const pendiente = textoPortesPendientes(r.portesPendientes);
  return (
    <Modal
      titulo="Tramitar solicitud"
      descripcion={solicitud.numero}
      onCerrar={onCerrar}
      pie={
        <>
          <Boton variante="secundario" data-autofoco onClick={onCerrar}>
            Seguir revisando
          </Boton>
          <Boton onClick={onConfirmar}>Tramitar solicitud</Boton>
        </>
      }
    >
      <div className="space-y-3 text-sm" data-testid="resumen-tramitacion">
        <ul className="space-y-1.5 text-texto">
          {r.sinMercancia ? (
            <li className="font-semibold">Ninguna línea servida</li>
          ) : (
            <li>
              {r.servidas} de {r.lineas} {r.lineas === 1 ? 'línea servida' : 'líneas servidas'}
            </li>
          )}
          {r.ajustadas > 0 && <li>{r.ajustadas === 1 ? '1 línea ajustada' : `${r.ajustadas} líneas ajustadas`} por Central</li>}
          {r.noServidas > 0 && <li>{r.noServidas === 1 ? '1 línea no servida' : `${r.noServidas} líneas no servidas`}</li>}
        </ul>
        {pendiente && (
          <Aviso tono="aviso">
            {pendiente}
            {r.portesPendientes.length > 1 && <> ({r.portesPendientes.join(', ')})</>}: {frasesPortePendiente(r.portesPendientes.length).noSumado}. Podrás {frasesPortePendiente(r.portesPendientes.length).confirmarlo} después de tramitar.
          </Aviso>
        )}
        <div className="flex items-baseline justify-between gap-3 border-t border-borde pt-3">
          <span className="font-semibold text-texto">{etiquetaTotal(r.importes)}</span>
          <Importe cent={r.importes.total} className="text-xl font-bold text-marca-oscuro" data-testid="importe-tramitacion" />
        </div>
      </div>
    </Modal>
  );
}
