import type { ButtonHTMLAttributes } from 'react';

export type VarianteBoton = 'primario' | 'secundario' | 'fantasma';

const estilos: Record<VarianteBoton, string> = {
  primario: 'bg-marca text-white hover:bg-marca-oscuro',
  secundario: 'bg-superficie text-texto border border-borde-fuerte hover:bg-fondo',
  fantasma: 'bg-transparent text-marca hover:bg-planta-soft',
};

/** Clases del botón, para dar su aspecto a un enlace (`<Link>`) sin anidar un `<button>` dentro de un `<a>`. */
export function clasesBoton(variante: VarianteBoton = 'primario', extra = '') {
  return `inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${estilos[variante]} ${extra}`;
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
}

export function Boton({ variante = 'primario', className = '', type = 'button', ...resto }: Props) {
  return <button type={type} className={clasesBoton(variante, className)} {...resto} />;
}
