import type { HTMLAttributes } from 'react';
import { formatEuros } from '../domain/dinero';
import type { Cent } from '../domain/tipos';

interface Props extends HTMLAttributes<HTMLSpanElement> {
  cent: Cent;
  'data-testid'?: string;
}

/** Importe en céntimos con formato es-ES y cifras tabulares. */
export function Importe({ cent, className = '', ...resto }: Props) {
  return (
    <span className={`cifras whitespace-nowrap ${className}`} {...resto}>
      {formatEuros(cent)}
    </span>
  );
}
