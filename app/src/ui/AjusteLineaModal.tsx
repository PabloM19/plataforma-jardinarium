import { useState } from 'react';
import { formatEuros, totalLinea } from '../domain/dinero';
import { formatNumero } from '../domain/fechas';
import { nombreFormato, textoDisponible } from '../domain/cantidades';
import type { LineaSolicitud, Producto } from '../domain/tipos';
import { Aviso } from './Aviso';
import { Boton } from './Boton';
import { CampoCantidad } from './CampoCantidad';
import { Modal } from './Modal';

interface Props {
  linea: LineaSolicitud;
  /** Artículo vigente (para el tope de disponible y los múltiplos). */
  producto: Producto | undefined;
  /** Debe lanzar un Error con el motivo si el dominio rechaza el ajuste. */
  onGuardar: (formatos: number, motivo: string) => void;
  onCerrar: () => void;
}

/** Ajuste de una línea por Central: cantidad en formatos enteros (con el tope de disponible) y motivo obligatorio. */
export function AjusteLineaModal({ linea, producto, onGuardar, onCerrar }: Props) {
  const [formatos, setFormatos] = useState(linea.formatosActuales);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const sinCambio = formatos === linea.formatosActuales;
  const nombre = producto ? nombreFormato(producto) : 'formatos';

  const guardar = () => {
    if (sinCambio) return setError('Cambia la cantidad para poder guardar el ajuste.');
    if (!motivo.trim()) return setError('Escribe el motivo del ajuste: el socio lo verá en su solicitud.');
    try {
      onGuardar(formatos, motivo);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se ha podido guardar el ajuste.');
    }
  };

  return (
    <Modal
      titulo="Ajustar línea"
      descripcion={linea.nombre}
      onCerrar={onCerrar}
      pie={
        <>
          <Boton variante="secundario" onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton onClick={guardar}>Guardar ajuste</Boton>
        </>
      }
    >
      <div className="space-y-4">
        <div className="cifras rounded-xl bg-fondo px-4 py-3 text-sm text-texto-suave">
          <div>
            Ref. {linea.referencia} · {linea.formatoEtiqueta}
          </div>
          <div>
            Solicitado por el socio: <strong className="text-texto">{formatNumero(linea.formatosSolicitados)} {nombre}</strong>
            {linea.formatosActuales !== linea.formatosSolicitados && <> · actual: <strong className="text-texto">{formatNumero(linea.formatosActuales)}</strong></>}
          </div>
          {producto && textoDisponible(producto) && <div className="mt-1 text-xs">{textoDisponible(producto)}</div>}
        </div>

        <div>
          <div className="mb-1.5 text-sm font-semibold text-texto">Nueva cantidad</div>
          {producto ? (
            <CampoCantidad
              producto={producto}
              valor={formatos}
              onChange={(n) => {
                setFormatos(n);
                setError(null);
              }}
            />
          ) : (
            <Aviso tono="aviso">El artículo ya no está en el catálogo vigente: no se puede ajustar.</Aviso>
          )}
          <div className="cifras mt-2 text-sm text-texto-suave">
            Importe de la línea: {formatEuros(totalLinea(linea.precioNetoUnidad, linea.unidadesPorFormato, linea.formatosActuales))} →{' '}
            <strong className="text-marca-oscuro" data-testid="importe-ajuste">
              {formatEuros(totalLinea(linea.precioNetoUnidad, linea.unidadesPorFormato, formatos))}
            </strong>{' '}
            sin IVA
          </div>
        </div>

        <label className="block">
          <span className="text-sm font-semibold text-texto">
            Motivo del ajuste <span className="font-normal text-error">(obligatorio)</span>
          </span>
          <textarea
            value={motivo}
            onChange={(e) => {
              setMotivo(e.target.value);
              setError(null);
            }}
            rows={3}
            required
            placeholder="Ej.: el proveedor solo puede servir esta cantidad hasta la próxima remesa."
            className="mt-1.5 w-full resize-y rounded-xl border border-borde-fuerte bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-texto-suave focus:border-marca focus:ring-4 focus:ring-marca/10"
          />
        </label>
        {error && <Aviso tono="error">{error}</Aviso>}
      </div>
    </Modal>
  );
}
