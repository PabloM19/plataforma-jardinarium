import { Check, ChevronDown } from 'lucide-react';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';

export interface OpcionDesplegable {
  valor: string;
  etiqueta: string;
  deshabilitada?: boolean;
}

interface Props {
  /** Etiqueta accesible (y visible si `etiquetaVisible`). */
  etiqueta: string;
  valor: string;
  opciones: readonly OpcionDesplegable[];
  onCambio: (valor: string) => void;
  /** Texto del botón cuando el valor no coincide con ninguna opción. */
  marcador?: string;
  etiquetaVisible?: boolean;
  /** `oscuro` para fondos oscuros (barra de demo). */
  variante?: 'claro' | 'oscuro';
  /** Clases del contenedor (anchos, márgenes). */
  className?: string;
  /** Clases del botón (alto y ancho propios de cada sitio). */
  claseBoton?: string;
  /** Anchura mínima de la lista, en px (por defecto, la del botón). */
  anchoLista?: number;
  disabled?: boolean;
  id?: string;
}

interface Posicion {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
}

const MARGEN = 8;
const ALTO_MAX = 288;

const BOTON = {
  claro:
    'h-10 w-full rounded-xl border border-borde-fuerte bg-superficie px-3 text-sm font-medium text-texto outline-none transition hover:border-marca focus-visible:border-marca focus-visible:ring-4 focus-visible:ring-marca/10 disabled:cursor-not-allowed disabled:bg-fondo disabled:opacity-60',
  oscuro:
    'h-6 rounded-md bg-white/10 pl-2 pr-1.5 text-[12px] font-semibold text-white outline-none transition hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-lima',
} as const;

/**
 * Desplegable propio de la aplicación (sustituye al `<select>` del navegador): botón + lista `listbox`.
 * La lista se pinta en un portal con posición fija, así que no la recorta ningún contenedor con `overflow`.
 */
