import { useState } from 'react';
import { formatEuros, importeDesdeTexto, IMPORTE_MAXIMO_CENT } from '../domain/dinero';
import { Aviso } from './Aviso';
import { Boton } from './Boton';
import { Modal } from './Modal';

interface Props {
  proveedorNombre: string;
  /** Recibe céntimos enteros. Debe lanzar un Error con el motivo si el dominio rechaza el porte. */
  onConfirmar: (importe: number) => void;
  onCerrar: () => void;
}

/** Central teclea el porte de un proveedor en euros (cifras y coma); el dominio lo valida y lo pasa a céntimos. */
export function ConfirmarPorteModal({ proveedorNombre, onConfirmar, onCerrar }: Props) {
  const [texto, setTexto] = useState('');
  const [error, setError] = useState<string | null>(null);

  const confirmar = () => {
    try {
      onConfirmar(importeDesdeTexto(texto));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se ha podido confirmar el porte.');
    }
  };

  return (
    <Modal
      titulo="Confirmar porte"
      descripcion={proveedorNombre}
      onCerrar={onCerrar}
      pie={
        <>
          <Boton variante="secundario" onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton onClick={confirmar}>Confirmar porte</Boton>
        </>
      }
    >
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          confirmar();
        }}
      >
        <label className="block">
          <span className="text-sm font-semibold text-texto">Importe del porte, sin IVA (€)</span>
          <input
            data-autofoco
            type="text"
            inputMode="decimal"
            autoComplete="off"
            maxLength={12}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              setError(null);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby="ayuda-porte"
            placeholder="Ej.: 35,00"
            className="cifras mt-1.5 w-full rounded-xl border border-borde-fuerte bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-texto-suave focus:border-marca focus:ring-4 focus:ring-marca/10"
          />
        </label>
        <p id="ayuda-porte" className="text-xs text-texto-suave">
          Entre 0 y {formatEuros(IMPORTE_MAXIMO_CENT)}, con coma decimal y sin puntos de miles. Una vez confirmado, el porte no se edita y se suma al total de la solicitud.
        </p>
        {error && <Aviso tono="error">{error}</Aviso>}
      </form>
    </Modal>
  );
}
