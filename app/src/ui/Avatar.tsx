const NEXOS = new Set(['de', 'del', 'la', 'el', 'y']);

/** Iniciales de una organización o un cargo («Berroa Garden» → «BG», «Dirección de compras» → «DC»). */
export function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter((p) => /\p{L}/u.test(p) && !NEXOS.has(p.toLowerCase()))
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

const TONOS = {
  marca: 'bg-marca text-white',
  oro: 'bg-oro text-marca-oscuro',
  lima: 'bg-lima text-marca-oscuro',
} as const;

export function Avatar({ nombre, tono = 'marca', className = 'h-9 w-9 text-sm' }: { nombre: string; tono?: keyof typeof TONOS; className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-grid shrink-0 place-items-center rounded-full font-marca font-bold ${TONOS[tono]} ${className}`}>
      {iniciales(nombre)}
    </span>
  );
}
