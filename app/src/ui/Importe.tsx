import { formatEuros } from '../domain/dinero';
import type { Cent } from '../domain/tipos';

/** Importe en céntimos con formato es-ES y cifras tabulares. */
export function Importe({ cent, className = '' }: { cent: Cent; className?: string }) {
  return <span className={`cifras whitespace-nowrap ${className}`}>{formatEuros(cent)}</span>;
}
