import { Minus, Plus } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { formatEuros, totalLinea } from '../domain/dinero';
import { formatNumero } from '../domain/fechas';
import { nombreFormatoTipo, textoDisponible } from '../domain/cantidades';
import { cantidadAjusteDesdeTexto, dejariaBloqueSinMercancia } from '../domain/solicitudes';
import type { LineaSolicitud, Producto, Solicitud } from '../domain/tipos';
import { Aviso } from './Aviso';
import { Boton } from './Boton';
import { Modal } from './Modal';

interface Props {
  linea: LineaSolicitud;
  /** Solicitud a la que pertenece la línea (para avisar si el ajuste deja al proveedor sin mercancía). */
  solicitud: Pick<Solicitud, 'bloques'>;
  /** Artículo vigente (para el tope de disponible y los múltiplos). */
  producto: Producto | undefined;
  /** Debe lanzar un Error con el motivo si el dominio rechaza el ajuste. */
  onGuardar: (formatos: number, motivo: string) => void;
  onCerrar: () => void;
}

/** Ajuste de una línea por Central: cantidad en formatos enteros (con el tope de disponible) y motivo obligatorio. */
export function AjusteLineaModal({ linea, solicitud, producto, onGuardar, onCerrar }: Props) {
  const [texto, setTexto] = useState(String(linea.formatosActuales));
  const [tocado, setTocado] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmaCero, setConfirmaCero] = useState(false);
  // Regla del dominio: entero de 0 a lo solicitado por el socio. El vacío o un texto raro nunca valen 0.
  let formatos: number | null = null;
  let errorCantidad: string | null = null;
  try {
    formatos = cantidadAjusteDesdeTexto(texto, linea);
  } catch (e) {
    errorCantidad = e instanceof Error ? e.message : 'Cantidad no válida.';
  }
  const idErrorCantidad = useId();
  const sinCambio = formatos === linea.formatosActuales;
  // El número da el plural: «1 caja», «2 cajas», «0 cajas». Regla del dominio, no un `if` local.
  const nombreDe = (n: number) => nombreFormatoTipo(linea.formatoTipo, n);
  const bloque = solicitud.bloques.find((b) => b.lineas.some((l) => l.productoId === linea.productoId));
  const sinMercancia = formatos === 0 && dejariaBloqueSinMercancia(solicitud, linea.productoId);

  // Los botones parten de la cantidad actual si lo tecleado no es válido.
  const base = formatos ?? linea.formatosActuales;
  const mover = (delta: number) => {
    setTexto(String(base + delta));
    setTocado(true);
    setConfirmaCero(false);
    setError(null);
  };
  const guardar = () => {
    setTocado(true);
    // La cantidad no válida ya se explica junto al campo: no se repite el mensaje abajo.
    if (formatos === null) return;
    if (sinCambio) return setError('Cambia la cantidad para poder guardar el ajuste.');
    if (!motivo.trim()) return setError('Escribe el motivo del ajuste: el socio lo verá en su solicitud.');
    // Dejar la línea en 0 equivale a no servirla: se pide una segunda confirmación (solo si se ha tecleado un 0).
    if (formatos === 0 && !confirmaCero) return setConfirmaCero(true);
    try {
      onGuardar(formatos, motivo);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se ha podido guardar el ajuste.');
    }
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    guardar();
  };

  return (
    <Modal
      titulo="Ajustar línea"
      descripcion={linea.nombre}
      onCerrar={onCerrar}
      pie={
        <>
          <Boton variante="secundario" className="min-h-11" onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton className="min-h-11" onClick={guardar}>{confirmaCero && formatos === 0 ? 'Sí, dejar en 0' : 'Guardar ajuste'}</Boton>
        </>
      }
    >
      <div className="space-y-4">
        <div className="cifras rounded-xl bg-fondo px-4 py-3 text-sm text-texto-suave">
          <div>
            Ref. {linea.referencia} · {linea.formatoEtiqueta}
          </div>
          <div>
            Solicitado por el socio: <strong className="text-texto">{formatNumero(linea.formatosSolicitados)} {nombreDe(linea.formatosSolicitados)}</strong>
            {linea.formatosActuales !== linea.formatosSolicitados && <> · actual: <strong className="text-texto">{formatNumero(linea.formatosActuales)} {nombreDe(linea.formatosActuales)}</strong></>}
          </div>
          {producto && textoDisponible(producto) && <div className="mt-1 text-xs">{textoDisponible(producto)}</div>}
        </div>

        <div>
          <div className="mb-1.5 text-sm font-semibold text-texto">Nueva cantidad</div>
          <form onSubmit={enviar} className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-borde-fuerte bg-white">
              <button
                type="button"
                aria-label="Quitar uno"
                disabled={!producto || base <= 0}
                onClick={() => mover(-1)}
                className="grid h-11 w-11 place-items-center rounded-l-lg text-texto hover:bg-fondo disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus size={16} aria-hidden="true" />
              </button>
              <input
                data-autofoco={producto ? true : undefined}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={12}
                disabled={!producto}
                aria-label={`Cantidad de ${linea.nombre} (${nombreDe(2)})`}
                aria-invalid={tocado && errorCantidad ? true : undefined}
                aria-describedby={tocado && errorCantidad ? idErrorCantidad : undefined}
                value={texto}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => {
                  setTexto(e.target.value);
                  setTocado(true);
                  setConfirmaCero(false);
                  setError(null);
                }}
                className="cifras h-11 w-20 border-x border-borde bg-transparent px-2 text-center text-sm font-semibold text-texto outline-none focus:bg-planta-soft disabled:opacity-50"
              />
              <button
                type="button"
                aria-label="Añadir uno"
                disabled={!producto || base >= linea.formatosSolicitados}
                onClick={() => mover(1)}
                className="grid h-11 w-11 place-items-center rounded-r-lg text-texto hover:bg-fondo disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </div>
            <span className="text-xs text-texto-suave">{nombreDe(2)} · máximo {formatNumero(linea.formatosSolicitados)} (lo solicitado)</span>
          </form>
          {tocado && errorCantidad && (
            <div id={idErrorCantidad} role="alert" data-testid="error-cantidad" className="mt-1.5 rounded-md bg-error-soft px-2 py-1 text-xs text-error-texto">
              {errorCantidad}
            </div>
          )}
          {!producto && <Aviso tono="aviso">El artículo ya no está en el catálogo vigente: no se puede ajustar.</Aviso>}
          <div className="cifras mt-2 text-sm text-texto-suave">
            Importe de la línea: {formatEuros(totalLinea(linea.precioNetoUnidad, linea.unidadesPorFormato, linea.formatosActuales))} →{' '}
            <strong className="text-marca-oscuro" data-testid="importe-ajuste">
              {formatEuros(totalLinea(linea.precioNetoUnidad, linea.unidadesPorFormato, formatos ?? linea.formatosActuales))}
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
        {confirmaCero && formatos === 0 && (
          <Aviso tono="aviso">
            <span data-testid="confirmar-cero">Vas a dejar esta línea en 0 {nombreDe(0)}: Central no la servirá y el socio verá el motivo. Pulsa «Sí, dejar en 0» para confirmarlo.</span>
            {sinMercancia && bloque && (
              <span className="mt-1 block" data-testid="confirmar-sin-mercancia">
                {bloque.proveedorNombre} se queda sin mercancía servida: su porte y su pedido mínimo dejan de contar.
              </span>
            )}
          </Aviso>
        )}
        {error && <Aviso tono="error">{error}</Aviso>}
      </div>
    </Modal>
  );
}
