import { Minus, Plus } from 'lucide-react';
import { useId, useState } from 'react';
import { ajustarAPermitido, equivalenciaCompleta, motivoSinCantidad, nombreFormato, normalizarFormatos, restoAnadible } from '../domain/cantidades';
import type { Producto } from '../domain/tipos';

interface Props {
  producto: Producto;
  /** Formatos (cajas, packs…) seleccionados. */
  valor: number;
  /** Solo emite enteros ≥ 0 y dentro del disponible. */
  onChange: (formatos: number) => void;
  compacto?: boolean;
  /** Oculta la línea de equivalencia en vivo (p. ej. en la tabla densa). */
  sinEquivalencia?: boolean;
  /** Mínimo que puede emitir (1 en el pedido: para quitar una línea hay un botón propio). */
  minimo?: number;
  /** Formatos de este artículo que ya están en el pedido: el tope es lo que queda por añadir. */
  enPedido?: number;
}

/** Selector de cantidad en FORMATOS de compra, con unidades y equivalencia en vivo y aviso de tope. */
export function CampoCantidad({ producto, valor, onChange, compacto = false, sinEquivalencia = false, minimo = 0, enPedido = 0 }: Props) {
  const [texto, setTexto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const tope = restoAnadible(producto, enPedido);
  const motivo = motivoSinCantidad(producto, enPedido);
  const actual = normalizarFormatos(valor);

  const aplicar = (n: number) => {
    const r = ajustarAPermitido(Math.max(n, minimo), producto);
    let { formatos, aviso: avisoR } = r;
    if (formatos > tope) {
      formatos = tope;
      avisoR = `Ya tienes ${enPedido} ${nombreFormato(producto, enPedido)} en el pedido: puedes añadir ${tope} más.`;
    }
    setAviso(avisoR);
    onChange(formatos);
    return formatos;
  };
  const articulo = producto.formato.tipo === 'pack' ? 'un' : 'una';
  const equiv = sinEquivalencia ? null : equivalenciaCompleta(actual, producto);
  const nombre = nombreFormato(producto, actual === 1 ? 1 : 2);
  const idAviso = useId();
  const lado = compacto ? 'h-8 w-8' : 'h-9 w-9';

  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        <div className="inline-flex items-center rounded-lg border border-borde-fuerte bg-white">
          <button
            type="button"
            aria-label={`Reducir en ${articulo} ${nombreFormato(producto, 1)}`}
            disabled={motivo !== null || actual <= minimo}
            onClick={() => {
              setTexto(null);
              aplicar(actual - 1);
            }}
            className={`${lado} inline-grid place-items-center rounded-l-lg text-texto-suave hover:bg-fondo disabled:opacity-35`}
          >
            <Minus size={14} aria-hidden="true" />
          </button>
          <input
            type="text"
            disabled={motivo !== null}
            inputMode="numeric"
            aria-label={`Cantidad de ${producto.nombre} (${nombreFormato(producto)})`}
            aria-describedby={aviso ? idAviso : undefined}
            value={texto ?? String(actual)}
            onFocus={(e) => e.currentTarget.select()}
            onBlur={() => {
              if (texto !== null) setAviso(null);
              setTexto(null);
            }}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw.trim() === '') {
                setTexto('');
                setAviso(null);
                if (minimo === 0) onChange(0);
                return;
              }
              const limpio = raw.trim().replace(',', '.');
              if (!/^\d+$/.test(limpio)) {
                // Texto no válido: se avisa y se conserva la cantidad actual (el campo muestra lo escrito).
                setTexto(raw);
                setAviso(`Escribe un número entero de ${nombreFormato(producto)} (0 o más).`);
                return;
              }
              const n = Number(limpio);
              setTexto(null);
              if (n < minimo) {
                aplicar(minimo);
                setAviso(`La cantidad mínima es ${minimo}. Para quitar la línea usa «Quitar».`);
                return;
              }
              aplicar(n);
            }}
            className={`cifras ${compacto ? 'h-8 w-11' : 'h-9 w-12'} border-x border-borde bg-transparent text-center text-sm font-semibold text-texto outline-none focus:bg-planta-soft disabled:opacity-50`}
          />
          <button
            type="button"
            aria-label={`Añadir ${articulo} ${nombreFormato(producto, 1)}`}
            disabled={motivo !== null || actual >= tope}
            onClick={() => {
              setTexto(null);
              aplicar(actual + 1);
            }}
            className={`${lado} inline-grid place-items-center rounded-r-lg text-texto-suave hover:bg-fondo disabled:opacity-35`}
          >
            <Plus size={14} aria-hidden="true" />
          </button>
        </div>
        <span className="text-xs text-texto-suave">{nombre}</span>
      </div>
      {motivo && <div className="mt-1 text-xs text-texto-suave">{motivo}</div>}
      {equiv && actual > 0 && <div className="cifras mt-1 text-xs text-texto-suave">{equiv}</div>}
      {aviso && (
        <div id={idAviso} role="status" className="mt-1 rounded-md bg-aviso-soft px-2 py-1 text-xs text-aviso-texto">
          {aviso}
        </div>
      )}
    </div>
  );
}