export function Desplegable({
  etiqueta,
  valor,
  opciones,
  onCambio,
  marcador = 'Elegir…',
  etiquetaVisible = false,
  variante = 'claro',
  className = '',
  claseBoton = '',
  anchoLista,
  disabled = false,
  id,
}: Props) {
  const base = useId();
  const idBoton = id ?? `desp-${base}`;
  const idEtiqueta = `${idBoton}-etiqueta`;
  const idLista = `${idBoton}-lista`;
  const boton = useRef<HTMLButtonElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(-1);
  const [pos, setPos] = useState<Posicion | null>(null);

  const seleccionada = opciones.find((o) => o.valor === valor);
  const habilitadas = opciones.map((o, i) => (o.deshabilitada ? -1 : i)).filter((i) => i >= 0);
  const oscuro = variante === 'oscuro';

  const cerrar = useCallback(() => setAbierto(false), []);

  const abrir = (indice?: number) => {
    if (disabled || habilitadas.length === 0) return;
    const actual = opciones.findIndex((o) => o.valor === valor && !o.deshabilitada);
    setActivo(indice ?? (actual >= 0 ? actual : habilitadas[0]!));
    setAbierto(true);
  };

  const elegir = (i: number) => {
    const o = opciones[i];
    if (!o || o.deshabilitada) return;
    if (o.valor !== valor) onCambio(o.valor);
    setAbierto(false);
  };

  const mover = (paso: 1 | -1) => {
    const pos = habilitadas.indexOf(activo);
    const siguiente = habilitadas[pos < 0 ? (paso === 1 ? 0 : habilitadas.length - 1) : Math.min(habilitadas.length - 1, Math.max(0, pos + paso))];
    setActivo(siguiente ?? activo);
  };

  const alTeclear = (e: KeyboardEvent<HTMLButtonElement>) => {
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        e.preventDefault();
        if (!abierto) abrir();
        else mover(e.key === 'ArrowDown' ? 1 : -1);
        break;
      case 'Home':
        if (!abierto) return;
        e.preventDefault();
        setActivo(habilitadas[0] ?? -1);
        break;
      case 'End':
        if (!abierto) return;
        e.preventDefault();
        setActivo(habilitadas[habilitadas.length - 1] ?? -1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (abierto) elegir(activo);
        else abrir();
        break;
      case 'Escape':
        if (!abierto) return;
        e.preventDefault();
        e.stopPropagation();
        cerrar();
        break;
      case 'Tab':
        cerrar();
        break;
    }
  };

  // Posición de la lista junto al botón (debajo si cabe; si no, encima) y a ancho de ventana acotado.
  const colocar = useCallback(() => {
    const b = boton.current;
    if (!b) return;
    const r = b.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const ancho = Math.min(Math.max(r.width, anchoLista ?? 0), vw - 2 * MARGEN);
    const left = Math.max(MARGEN, Math.min(r.left, vw - ancho - MARGEN));
    const debajo = vh - r.bottom - MARGEN;
    const encima = r.top - MARGEN;
    if (debajo >= Math.min(ALTO_MAX, 160) || debajo >= encima) {
      setPos({ left, width: ancho, top: r.bottom + 4, maxHeight: Math.max(96, Math.min(ALTO_MAX, debajo - 4)) });
    } else {
      setPos({ left, width: ancho, bottom: vh - r.top + 4, maxHeight: Math.max(96, Math.min(ALTO_MAX, encima - 4)) });
    }
  }, [anchoLista]);

  useLayoutEffect(() => {
    if (!abierto) return;
    colocar();
  }, [abierto, colocar]);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => {
      const t = e.target as Node;
      if (boton.current?.contains(t) || lista.current?.contains(t)) return;
      cerrar();
    };
    document.addEventListener('pointerdown', fuera);
    window.addEventListener('resize', colocar);
    window.addEventListener('scroll', colocar, true);
    return () => {
      document.removeEventListener('pointerdown', fuera);
      window.removeEventListener('resize', colocar);
      window.removeEventListener('scroll', colocar, true);
    };
  }, [abierto, colocar, cerrar]);

  // La opción activa siempre a la vista.
  useEffect(() => {
    if (!abierto || activo < 0) return;
    lista.current?.querySelector<HTMLElement>(`[data-indice="${activo}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [abierto, activo, pos]);

  const idOpcion = (i: number) => `${idLista}-${i}`;

  return (
    <div className={`relative min-w-0 ${etiquetaVisible ? 'flex flex-col gap-1' : ''} ${className}`}>
      <span id={idEtiqueta} className={etiquetaVisible ? 'text-sm text-texto-suave' : 'sr-only'}>
        {etiqueta}
      </span>
      <button
        ref={boton}
        id={idBoton}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={abierto ? idLista : undefined}
        aria-labelledby={`${idEtiqueta} ${idBoton}`}
        onClick={() => (abierto ? cerrar() : abrir())}
        onKeyDown={alTeclear}
        onBlur={(e) => {
          if (!lista.current?.contains(e.relatedTarget as Node | null)) cerrar();
        }}
        className={`flex min-w-0 items-center justify-between gap-2 text-left ${BOTON[variante]} ${claseBoton}`}
      >
        <span className={`min-w-0 flex-1 truncate ${seleccionada ? '' : oscuro ? 'text-white/70' : 'text-texto-suave'}`}>{seleccionada?.etiqueta ?? marcador}</span>
        <ChevronDown size={oscuro ? 13 : 16} aria-hidden="true" className={`shrink-0 transition-transform ${abierto ? 'rotate-180' : ''} ${oscuro ? 'text-white/80' : 'text-texto-suave'}`} />
      </button>
      {abierto &&
        pos &&
        createPortal(
          <ul
            ref={lista}
            id={idLista}
            role="listbox"
            aria-labelledby={idEtiqueta}
            aria-activedescendant={activo >= 0 ? idOpcion(activo) : undefined}
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            style={{ position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxHeight }}
            className="z-[80] overflow-y-auto overflow-x-hidden rounded-xl border border-borde bg-white p-1 shadow-xl shadow-marca/10"
          >
            {opciones.map((o, i) => {
              const marcada = o.valor === valor;
              const resaltada = i === activo;
              return (
                <li
                  key={o.valor}
                  id={idOpcion(i)}
                  data-indice={i}
                  role="option"
                  aria-selected={marcada}
                  aria-disabled={o.deshabilitada || undefined}
                  onMouseEnter={() => !o.deshabilitada && setActivo(i)}
                  onClick={() => elegir(i)}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm ${
                    o.deshabilitada ? 'cursor-not-allowed text-texto-suave/60' : resaltada ? 'bg-marca text-white' : 'text-texto'
                  } ${marcada ? 'font-semibold' : ''}`}
                >
                  <span className="min-w-0 flex-1 break-words">{o.etiqueta}</span>
                  {marcada && <Check size={15} aria-hidden="true" className={`shrink-0 ${resaltada ? 'text-white' : 'text-marca'}`} />}
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </div>
  );
}
